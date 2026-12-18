<?php

namespace App\Support;

use RuntimeException;

class OmrReader
{
    private array $gray;
    private int $w;
    private int $h;
    private float $mean;

    private function __construct(array $gray, int $w, int $h, float $mean)
    {
        $this->gray = $gray;
        $this->w = $w;
        $this->h = $h;
        $this->mean = $mean;
    }

    public static function fromFile(string $path): self
    {
        $info = @getimagesize($path);
        if ($info === false) {
            throw new RuntimeException('Not a readable image.');
        }

        $img = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG  => @imagecreatefrompng($path),
            IMAGETYPE_GIF  => @imagecreatefromgif($path),
            IMAGETYPE_WEBP => @imagecreatefromwebp($path),
            default        => false,
        };
        if ($img === false) {
            throw new RuntimeException('Unsupported image format.');
        }

        $max = 1100;
        $w = imagesx($img);
        $h = imagesy($img);
        if (max($w, $h) > $max) {
            $scale = $max / max($w, $h);
            $scaled = imagescale($img, (int) round($w * $scale), (int) round($h * $scale));
            if ($scaled !== false) {
                imagedestroy($img);
                $img = $scaled;
            }
            $w = imagesx($img);
            $h = imagesy($img);
        }

        $gray = [];
        $sum = 0;
        for ($y = 0; $y < $h; $y++) {
            $row = [];
            for ($x = 0; $x < $w; $x++) {
                $rgb = imagecolorat($img, $x, $y);
                $g = (int) ((($rgb >> 16) & 0xFF) * 0.299
                    + (($rgb >> 8) & 0xFF) * 0.587
                    + ($rgb & 0xFF) * 0.114);
                $alpha = ($rgb >> 24) & 0x7F;
                if ($alpha > 0) {
                    $g = (int) ($g * (1 - $alpha / 127) + 255 * ($alpha / 127));
                }
                $row[] = $g;
                $sum += $g;
            }
            $gray[] = $row;
        }
        imagedestroy($img);

        return new self($gray, $w, $h, $sum / ($w * $h));
    }

    public function analyze(array $points, float $radiusFrac): array
    {
        $threshold = $this->mean * 0.7;
        $markers = $this->findMarkers($threshold);

        [$tl, $tr, $bl, $br] = $markers;
        $quadWidth = (self::dist($tl, $tr) + self::dist($bl, $br)) / 2;

        $radius = max(2.0, $radiusFrac * $quadWidth * 0.72);

        $fills = [];
        foreach ($points as [$u, $v]) {
            $x = (1 - $u) * (1 - $v) * $tl[0] + $u * (1 - $v) * $tr[0]
               + (1 - $u) * $v * $bl[0] + $u * $v * $br[0];
            $y = (1 - $u) * (1 - $v) * $tl[1] + $u * (1 - $v) * $tr[1]
               + (1 - $u) * $v * $bl[1] + $u * $v * $br[1];

            $fills[] = $this->fillRatio($x, $y, $radius, $threshold);
        }

        return [
            'fills'   => $fills,
            'markers' => $markers,
            'width'   => $this->w,
            'height'  => $this->h,
        ];
    }

    public function scanSequence(array $optionCounts): array
    {
        $expected = array_sum($optionCounts);
        if ($expected <= 0) {
            throw new RuntimeException('This quiz has no bubble questions to scan.');
        }

        $threshold = $this->mean * 0.7;
        [$rings, $discs] = $this->circleCandidates($threshold);

        foreach ($this->candidateSizes(array_merge($rings, $discs)) as $size) {
            $bubbles = $this->pickBubbles($rings, $discs, $size, $expected);
            if ($bubbles !== null) {
                return $this->readSequence($bubbles, $optionCounts, $size, $threshold);
            }
        }

        throw new RuntimeException(
            'Could not match the bubbles in the photo to this quiz ('
            . count($rings) . ' empty and ' . count($discs) . ' shaded circles found, '
            . $expected . ' expected). Photograph one full page straight-on in even '
            . 'light, and shade answers fully inside the circles.'
        );
    }

    private function circleCandidates(float $threshold): array
    {
        $w = $this->w;
        $h = $this->h;
        $minDim = max(6, (int) round($w * 0.010));
        $maxDim = (int) round($w * 0.06);
        $maxPixels = $maxDim * $maxDim * 2;

        $visited = str_repeat("\0", $w * $h);
        $rings = [];
        $discs = [];

        for ($sy = 0; $sy < $h; $sy++) {
            for ($sx = 0; $sx < $w; $sx++) {
                if ($visited[$sy * $w + $sx] !== "\0" || $this->gray[$sy][$sx] >= $threshold) {
                    continue;
                }

                $stack = [$sy * $w + $sx];
                $visited[$sy * $w + $sx] = "\1";
                $n = 0;
                $sumX = $sumY = 0;
                $minX = $maxX = $sx;
                $minY = $maxY = $sy;

                while ($stack !== []) {
                    $i = array_pop($stack);
                    $x = $i % $w;
                    $y = intdiv($i, $w);
                    $n++;
                    $sumX += $x;
                    $sumY += $y;
                    if ($x < $minX) { $minX = $x; } elseif ($x > $maxX) { $maxX = $x; }
                    if ($y < $minY) { $minY = $y; } elseif ($y > $maxY) { $maxY = $y; }

                    for ($dy = -1; $dy <= 1; $dy++) {
                        for ($dx = -1; $dx <= 1; $dx++) {
                            $nx = $x + $dx;
                            $ny = $y + $dy;
                            if ($nx < 0 || $ny < 0 || $nx >= $w || $ny >= $h) {
                                continue;
                            }
                            $ni = $ny * $w + $nx;
                            if ($visited[$ni] === "\0" && $this->gray[$ny][$nx] < $threshold) {
                                $visited[$ni] = "\1";
                                $stack[] = $ni;
                            }
                        }
                    }
                }

                if ($n > $maxPixels) {
                    continue;
                }
                $bw = $maxX - $minX + 1;
                $bh = $maxY - $minY + 1;
                if ($bw < $minDim || $bh < $minDim || $bw > $maxDim || $bh > $maxDim) {
                    continue;
                }
                $aspect = $bw / $bh;
                if ($aspect < 0.6 || $aspect > 1.6) {
                    continue;
                }

                $cx = $sumX / $n;
                $cy = $sumY / $n;
                $size = ($bw + $bh) / 2;
                $density = $n / ($bw * $bh);
                $interior = $this->fillRatio($cx, $cy, 0.30 * min($bw, $bh), $threshold);

                if ($density >= 0.5 && $interior >= 0.55) {
                    $discs[] = ['cx' => $cx, 'cy' => $cy, 'size' => $size];
                } elseif (
                    $density >= 0.06 && $density < 0.5
                    && $interior <= 0.3
                    && $aspect >= 0.72 && $aspect <= 1.38
                    && $this->ringCoverage($cx, $cy, $size, $threshold) >= 0.85
                ) {
                    $rings[] = ['cx' => $cx, 'cy' => $cy, 'size' => $size];
                }
            }
        }

        return [$rings, $discs];
    }

    private function ringCoverage(float $cx, float $cy, float $size, float $threshold): float
    {
        $hits = 0;
        $steps = 16;
        for ($i = 0; $i < $steps; $i++) {
            $a = 2 * M_PI * $i / $steps;
            foreach ([0.36, 0.44, 0.52] as $rf) {
                $x = (int) round($cx + cos($a) * $rf * $size);
                $y = (int) round($cy + sin($a) * $rf * $size);
                if ($x >= 0 && $x < $this->w && $y >= 0 && $y < $this->h
                    && $this->gray[$y][$x] < $threshold) {
                    $hits++;
                    break;
                }
            }
        }

        return $hits / $steps;
    }

    private function candidateSizes(array $circles): array
    {
        $scored = [];
        foreach ($circles as $a) {
            $group = [];
            foreach ($circles as $b) {
                if (abs($b['size'] - $a['size']) <= $a['size'] * 0.12) {
                    $group[] = $b['size'];
                }
            }
            sort($group);
            $scored[] = [
                'size'    => $group[intdiv(count($group), 2)],
                'support' => count($group),
            ];
        }

        usort($scored, fn($a, $b) => $b['support'] <=> $a['support']);

        $picked = [];
        foreach ($scored as $s) {
            foreach ($picked as $p) {
                if (abs($p - $s['size']) <= $p * 0.08) {
                    continue 2;
                }
            }
            $picked[] = $s['size'];
            if (count($picked) >= 4) {
                break;
            }
        }

        return $picked;
    }

    public function detectFillSequence(): array
    {
        $threshold = $this->mean * 0.7;
        [$rings, $discs] = $this->circleCandidates($threshold);

        $sizes = $this->candidateSizes(array_merge($rings, $discs));
        if ($sizes === []) {
            return [];
        }

        $bubbles = $this->bubblesForSize($rings, $discs, $sizes[0]);
        usort($bubbles, fn($a, $b) => $a['cy'] <=> $b['cy']);

        $radius = max(2.0, $sizes[0] * 0.33);

        return array_map(
            fn($b) => $this->fillRatio($b['cx'], $b['cy'], $radius, $threshold),
            $bubbles,
        );
    }

    private function pickBubbles(array $rings, array $discs, float $size, int $expected): ?array
    {
        $bubbles = $this->bubblesForSize($rings, $discs, $size);

        return count($bubbles) === $expected ? $bubbles : null;
    }

    private function bubblesForSize(array $rings, array $discs, float $size): array
    {
        $keptRings = array_values(array_filter(
            $rings,
            fn($r) => abs($r['size'] - $size) <= $size * 0.18,
        ));
        $keptDiscs = array_values(array_filter(
            $discs,
            fn($d) => $d['size'] >= $size * 0.7 && $d['size'] <= $size * 1.9,
        ));

        $bubbles = array_merge($keptRings, $keptDiscs);

        if (count($keptRings) >= 2) {
            $mx = $my = 0;
            foreach ($keptRings as $r) {
                $mx += $r['cx'];
                $my += $r['cy'];
            }
            $mx /= count($keptRings);
            $my /= count($keptRings);

            $cov = $var = 0;
            foreach ($keptRings as $r) {
                $cov += ($r['cy'] - $my) * ($r['cx'] - $mx);
                $var += ($r['cy'] - $my) ** 2;
            }
            $slope = $var > 0 ? $cov / $var : 0;
            $tol = $size * 1.6;

            $bubbles = array_values(array_filter(
                $bubbles,
                fn($b) => abs($b['cx'] - ($mx + $slope * ($b['cy'] - $my))) <= $tol,
            ));
        }

        return $bubbles;
    }

    private function readSequence(array $bubbles, array $optionCounts, float $size, float $threshold): array
    {
        usort($bubbles, fn($a, $b) => $a['cy'] <=> $b['cy']);

        $radius = max(2.0, $size * 0.33);

        $rows = [];
        $cursor = 0;
        foreach ($optionCounts as $count) {
            $row = [];
            for ($i = 0; $i < $count; $i++) {
                $b = $bubbles[$cursor++];
                $row[] = $this->fillRatio($b['cx'], $b['cy'], $radius, $threshold);
            }
            $rows[] = $row;
        }

        return $rows;
    }

    private function findMarkers(float $threshold): array
    {
        $integral = [array_fill(0, $this->w + 1, 0)];
        for ($y = 0; $y < $this->h; $y++) {
            $rowSum = 0;
            $row = [0];
            for ($x = 0; $x < $this->w; $x++) {
                $rowSum += $this->gray[$y][$x] < $threshold ? 1 : 0;
                $row[] = $integral[$y][$x + 1] + $rowSum;
            }
            $integral[] = $row;
        }

        $regionW = (int) ($this->w * 0.35);
        $regionH = (int) ($this->h * 0.35);
        $corners = [
            'tl' => [0, 0],
            'tr' => [$this->w - $regionW, 0],
            'bl' => [0, $this->h - $regionH],
            'br' => [$this->w - $regionW, $this->h - $regionH],
        ];

        $darkIn = function (int $x0, int $y0, int $x1, int $y1) use ($integral): array {
            $x0 = max(0, $x0); $y0 = max(0, $y0);
            $x1 = min($this->w, $x1); $y1 = min($this->h, $y1);
            $area = max(0, $x1 - $x0) * max(0, $y1 - $y0);
            if ($area === 0) {
                return [0, 0];
            }
            $dark = $integral[$y1][$x1] - $integral[$y0][$x1] - $integral[$y1][$x0] + $integral[$y0][$x0];
            return [$dark, $area];
        };

        $found = [];
        foreach ($corners as $key => [$rx, $ry]) {
            $best = null;

            foreach ([0.025, 0.035, 0.05, 0.065] as $frac) {
                $win = max(6, (int) round($this->w * $frac));
                $step = max(2, (int) ($win / 4));
                $pad = (int) ceil($win * 0.6);

                for ($y = $ry; $y + $win <= $ry + $regionH; $y += $step) {
                    for ($x = $rx; $x + $win <= $rx + $regionW; $x += $step) {
                        [$dark, $area] = $darkIn($x, $y, $x + $win, $y + $win);
                        $density = $dark / $area;
                        if ($density < 0.5) {
                            continue;
                        }

                        [$outerDark, $outerArea] = $darkIn($x - $pad, $y - $pad, $x + $win + $pad, $y + $win + $pad);
                        $ringArea = $outerArea - $area;
                        $ringDensity = $ringArea > 0 ? ($outerDark - $dark) / $ringArea : 1.0;

                        $score = $density - $ringDensity;
                        if ($best === null || $score > $best['score']) {
                            $best = [
                                'x' => $x, 'y' => $y, 'win' => $win,
                                'density' => $density, 'ring' => $ringDensity, 'score' => $score,
                            ];
                        }
                    }
                }
            }

            if ($best === null || $best['density'] < 0.5 || $best['ring'] > 0.45) {
                throw new RuntimeException(
                    'Could not find the corner squares. Lay the sheet flat, keep all four black corners in frame, and retake the photo.'
                );
            }

            $sx = $sy = $n = 0;
            for ($y = $best['y']; $y < $best['y'] + $best['win']; $y++) {
                for ($x = $best['x']; $x < $best['x'] + $best['win']; $x++) {
                    if ($this->gray[$y][$x] < $threshold) {
                        $sx += $x;
                        $sy += $y;
                        $n++;
                    }
                }
            }
            $found[$key] = [$sx / $n, $sy / $n];
        }

        return [$found['tl'], $found['tr'], $found['bl'], $found['br']];
    }

    private function fillRatio(float $cx, float $cy, float $radius, float $threshold): float
    {
        $dark = 0;
        $total = 0;
        $r2 = $radius * $radius;

        $x0 = max(0, (int) floor($cx - $radius));
        $x1 = min($this->w - 1, (int) ceil($cx + $radius));
        $y0 = max(0, (int) floor($cy - $radius));
        $y1 = min($this->h - 1, (int) ceil($cy + $radius));

        for ($y = $y0; $y <= $y1; $y++) {
            for ($x = $x0; $x <= $x1; $x++) {
                $dx = $x - $cx;
                $dy = $y - $cy;
                if ($dx * $dx + $dy * $dy > $r2) {
                    continue;
                }
                $total++;
                if ($this->gray[$y][$x] < $threshold) {
                    $dark++;
                }
            }
        }

        return $total > 0 ? $dark / $total : 0.0;
    }

    private static function dist(array $a, array $b): float
    {
        return sqrt(($a[0] - $b[0]) ** 2 + ($a[1] - $b[1]) ** 2);
    }
}
