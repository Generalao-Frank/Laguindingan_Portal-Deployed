<?php

namespace App\Http\Controllers;

use App\Models\Classwork;
use App\Support\AnswerSheetLayout;
use App\Support\OmrReader;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AnswerSheetController extends Controller
{
    private const FILLED = 0.40;

public function print($classworkId)
{
    $set = $this->questionSet($classworkId);
    if (isset($set['error'])) {
        return response()->json(['success' => false, 'message' => $set['error']], 422);
    }

    // ✅ Siguraduhing may quiz
    if (!$set['classwork']->quiz_id) {
        return response()->json(['success' => false, 'message' => 'This classwork has no quiz.'], 422);
    }

    $user = auth('api')->user();

    // ✅ STUDENT: own answer sheet (auto Name, Roll No, LRN, Paper Code)
    if ($user && $user->role === 'student') {
        $student = \App\Models\Students::where('user_id', $user->id)->first();

        if (!$student) {
            return response()->json(['message' => 'Student not found'], 404);
        }

        $enrolled = \App\Models\ClassroomStudent::where('class_id', $set['classwork']->class_id)
            ->where('student_id', $student->id)
            ->exists();

        if (!$enrolled) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return $this->downloadForStudent($set, $student);
    }

    // ✅ FACULTY / ADMIN: BLANK answer sheet (manual writing)
    if ($user && in_array($user->role, ['faculty', 'admin'])) {
        $pdf = Pdf::loadView('pdf.answer-sheet', [
            'classwork'  => $set['classwork'],
            'quiz'       => $set['quiz'],
            'grid'       => AnswerSheetLayout::grid($set['bubble']),
            'manual'     => $set['manual'],
            'layout'     => AnswerSheetLayout::class,
            'student'    => null,   // ✅ blank — manual
            'rollNumber' => null,   // ✅ blank — manual
        ])->setPaper('a4', 'portrait');

        $name = 'answer-sheet-' . $set['classwork']->id . '-blank.pdf';

        return $pdf->download($name);
    }

    return response()->json(['message' => 'Unauthorized'], 403);
}

private function downloadForStudent(array $set, $student)
{
    $rollNumber = $student->roll_number;

    if (!$rollNumber) {
        return response()->json([
            'success' => false,
            'message' => 'This student has no roll number yet. Generate roll numbers in Section Management first.',
        ], 422);
    }

    $pdf = Pdf::loadView('pdf.answer-sheet', [
        'classwork'  => $set['classwork'],
        'quiz'       => $set['quiz'],
        'grid'       => AnswerSheetLayout::grid($set['bubble']),
        'manual'     => $set['manual'],
        'layout'     => AnswerSheetLayout::class,
        'student'    => $student,
        'rollNumber' => $rollNumber,
    ])->setPaper('a4', 'portrait');

    $name = 'answer-sheet-' . $set['classwork']->id . '-' . $rollNumber . '.pdf';

    return $pdf->download($name);
}

public function check(Request $request)
{
    $request->validate([
        'classwork_id' => 'required',
        'roll_number'  => 'nullable|string',
        'lrn'          => 'nullable|string',
        'paper_code'   => 'nullable|string',
        'image'        => 'required_without:images|image|mimes:jpeg,jpg,png,gif,webp|max:10240',
        'images'       => 'sometimes|array|min:1|max:6',
        'images.*'     => 'image|mimes:jpeg,jpg,png,gif,webp|max:10240',
    ]);

    $files = $request->file('images') ?: [$request->file('image')];
    $files = array_values(array_filter($files));

    // ✅ OCR fallback
       $rollNumber = $request->filled('roll_number') ? trim($request->roll_number) : null;
    $lrn        = $request->filled('lrn') ? trim($request->lrn) : null;
    $paperCode  = $request->filled('paper_code') ? trim($request->paper_code) : null;
    $ocrText    = '';

    if ((!$rollNumber || !$lrn || !$paperCode) && !empty($files)) {
        $ocrText = $this->runIdentityOcr($files[0]->getRealPath());

        // Normalize OCR mixups
        $normalized = preg_replace('/[Oo]/', '0', $ocrText);
        $normalized = preg_replace('/[lI|]/', '1', $normalized);

        // Extract Roll No (flexible)
        if (!$rollNumber && preg_match('/R[o0][a-z0-9]{0,4}[\s\.:;\-]*N[o0][\s:\.\-]*([0-9]{1,6})/i', $normalized, $m)) {
            $raw = preg_replace('/\D/', '', $m[1]);
            if ($raw !== '') {
                $rollNumber = str_pad($raw, 4, '0', STR_PAD_LEFT);
            }
        }

        // Extract LRN (12 digits)
        if (!$lrn && preg_match('/L\s*R\s*N[\s:\.\-]*([0-9]{12})/i', $normalized, $m)) {
            $lrn = trim($m[1]);
        } elseif (!$lrn && preg_match('/\b(1[0-9]{11})\b/', $normalized, $m)) {
            $lrn = trim($m[1]);
        }

        // Extract Paper Code (AS-54)
        if (!$paperCode && preg_match('/\b(AS\s*[-–]\s*[0-9]+)\b/i', $ocrText, $m)) {
            $paperCode = strtoupper(preg_replace('/[\s–]+/', '-', trim($m[1])));
        }
    }

    // ✅ Kung wala gyuy Roll No, basin naa sa LRN — pangitaa ang student via LRN
    $student = null;
    if ($rollNumber) {
        $student = \App\Models\Students::where('roll_number', $rollNumber)->first();
    }
    if (!$student && $lrn) {
        $student = \App\Models\Students::where('lrn', $lrn)->first();
        if ($student) {
            $rollNumber = $student->roll_number;
        }
    }

    if (!$student) {
        return response()->json([
            'success' => false,
            'message' => 'Roll number is required to scan this test paper. Make sure the header is clear or type it manually.',
            'ocr_raw' => $ocrText,
        ], 422);
    }

    // ✅ Validate LRN match kung naa
    if ($lrn && $student->lrn && trim($lrn) !== trim($student->lrn)) {
        return response()->json([
            'success' => false,
            'message' => "LRN ({$lrn}) does not match the roll number ({$rollNumber}). Wrong or tampered paper.",
        ], 422);
    }

    $set = $this->questionSet($request->classwork_id);
    if (isset($set['error'])) {
        return response()->json(['success' => false, 'message' => $set['error']], 422);
    }

    // ✅ STRICT Paper Code check (batok sa papel nga gi-OCR o gi-pass)
    // ✅ Paper code check (gikan sa request o OCR)
    if ($paperCode) {
        $expectedCode  = 'AS-' . $set['classwork']->id;
        $givenCode     = strtoupper(trim($paperCode));
        $expectedUpper = strtoupper($expectedCode);

        $matchesNumeric = $givenCode === $expectedUpper;
        $matchesSlug    = $givenCode === strtoupper('AS-' . ($set['classwork']->slug ?? ''));

        if (!$matchesNumeric && !$matchesSlug) {
            return response()->json([
                'success' => false,
                'message' => "Wrong paper! This sheet is for {$paperCode}, but you are scanning for {$expectedCode}.",
            ], 422);
        }
    }

    $grid = AnswerSheetLayout::grid($set['bubble']);

    try {
        if (count($files) > 1) {
            $optionRows = $this->readPaperPages($files, $set['bubble']);

            return $this->preview($grid, $optionRows, $set['manual'], $student);
        }

        $reader = OmrReader::fromFile($files[0]->getRealPath());

        try {
            $points = [];
            foreach ($grid as $row) {
                foreach ($row['bubbles'] as $bubble) {
                    $points[] = AnswerSheetLayout::normalized($bubble['x'], $bubble['y']);
                }
            }

            $result = $reader->analyze($points, AnswerSheetLayout::bubbleRadiusFraction());

            $optionRows = [];
            $cursor = 0;
            foreach ($grid as $row) {
                $options = [];
                foreach ($row['bubbles'] as $bubble) {
                    $options[] = [
                        'value' => $bubble['value'],
                        'fill'  => round($result['fills'][$cursor++], 3),
                    ];
                }
                $optionRows[] = $options;
            }
        } catch (\RuntimeException $markerError) {
            $slots = array_map(fn($q) => $this->paperSlots($q), $set['bubble']);
            $fillRows = $reader->scanSequence(array_map('count', $slots));

            $optionRows = [];
            foreach ($slots as $i => $values) {
                $options = [];
                foreach ($values as $j => $value) {
                    $options[] = ['value' => $value, 'fill' => round($fillRows[$i][$j], 3)];
                }
                $optionRows[] = $options;
            }
        }
    } catch (\Throwable $e) {
        Log::warning('[AnswerSheet] scan failed', ['error' => $e->getMessage()]);

        return response()->json(['success' => false, 'message' => 'The uploaded file does not match the expected answer sheet. Please make sure you are sending the correct file and try again.'], 422);
    }

    return $this->preview($grid, $optionRows, $set['manual'], $student);
}
/**
 * Run Tesseract OCR on the image to read the Roll No and LRN header.
 */
private function runIdentityOcr(string $imagePath): string
{
    $binary   = config('services.tesseract.path') ?: 'C:/Program Files/Tesseract-OCR/tesseract.exe';
    $tessdata = config('services.tesseract.tessdata') ?: 'C:/Program Files/Tesseract-OCR/tessdata';

    $ocrPath = $imagePath;
    $tmpFile = null;

    // ✅ Crop header band (Name, Roll No, LRN, Paper) ug i-upscale 2x
    if (extension_loaded('gd')) {
        $info = @getimagesize($imagePath);
        if ($info) {
            [$width, $height] = $info;

            $cropX      = 0; // full width para dili maputol ang "Roll No:" sa wala
            $cropY      = (int) round($height * 0.075);
            $cropWidth  = $width;
            $cropHeight = (int) round($height * 0.12);

            $src = @imagecreatefromstring(file_get_contents($imagePath));
            if ($src) {
                $dst = imagecreatetruecolor($cropWidth, $cropHeight);
                $white = imagecolorallocate($dst, 255, 255, 255);
                imagefill($dst, 0, 0, $white);
                imagecopy($dst, $src, 0, 0, $cropX, $cropY, $cropWidth, $cropHeight);

                $scaled = imagescale($dst, $cropWidth * 2, $cropHeight * 2, IMG_BICUBIC);
                $tmpFile = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'ocr_header_' . uniqid() . '.png';
                imagepng($scaled ?: $dst, $tmpFile);

                imagedestroy($src);
                imagedestroy($dst);
                if ($scaled) imagedestroy($scaled);

                if (file_exists($tmpFile)) {
                    $ocrPath = $tmpFile;
                }
            }
        }
    }

    $process = new \Symfony\Component\Process\Process([
        $binary,
        $ocrPath,
        'stdout',
        '--psm', '6',
        '--tessdata-dir', $tessdata,
        '-l', 'eng',
    ]);
    $process->setTimeout(20);
    $process->run();

    if ($tmpFile && file_exists($tmpFile)) {
        @unlink($tmpFile);
    }

    if (!$process->isSuccessful()) {
        Log::warning('[AnswerSheet OCR] failed', [
            'error' => $process->getErrorOutput(),
        ]);
        return '';
    }

    return $process->getOutput();
}

private function preview(array $grid, array $optionRows, array $manual, $student = null)
{
    $questions = [];

    foreach ($grid as $i => $row) {
        $options = $optionRows[$i];

        usort($options, fn($a, $b) => $b['fill'] <=> $a['fill']);
        $top = $options[0] ?? ['fill' => 0, 'value' => null];
        $second = $options[1] ?? ['fill' => 0];

        if ($top['fill'] < self::FILLED) {
            $detected = null;
            $resultTag = 'blank';
        } elseif ($second['fill'] >= self::FILLED) {
            $detected = null;
            $resultTag = 'ambiguous';
        } else {
            $detected = $top['value'];
            $resultTag = $detected === $row['correct'] ? 'correct' : 'wrong';
        }

        $questions[] = [
            'number'      => $row['number'],
            'question_id' => $row['question_id'],
            'text'        => $row['text'],
            'type'        => $row['type'],
            'detected'    => $detected,
            'correct'     => $row['correct'],
            'result'      => $resultTag,
            'points'      => $row['points'],
            'awarded'     => $resultTag === 'correct' ? $row['points'] : 0,
        ];
    }

    $number = count($questions);
    foreach ($manual as $q) {
        $questions[] = [
            'number'      => ++$number,
            'question_id' => $q['question_id'],
            'text'        => $q['text'],
            'type'        => $q['type'],
            'detected'    => null,
            'correct'     => null,
            'result'      => 'manual',
            'points'      => $q['points'],
            'awarded'     => 0,
        ];
    }

    return response()->json([
        'success'   => true,
        'student'   => $student ? [
            'id'          => $student->id,
            'name'        => trim(($student->fname ?? '') . ' ' . ($student->lname ?? '')),
            'roll_number' => $student->roll_number,
            'lrn'         => $student->lrn,
        ] : null,
        'questions' => $questions,
        'totals'    => [
            'suggested' => array_sum(array_column($questions, 'awarded')),
            'max'       => array_sum(array_column($questions, 'points')),
        ],
    ]);
}

    private function readPaperPages(array $files, array $bubbleQuestions): array
    {
        $slots = array_map(fn($q) => $this->paperSlots($q), $bubbleQuestions);
        $expected = array_sum(array_map('count', $slots));

        $fills = [];
        $perPage = [];
        foreach ($files as $file) {
            $pageFills = OmrReader::fromFile($file->getRealPath())->detectFillSequence();
            $perPage[] = count($pageFills);
            $fills = array_merge($fills, $pageFills);
        }

        if (count($fills) !== $expected) {
            $detail = [];
            foreach ($perPage as $i => $n) {
                $detail[] = 'photo ' . ($i + 1) . ': ' . $n;
            }

            throw new \RuntimeException(
                'Found ' . count($fills) . ' bubbles across ' . count($files)
                . ' photos (' . implode(', ', $detail) . ') but this quiz has '
                . $expected . '. Upload every page exactly once, in order, each '
                . 'photographed flat and fully in frame.'
            );
        }

        $optionRows = [];
        $cursor = 0;
        foreach ($slots as $values) {
            $options = [];
            foreach ($values as $value) {
                $options[] = ['value' => $value, 'fill' => round($fills[$cursor++], 3)];
            }
            $optionRows[] = $options;
        }

        return $optionRows;
    }

    private function paperSlots(array $q): array
    {
        if ($q['type'] === 'true-false') {
            return ['true', 'false'];
        }

        return array_map(
            fn($i) => chr(97 + $i),
            array_keys(array_values($q['options'])),
        );
    }

    private function questionSet($classworkId): array
    {
        $classwork = Classwork::with('quiz.questionList.question')
            ->where('slug', $classworkId)
            ->when(ctype_digit((string) $classworkId), fn($q) => $q->orWhere('id', $classworkId))
            ->first();

        if (!$classwork) {
            return ['error' => 'Classwork not found.'];
        }
        if (!$classwork->quiz) {
            return ['error' => 'This activity has no linked quiz, so there is no answer sheet to generate.'];
        }

        $bubble = [];
        $manual = [];

        foreach ($classwork->quiz->questionList as $item) {
            $q = $item->question;
            if (!$q) {
                continue;
            }

            $entry = [
                'question_id' => $q->id,
                'type'        => $q->type,
                'points'      => (int) ($item->points ?? $q->points ?? 1),
                'correct'     => strtolower(trim((string) $q->correct_answer)),
                'text'        => trim(strip_tags((string) $q->question)),
                'options'     => is_array($q->options) ? $q->options : (json_decode($q->options, true) ?: []),
            ];

            if (AnswerSheetLayout::isBubbleType($q->type)) {
                $bubble[] = $entry;
            } else {
                $manual[] = $entry;
            }
        }

        if (empty($bubble) && empty($manual)) {
            return ['error' => 'The linked quiz has no questions yet.'];
        }
        if (count($bubble) > AnswerSheetLayout::capacity()) {
            return ['error' => 'The quiz has more than ' . AnswerSheetLayout::capacity()
                . ' bubble questions — split it across two quizzes to print answer sheets.'];
        }

        return [
            'classwork' => $classwork,
            'quiz'      => $classwork->quiz,
            'bubble'    => $bubble,
            'manual'    => $manual,
        ];
    }
}
