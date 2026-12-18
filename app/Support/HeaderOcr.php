<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Reads the printed header (Name / Roll No / LRN / Paper) off a photo of an
 * answer sheet.
 *
 * Order of attempts:
 *   1. Local Tesseract binary (found automatically on Linux, macOS or Windows).
 *   2. OCR.space HTTP API, only if OCR_SPACE_API_KEY is set (use when the
 *      server cannot run Tesseract, e.g. shared hosting).
 *
 * Always returns a string; '' means "nothing could be read".
 */
class HeaderOcr
{
    public static function read(string $imagePath): string
    {
        $tmp  = self::cropHeader($imagePath);
        $path = $tmp ?: $imagePath;

        try {
            $text = self::viaTesseract($path);

            if (trim($text) === '') {
                $text = self::viaApi($path);
            }

            return $text;
        } finally {
            if ($tmp && is_file($tmp)) {
                @unlink($tmp);
            }
        }
    }

    /** Crop the header band (7.5%–19.5% of height, full width) and upscale 2x. */
    private static function cropHeader(string $imagePath): ?string
    {
        if (!extension_loaded('gd')) {
            return null;
        }

        $info = @getimagesize($imagePath);
        if (!$info) {
            return null;
        }
        [$width, $height] = $info;

        $cropY      = (int) round($height * 0.075);
        $cropHeight = (int) round($height * 0.12);

        $src = @imagecreatefromstring((string) file_get_contents($imagePath));
        if (!$src) {
            return null;
        }

        $dst = imagecreatetruecolor($width, $cropHeight);
        imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255));
        imagecopy($dst, $src, 0, 0, 0, $cropY, $width, $cropHeight);

        $scaled = imagescale($dst, $width * 2, $cropHeight * 2, IMG_BICUBIC);
        $tmp    = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'ocr_header_' . uniqid() . '.png';
        imagepng($scaled ?: $dst, $tmp);

        imagedestroy($src);
        imagedestroy($dst);
        if ($scaled) {
            imagedestroy($scaled);
        }

        return is_file($tmp) ? $tmp : null;
    }

    private static function binary(): ?string
    {
        $candidates = array_filter([
            config('services.tesseract.path'),
            '/usr/bin/tesseract',
            '/usr/local/bin/tesseract',
            '/opt/homebrew/bin/tesseract',
            'C:/Program Files/Tesseract-OCR/tesseract.exe',
        ]);

        foreach ($candidates as $candidate) {
            if (@is_file($candidate) && @is_executable($candidate)) {
                return $candidate;
            }
        }

        // Fall back to searching PATH
        $names = DIRECTORY_SEPARATOR === '\\' ? ['tesseract.exe'] : ['tesseract'];
        foreach (explode(PATH_SEPARATOR, (string) getenv('PATH')) as $dir) {
            foreach ($names as $name) {
                $full = rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . $name;
                if ($dir !== '' && @is_file($full) && @is_executable($full)) {
                    return $full;
                }
            }
        }

        return null;
    }

    private static function viaTesseract(string $path): string
    {
        $binary = self::binary();

        if (!$binary) {
            Log::warning('[HeaderOcr] Tesseract binary not found. Set TESSERACT_PATH or install tesseract-ocr.');
            return '';
        }
        if (!function_exists('proc_open')) {
            Log::warning('[HeaderOcr] proc_open is disabled on this server; cannot run Tesseract.');
            return '';
        }

        $cmd = [$binary, $path, 'stdout', '--psm', '6', '-l', 'eng'];

        $tessdata = config('services.tesseract.tessdata');
        if ($tessdata && is_dir($tessdata)) {
            array_push($cmd, '--tessdata-dir', $tessdata);
        }

        $proc = @proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
        if (!is_resource($proc)) {
            Log::warning('[HeaderOcr] could not start Tesseract', ['binary' => $binary]);
            return '';
        }

        stream_set_blocking($pipes[1], false);
        stream_set_blocking($pipes[2], false);

        $out = '';
        $err = '';
        $deadline = microtime(true) + 20;

        while (true) {
            $out .= (string) stream_get_contents($pipes[1]);
            $err .= (string) stream_get_contents($pipes[2]);

            $status = proc_get_status($proc);
            if (!$status['running']) {
                $out .= (string) stream_get_contents($pipes[1]);
                $err .= (string) stream_get_contents($pipes[2]);
                break;
            }
            if (microtime(true) > $deadline) {
                proc_terminate($proc);
                Log::warning('[HeaderOcr] Tesseract timed out');
                break;
            }
            usleep(50000);
        }

        fclose($pipes[1]);
        fclose($pipes[2]);
        $code = proc_close($proc);

        if ($code > 0 && trim($out) === '') {
            Log::warning('[HeaderOcr] Tesseract failed', ['exit' => $code, 'error' => $err]);
            return '';
        }

        return $out;
    }

    private static function viaApi(string $path): string
    {
        $key = config('services.ocr_space.key');
        if (!$key) {
            return '';
        }

        try {
            $res = Http::timeout(30)
                ->attach('file', (string) file_get_contents($path), 'header.png')
                ->post('https://api.ocr.space/parse/image', [
                    'apikey'    => $key,
                    'language'  => 'eng',
                    'OCREngine' => '2',
                    'scale'     => 'true',
                ]);

            $json = $res->json();

            if (!$res->successful() || data_get($json, 'IsErroredOnProcessing')) {
                Log::warning('[HeaderOcr] OCR.space error', [
                    'status'  => $res->status(),
                    'message' => data_get($json, 'ErrorMessage'),
                ]);
                return '';
            }

            return (string) data_get($json, 'ParsedResults.0.ParsedText', '');
        } catch (\Throwable $e) {
            Log::warning('[HeaderOcr] OCR.space request failed', ['error' => $e->getMessage()]);
            return '';
        }
    }
}
