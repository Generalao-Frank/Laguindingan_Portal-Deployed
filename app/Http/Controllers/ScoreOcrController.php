<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Process\Exception\ProcessFailedException;
use Symfony\Component\Process\Process;

/**
 * Reads the score off a photo of a checked paper.
 *
 * A teacher marks papers by hand, then snaps or uploads the page; this pulls
 * the number they wrote so it can be dropped straight into the score box
 * instead of being retyped for every learner.
 *
 * Deliberately narrow: it looks for a score, not for answers. Nothing is
 * stored — the image is OCR'd in a temp file and deleted immediately.
 */
class ScoreOcrController extends Controller
{
    /** Where tesseract lives; overridable for servers that install it elsewhere. */
    private function binary(): string
    {
        return config('services.tesseract.path')
            ?: (File::exists('/usr/local/bin/tesseract') ? '/usr/local/bin/tesseract' : 'tesseract');
    }

    public function read(Request $request)
    {
        $data = $request->validate([
            'image'  => 'required|image|mimes:jpeg,jpg,png,gif,webp|max:8192',
            'points' => 'nullable|integer|min:1|max:1000',
        ]);

        $maxPoints = (int) ($data['points'] ?? 0);
        $tmp = $request->file('image')->getRealPath();

        try {
            $text = $this->runOcr($tmp);
        } catch (\Throwable $e) {
            Log::warning('[ScoreOcr] failed', ['error' => $e->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'Could not read the image. Try a sharper, straighter photo.',
            ], 422);
        }

        $result = $this->extractScore($text, $maxPoints);

        return response()->json([
            'success'    => $result['score'] !== null,
            'score'      => $result['score'],
            'confidence' => $result['confidence'],
            'matched'    => $result['matched'],
            'candidates' => $result['candidates'],
            'text'       => trim($text),
            'message'    => $result['score'] === null
                ? 'No score found in the image. Write it as "18/20" or "Score: 18".'
                : null,
        ]);
    }

    public function readIdentity(Request $request)
{
    $request->validate([
        'image' => 'required|image|mimes:jpeg,jpg,png,gif,webp|max:10240',
    ]);

    $tmp = $request->file('image')->getRealPath();
    $text = $this->runOcr($tmp);

    $rollNumber = null;
    if (preg_match('/Roll\s*No\s*[:\-]?\s*([0-9]{3,6})/i', $text, $m)) {
        $rollNumber = trim($m[1]);
    }

    $lrn = null;
    if (preg_match('/LRN\s*[:\-]?\s*([0-9]{12})/i', $text, $m)) {
        $lrn = trim($m[1]);
    }

    return response()->json([
        'success'     => (bool) ($rollNumber || $lrn),
        'roll_number' => $rollNumber,
        'lrn'         => $lrn,
        'raw'         => trim($text),
    ]);
}

    /** Run tesseract over the file and return its raw text. */
    private function runOcr(string $path): string
    {
        $process = new Process([
            $this->binary(),
            $path,
            'stdout',
            '--psm', '6',   // assume a uniform block of text — suits a marked page
        ]);
        $process->setTimeout(20);
        $process->run();

        if (!$process->isSuccessful()) {
            throw new ProcessFailedException($process);
        }

        return $process->getOutput();
    }

    /**
     * Pull a score out of the OCR text, most reliable pattern first.
     *
     *   1. "18/20" — a fraction whose denominator matches the item's points.
     *   2. "18/20" — any fraction where the numerator fits in range.
     *   3. "Score: 18" / "Grade 18" — a labelled number.
     *   4. A bare number that fits inside 0..points, if there is only one.
     *
     * @return array{score:?int, confidence:string, matched:?string, candidates:array<int>}
     */
    private function extractScore(string $text, int $maxPoints): array
    {
        // OCR loves turning O into 0 and l into 1 — normalise the obvious ones
        // only where they sit next to digits, so words are left alone.
        $clean = preg_replace('/(?<=\d)[oO](?=\d|\b)/', '0', $text);
        $clean = preg_replace('/(?<=\d)[lI](?=\d|\b)/', '1', $clean);

        $candidates = [];

        // 1 & 2 — fractions
        if (preg_match_all('/(\d{1,3})\s*[\/／]\s*(\d{1,3})/', $clean, $m, PREG_SET_ORDER)) {
            foreach ($m as $hit) {
                $num = (int) $hit[1];
                $den = (int) $hit[2];

                if ($maxPoints > 0 && $den === $maxPoints && $num <= $den) {
                    return [
                        'score'      => $num,
                        'confidence' => 'high',
                        'matched'    => $hit[0],
                        'candidates' => [$num],
                    ];
                }

                if ($num <= $den && $den > 0) {
                    $candidates[] = $num;
                }
            }

            if ($candidates) {
                return [
                    'score'      => $candidates[0],
                    'confidence' => 'medium',
                    'matched'    => $m[0][0],
                    'candidates' => array_values(array_unique($candidates)),
                ];
            }
        }

        // 3 — a labelled number
        if (preg_match('/\b(?:score|grade|marks?|puntos)\b\s*[:\-]?\s*(\d{1,3})/i', $clean, $m)) {
            $num = (int) $m[1];
            if ($maxPoints === 0 || $num <= $maxPoints) {
                return [
                    'score'      => $num,
                    'confidence' => 'medium',
                    'matched'    => trim($m[0]),
                    'candidates' => [$num],
                ];
            }
        }

        // 4 — a lone plausible number
        if ($maxPoints > 0 && preg_match_all('/\b(\d{1,3})\b/', $clean, $m)) {
            $inRange = array_values(array_unique(array_filter(
                array_map('intval', $m[1]),
                fn($n) => $n <= $maxPoints,
            )));

            if (count($inRange) === 1) {
                return [
                    'score'      => $inRange[0],
                    'confidence' => 'low',
                    'matched'    => (string) $inRange[0],
                    'candidates' => $inRange,
                ];
            }

            $candidates = $inRange;
        }

        return [
            'score'      => null,
            'confidence' => 'none',
            'matched'    => null,
            'candidates' => array_slice($candidates, 0, 6),
        ];
    }
}
