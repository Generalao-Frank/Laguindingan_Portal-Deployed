<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
    /* DomPDF applies @page margins as the root element's margin, so never
       reset `html` (or use a `*` reset) here — either one prints the paper
       edge-to-edge with no margin at all. */
    @page { margin: 16mm 15mm; }
    body { margin: 0; padding: 0; font-family: "DejaVu Sans", sans-serif; font-size: 10pt; color: #111; }
    h1, h2, p, ol, li, div, table, td { margin: 0; padding: 0; }

    .head { text-align: center; margin-bottom: 4mm; }
    .head h1 { font-size: 14pt; }
    .head .subject { font-size: 10pt; color: #333; margin-top: 1mm; }

    .meta { width: 100%; margin: 4mm 0 3mm; font-size: 9.5pt; }
    .meta td { padding: 1mm 3mm 1mm 0; }
    .line { display: inline-block; border-bottom: 0.3mm solid #000; }

    .general { border: 0.3mm solid #999; padding: 2mm 3mm; font-size: 8.5pt; margin-bottom: 4mm; }

    .part { margin-top: 5mm; }
    .part h2 { font-size: 11pt; border-bottom: 0.3mm solid #444; padding-bottom: 1mm; margin-bottom: 2mm; }
    .part h2 .pts { float: right; font-size: 8.5pt; font-weight: normal; color: #444; }
    .part .instructions { font-size: 9pt; font-style: italic; color: #333; margin-bottom: 2.5mm; }

    .q { margin-bottom: 3.5mm; page-break-inside: avoid; }
    .q .qt { font-weight: bold; }
    .q .pts { font-weight: normal; font-size: 8.5pt; color: #444; }
    .q img { max-width: 90mm; max-height: 50mm; margin: 1.5mm 0 0 7mm; }
    .q ol { list-style: none; margin: 1.5mm 0 0 7mm; }
    .q ol li { margin-bottom: 1.4mm; }
    .q ol li .opt-letter { display: inline-block; width: 7mm; font-weight: bold; }
    /* Empty circle the learner shades — matches the on-screen preview. */
    .q ol li .opt-bubble {
        display: inline-block; width: 3.6mm; height: 3.6mm;
        border: 0.35mm solid #111; border-radius: 1.8mm;
        margin-right: 2.5mm;
    }
    .writeline { border-bottom: 0.3mm solid #000; height: 6.5mm; margin: 1.5mm 0 0 7mm; width: 92%; }

    .foot { text-align: center; margin-top: 8mm; font-size: 9pt; color: #333; }
</style>
</head>
<body>

<div class="head">
    <h1>{{ $quiz->title }}</h1>
    @if ($subjectName)
        <div class="subject">{{ $subjectName }}</div>
    @endif
</div>

<table class="meta">
    {{-- Widths are tuned to the 180mm content area (A4 less 15mm side
         margins); wider fills push Section/Score onto a second line. --}}
    <tr>
        <td width="40%">Name: <span class="line" style="width: 52mm;">&nbsp;</span></td>
        <td width="21%">Date: <span class="line" style="width: 22mm;">&nbsp;</span></td>
        <td width="22%">Section: <span class="line" style="width: 20mm;">&nbsp;</span></td>
        <td width="17%">Score: <span class="line" style="width: 9mm;">&nbsp;</span>/{{ $totalPoints }}</td>
    </tr>
</table>

<div class="general">
    <strong>General Instructions:</strong> Read each question carefully. Write your answers legibly
    in the spaces provided. Erasures and alterations may invalidate your answer.
    ({{ $totalItems }} item{{ $totalItems === 1 ? '' : 's' }}@if($totalPoints > 0), {{ $totalPoints }} points @endif)
</div>

@php
    $roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];
    $n = 0;
@endphp

@foreach ($sections as $si => $section)
    <div class="part">
        @if (count($sections) > 1 || $section['title'])
            <h2>
                Part {{ $roman[$si] ?? $si + 1 }}. {{ $section['title'] ?: '' }}
                <span class="pts">{{ count($section['questions']) }} item{{ count($section['questions']) === 1 ? '' : 's' }}</span>
            </h2>
        @endif
        @if ($section['instructions'])
            <div class="instructions">Instructions: {{ $section['instructions'] }}</div>
        @endif

        @foreach ($section['questions'] as $q)
            <div class="q">
                <div class="qt">{{ ++$n }}. {{ $q['text'] }}
                    @if ($q['points'] > 0)
                        <span class="pts">({{ $q['points'] }} {{ $q['points'] === 1 ? 'pt' : 'pts' }})</span>
                    @endif
                </div>

                @if ($q['image'])
                    <img src="{{ $q['image'] }}" alt="">
                @endif

                @if ($q['type'] === 'multiple-choice' && count($q['options']))
                    <ol>
                        @foreach ($q['options'] as $i => $opt)
                            @php
                                $letter = chr(97 + $i);
                                $optText = is_array($opt) ? ($opt[$letter] ?? (is_string(reset($opt)) ? reset($opt) : '')) : $opt;
                            @endphp
                            <li><span class="opt-letter">{{ strtoupper($letter) }}.</span><span class="opt-bubble"></span>{{ is_string($optText) ? $optText : '' }}</li>
                        @endforeach
                    </ol>
                @elseif ($q['type'] === 'true-false')
                    <ol>
                        <li><span class="opt-letter">A.</span><span class="opt-bubble"></span>True</li>
                        <li><span class="opt-letter">B.</span><span class="opt-bubble"></span>False</li>
                    </ol>
                @elseif ($q['type'] === 'short-answer')
                    <div class="writeline">&nbsp;</div>
                    <div class="writeline">&nbsp;</div>
                    <div class="writeline">&nbsp;</div>
                @else
                    <div class="writeline">&nbsp;</div>
                @endif
            </div>
        @endforeach
    </div>
@endforeach

<div class="foot">&mdash; End of Examination &mdash; Good luck!</div>

</body>
</html>
