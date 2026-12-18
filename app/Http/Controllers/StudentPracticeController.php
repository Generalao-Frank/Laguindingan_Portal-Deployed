<?php

namespace App\Http\Controllers;

use App\Models\Students;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Student-facing study tools built from the student's own quiz history.
 *
 *  - GET  /api/student/weak-topics        concepts missed across every attempt
 *  - POST /api/student/practice-questions ungraded practice on one of them
 *
 * Each learning guide is otherwise stranded inside a single attempt, so a
 * student who has missed the same concept in four quizzes has no way to notice.
 * Aggregating by question summary surfaces that, and the practice endpoint
 * turns the diagnosis into something they can actually work on.
 *
 * A student can only ever read their OWN history: every query is scoped by the
 * authenticated user's student id, never by a client-supplied one.
 */
class StudentPracticeController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Concepts this student keeps getting wrong, most frequent first.
     */
    public function weakTopics(Request $request)
    {
        $request->validate([
            'subject_id' => 'nullable|integer',
            'limit'      => 'nullable|integer|min:1|max:50',
        ]);

        $student = $this->currentStudent();
        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student not found'], 404);
        }

        $limit = (int) ($request->limit ?? 15);

        // Group by the concept summary when the teacher wrote one, else by the
        // question text itself — a question with no summary is still a topic.
        $topicExpr = "COALESCE(NULLIF(TRIM(q.summary), ''), q.question)";

        $rows = DB::table('class_quiz_questions as cqq')
            ->join('class_quiz as cq', 'cq.id', '=', 'cqq.class_quiz_id')
            ->join('quiz_question as qq', 'qq.id', '=', 'cqq.quiz_question_id')
            ->join('questions as q', 'q.id', '=', 'qq.question_id')
            ->where('cq.student_id', $student->id)
            ->where('cqq.isCorrect', 0)
            // Only settled answers: a short answer still awaiting AI grading is
            // not yet known to be wrong.
            ->where(function ($w) {
                $w->whereNull('cqq.ai_grading_pending')->orWhere('cqq.ai_grading_pending', 0);
            })
            ->when($request->subject_id, fn ($qb) => $qb->where('q.subject_id', $request->subject_id))
            ->groupBy(DB::raw($topicExpr))
            ->select([
                DB::raw("{$topicExpr} as topic"),
                DB::raw('COUNT(*) as missed_count'),
                DB::raw('MAX(cqq.updated_at) as last_missed_at'),
                DB::raw('MAX(q.subject_id) as subject_id'),
                DB::raw('MAX(q.difficulty) as difficulty'),
                DB::raw('MAX(q.explanation) as explanation'),
            ])
            ->orderByDesc('missed_count')
            ->orderByDesc('last_missed_at')
            ->limit($limit)
            ->get();

        return response()->json([
            'success' => true,
            'topics'  => $rows->map(fn ($r) => [
                'topic'          => $this->readableTopic($r->topic),
                'raw_topic'      => $r->topic,
                'missed_count'   => (int) $r->missed_count,
                'last_missed_at' => $r->last_missed_at,
                'subject_id'     => $r->subject_id,
                'difficulty'     => $r->difficulty,
                'explanation'    => $r->explanation,
            ]),
        ]);
    }

    /**
     * Fresh practice questions on a topic. Ungraded and unrecorded — nothing
     * here touches a score, and no attempt is created.
     */
    public function practiceQuestions(Request $request)
    {
        $data = $request->validate([
            'topic'      => 'required|string|max:500',
            'count'      => 'nullable|integer|min:1|max:5',
            'difficulty' => 'nullable|string|in:easy,medium,hard',
        ]);

        $student = $this->currentStudent();
        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student not found'], 404);
        }

        $count      = (int) ($data['count'] ?? 3);
        $difficulty = $data['difficulty'] ?? 'medium';
        $topic      = $data['topic'];

        $system = <<<SYS
        You are a patient tutor writing practice questions for a student who has
        already got this concept wrong in a real exam. The goal is understanding,
        not assessment.

        Respond with VALID JSON only — no markdown, no commentary, no code fences.

        Schema: { "questions": [
          { "question": string,
            "choices": string[4],
            "correct_answer": string,
            "explanation": string,
            "hint": string }
        ] }

        Rules:
        - Exactly 4 choices, no "A)" / "B)" prefixes. correct_answer must be the
          literal text of the correct choice.
        - Test the same underlying concept, never reuse the original wording.
        - "explanation" says why the answer is right in 1-2 plain sentences.
        - "hint" nudges without giving the answer away.
        - Encouraging, plain language. No trick questions.
        SYS;

        $user = "Concept the student keeps missing: {$topic}\n\n"
              . "Write exactly {$count} multiple-choice practice question(s) at {$difficulty} difficulty. "
              . "Return ONLY the JSON object from the system message.";

        try {
            $raw = $this->callAi([
                ['role' => 'system', 'content' => $system],
                ['role' => 'user',   'content' => $user],
            ]);

            $parsed = $this->parseJson($raw);
            $items  = $parsed['questions'] ?? [];

            $questions = [];
            foreach (array_values($items) as $i => $q) {
                $choices = is_array($q['choices'] ?? null) ? array_values($q['choices']) : [];
                if (count($choices) < 2 || empty($q['question'])) {
                    continue;
                }
                $questions[] = [
                    'id'             => 'practice-' . $i,
                    'question'       => $q['question'],
                    'choices'        => $choices,
                    'correct_answer' => $q['correct_answer'] ?? $choices[0],
                    'explanation'    => $q['explanation'] ?? '',
                    'hint'           => $q['hint'] ?? null,
                ];
            }

            if (empty($questions)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Could not generate practice questions right now. Please try again.',
                ], 502);
            }

            return response()->json(['success' => true, 'questions' => $questions]);
        } catch (\Throwable $e) {
            Log::error('practiceQuestions error', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Could not generate practice questions right now. Please try again.',
            ], 502);
        }
    }

    /**
     * Summaries are written as meta-descriptions of the question ("This
     * question tests the student's knowledge of WebSockets"), which reads badly
     * as a topic heading. Strip the framing so the student sees the concept.
     */
    private function readableTopic(string $topic): string
    {
        $cleaned = preg_replace(
            '/^this question (tests|assesses|checks|evaluates|covers)\s+'
            . '(the student\'?s?\s+)?'
            . '(knowledge|understanding|ability|concept|comprehension|grasp)?\s*'
            . '(of|to|on|about)?\s*/i',
            '',
            trim($topic),
        );

        $cleaned = trim($cleaned ?: $topic, " \t\n\r\0\x0B.");

        if ($cleaned === '') {
            return $topic;
        }

        return mb_strtoupper(mb_substr($cleaned, 0, 1)) . mb_substr($cleaned, 1);
    }

    private function currentStudent(): ?Students
    {
        $user = Auth::user();
        return $user ? Students::where('user_id', $user->id)->first() : null;
    }

    private function callAi(array $messages): string
    {
        $apiKey  = env('AI_API_KEY');
        $model   = env('AI_MODEL', 'llama-3.3-70b-versatile');
        $baseUrl = env('AI_BASE_URL', 'https://api.groq.com/openai/v1');

        if (!$apiKey) {
            throw new \Exception('AI_API_KEY not configured');
        }

        $response = Http::withToken($apiKey)
            ->timeout(55)
            ->post("{$baseUrl}/chat/completions", [
                'model'           => $model,
                'temperature'     => 0.6,
                'messages'        => $messages,
                'response_format' => ['type' => 'json_object'],
            ]);

        if (!$response->successful()) {
            throw new \Exception('AI provider error: ' . $response->body());
        }

        return $response->json()['choices'][0]['message']['content'] ?? '';
    }

    private function parseJson(string $raw): array
    {
        $raw = trim($raw);
        $raw = preg_replace('/^```(?:json)?/i', '', $raw);
        $raw = preg_replace('/```$/i', '', $raw);

        $parsed = json_decode(trim($raw), true);

        return is_array($parsed) ? $parsed : [];
    }
}
