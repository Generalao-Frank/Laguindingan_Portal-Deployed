<?php

namespace App\Http\Controllers;

use App\Models\Quiz;
use App\Models\Subjects;
use Barryvdh\DomPDF\Facade\Pdf;

/**
 * The Quiz Library's printable paper, rendered server-side with DomPDF.
 *
 * Replaces the old browser print (window.print of the on-screen preview):
 * the button now simply downloads a PDF laid out the same way — header with
 * name/date/score lines, sections as Part I/II, options, and writing lines
 * for open-ended items. Correct answers are never printed.
 */
class QuizPaperController extends Controller
{
    public function download($quizId)
    {
        $quiz = Quiz::with('questionList.question')->find($quizId);

        if (!$quiz) {
            return response()->json(['success' => false, 'message' => 'Quiz not found.'], 404);
        }
        if ($quiz->questionList->isEmpty()) {
            return response()->json(['success' => false, 'message' => 'This quiz has no questions yet.'], 422);
        }

        // questionList comes ordered by section_order then order — fold the
        // flat rows into sections as the paper presents them.
        $sections = [];
        foreach ($quiz->questionList as $item) {
            $q = $item->question;
            if (!$q) {
                continue;
            }

            $key = $item->section_order ?? 0;
            if (!isset($sections[$key])) {
                $sections[$key] = [
                    'title'        => $item->section_title ?: null,
                    'instructions' => $item->section_instructions ?: null,
                    'questions'    => [],
                ];
            }

            $image = null;
            if ($q->question_image && is_file(public_path($q->question_image))) {
                $image = public_path($q->question_image);
            }

            $sections[$key]['questions'][] = [
                'text'    => trim(strip_tags((string) $q->question)),
                'type'    => $q->type,
                'points'  => (int) ($item->points ?? $q->points ?? 0),
                'options' => is_array($q->options) ? $q->options : (json_decode($q->options, true) ?: []),
                'image'   => $image,
            ];
        }
        $sections = array_values($sections);

        $totalPoints = 0;
        $totalItems = 0;
        foreach ($sections as $section) {
            foreach ($section['questions'] as $q) {
                $totalPoints += $q['points'];
                $totalItems++;
            }
        }

        $pdf = Pdf::loadView('pdf.quiz-paper', [
            'quiz'        => $quiz,
            'subjectName' => Subjects::find($quiz->subject_id)?->subject_name,
            'sections'    => $sections,
            'totalPoints' => $totalPoints,
            'totalItems'  => $totalItems,
        ])->setPaper('a4', 'portrait');

        $slug = preg_replace('/[^a-z0-9]+/i', '-', $quiz->title ?: 'quiz');

        return $pdf->download(strtolower(trim($slug, '-')) . '.pdf');
    }
}
