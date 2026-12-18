<?php /** @var \App\Support\AnswerSheetLayout|string $layout */ ?>
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
    @page { margin: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: "DejaVu Sans", sans-serif; font-size: 10pt; color: #000; }

    .sheet { position: relative; width: 210mm; height: 296mm; overflow: hidden; }

    .marker { position: absolute; width: {{ $layout::MARKER_SIZE }}mm; height: {{ $layout::MARKER_SIZE }}mm; background: #000; }

    .head { position: absolute; left: 26mm; right: 26mm; top: 10mm; text-align: center; }
    .head h1 { font-size: 13pt; margin-bottom: 1mm; }
    .head p { font-size: 8.5pt; color: #222; }

    .fields { position: absolute; left: 14mm; right: 14mm; top: 26mm; font-size: 9.5pt; }
    .fields td { padding: 1.2mm 2mm 1.2mm 0; }
    .line { display: inline-block; border-bottom: 0.3mm solid #000; min-height: 4.5mm; vertical-align: bottom; }

    .instructions { position: absolute; left: 14mm; right: 14mm; top: 46mm; font-size: 8pt;
        border: 0.3mm solid #999; padding: 1.5mm 2.5mm; }

    .qnum { position: absolute; width: 12mm; text-align: right; font-size: 9pt; }
    .bubble { position: absolute; width: {{ $layout::BUBBLE_D }}mm; height: {{ $layout::BUBBLE_D }}mm;
        border: 0.45mm solid #000; border-radius: {{ $layout::BUBBLE_D / 2 }}mm;
        text-align: center; font-size: 6pt; line-height: {{ $layout::BUBBLE_D - 1 }}mm; color: #555; }

    .foot { position: absolute; left: 26mm; right: 26mm; bottom: 10mm; text-align: center; font-size: 7.5pt; color: #333; }

    .questions { padding: 14mm; page-break-before: always; }
    .questions h2 { font-size: 12pt; margin-bottom: 4mm; }
    .q { margin-bottom: 4mm; }
    .q .qt { font-weight: bold; }
    .q .opts { margin: 1mm 0 0 8mm; }
    .q .opts span { display: inline-block; margin-right: 6mm; }
    .q .write { margin: 2mm 0 0 8mm; border-bottom: 0.3mm solid #000; height: 6mm; width: 150mm; }
</style>
</head>
<body>

{{-- ---------- Page 1: the bubble answer sheet ---------- --}}
<div class="sheet">
    {{-- Corner squares the scanner anchors on --}}
    <div class="marker" style="left: {{ $layout::MARKER_TL[0] - $layout::MARKER_SIZE / 2 }}mm; top: {{ $layout::MARKER_TL[1] - $layout::MARKER_SIZE / 2 }}mm;"></div>
    <div class="marker" style="left: {{ $layout::MARKER_TR[0] - $layout::MARKER_SIZE / 2 }}mm; top: {{ $layout::MARKER_TR[1] - $layout::MARKER_SIZE / 2 }}mm;"></div>
    <div class="marker" style="left: {{ $layout::MARKER_BL[0] - $layout::MARKER_SIZE / 2 }}mm; top: {{ $layout::MARKER_BL[1] - $layout::MARKER_SIZE / 2 }}mm;"></div>
    <div class="marker" style="left: {{ $layout::MARKER_BR[0] - $layout::MARKER_SIZE / 2 }}mm; top: {{ $layout::MARKER_BR[1] - $layout::MARKER_SIZE / 2 }}mm;"></div>

    <div class="head">
        <h1>{{ $quiz->title ?: $classwork->title }}</h1>
        <p>Answer Sheet &mdash; shade the bubble of your answer completely with a pencil or black pen.</p>
    </div>

    <div class="fields">
        <table width="100%">
            <tr>
                <td width="55%">Name: <span class="line" style="width: 70mm;">{{ isset($student) ? trim(($student->fname ?? '') . ' ' . ($student->lname ?? '')) : '' }}</span></td>
                <td width="25%">Section: <span class="line" style="width: 28mm;">{{ $student->section->name ?? '' }}</span></td>
                <td width="20%">Date: <span class="line" style="width: 22mm;"></span></td>
            </tr>
            <tr>
                <td width="55%">Roll No: <span class="line" style="width: 12mm;">{{ $rollNumber ?? '' }}</span></td>
                <td width="25%">LRN: <span class="line" style="width: 28mm;">{{ $student->lrn ?? '' }}</span></td>
                <td width="20%">Paper: <span class="line" style="width: 22mm;">AS-{{ $classwork->id }}</span></td>
            </tr>
        </table>
    </div>

    <div class="instructions">
        Shade one bubble per number. Do not fold the paper or mark the black corner squares &mdash;
        the checker uses them to read this sheet.
        @if (count($manual))
            Items without bubbles are answered in writing on the question pages.
        @endif
    </div>

    @foreach ($grid as $row)
        <div class="qnum" style="left: {{ $row['number_x'] - 12 }}mm; top: {{ $row['y'] - 2.2 }}mm;">{{ $row['number'] }}.</div>
        @foreach ($row['bubbles'] as $bubble)
            <div class="bubble" style="left: {{ $bubble['x'] - $layout::BUBBLE_D / 2 }}mm; top: {{ $bubble['y'] - $layout::BUBBLE_D / 2 }}mm;">{{ $bubble['label'] }}</div>
        @endforeach
    @endforeach

    <div class="foot">AS-{{ $classwork->id }} &middot; {{ $quiz->title ?: $classwork->title }} &middot; {{ count($grid) }} bubble item{{ count($grid) === 1 ? '' : 's' }}</div>
</div>

{{-- ---------- Page 2+: the quiz itself ---------- --}}
<div class="questions">
    <h2>{{ $quiz->title ?: $classwork->title }}</h2>

    @php $n = 0; @endphp
    @foreach ($grid as $row)
        <div class="q">
            <div class="qt">{{ ++$n }}. {{ $row['text'] }}</div>
            @if ($row['type'] === 'multiple-choice')
                <div class="opts">
                    @foreach (array_values((array) ($row['options'] ?? [])) as $i => $opt)
                        @php
                            $letter = chr(97 + $i);
                            $optText = is_array($opt) ? ($opt[$letter] ?? reset($opt)) : $opt;
                        @endphp
                        <span>{{ strtoupper($letter) }}. {{ is_string($optText) ? $optText : '' }}</span>
                    @endforeach
                </div>
            @elseif ($row['type'] === 'true-false')
                <div class="opts"><span>T. True</span><span>F. False</span></div>
            @endif
        </div>
    @endforeach

    @foreach ($manual as $q)
        <div class="q">
            <div class="qt">{{ ++$n }}. {{ $q['text'] }} <em>({{ $q['points'] }} pt{{ $q['points'] === 1 ? '' : 's' }}, answer in writing)</em></div>
            <div class="write">&nbsp;</div>
        </div>
    @endforeach
</div>

</body>
</html>