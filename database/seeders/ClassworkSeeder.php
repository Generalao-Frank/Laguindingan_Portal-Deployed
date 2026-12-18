<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * For each seeded classroom: one topic and one item per class-record component
 * (Written Work = the quiz, Performance Task, Quarterly Assessment), with
 * scores for every enrolled learner. The quiz item also gets a full attempt
 * (class_quiz + class_quiz_questions) per learner, and the performance task
 * gets an attachment, a link, submissions and a few comments.
 *
 * One learner per classroom has "turned in" the performance task but is not
 * graded yet, so the teacher's grading screen has something to do.
 */
class ClassworkSeeder extends Seeder
{
    use SeedsRows;

    public function run(): void
    {
        $days = $this->schoolDays(25);

        $classrooms = DB::table('classroom')->where('slug', 'like', 'seed-%')->orderBy('id')->get();

        foreach ($classrooms as $classroom) {
            $subject       = DB::table('subjects')->find($classroom->subject_id);
            $teacherUserId = DB::table('faculty')->where('id', $classroom->faculty_id)->value('user_id');
            $studentIds    = DB::table('classroom_students')
                ->where('class_id', $classroom->id)
                ->orderBy('student_id')
                ->pluck('student_id')
                ->values()
                ->all();
            $quiz = DB::table('quizzes')
                ->where('subject_id', $subject->id)
                ->where('title', $subject->subject_name . ' Quiz 1')
                ->first();

            $topicId = $this->upsert('classwork_topics', [
                'class_id' => $classroom->id,
                'name'     => "Unit 1: {$subject->subject_name} Basics",
            ], [
                'description' => 'Introductory lessons for the first quarter.',
                'order'       => 1,
                'published'   => 1,
            ]);

            $items = [
                ['ww1', 'Quiz 1', 'written-work', $quiz->total_points ?? 10, $days[5],
                    'Answer the quiz on your own. Read each question carefully.'],
                ['pt1', 'Performance Task 1', 'performance-task', 20, $days[10],
                    'Complete the worksheet and submit a photo or file of your output.'],
                ['qa1', 'First Quarterly Assessment', 'quarterly-assessment', 30, $days[20],
                    'Covers all lessons from the first quarter.'],
            ];

            foreach ($items as [$key, $title, $type, $points, $due, $instructions]) {
                $workId = $this->upsert('classwork', ['slug' => "{$classroom->slug}-{$key}"], [
                    'class_id'             => $classroom->id,
                    'title'                => $title,
                    'instructions'         => $instructions,
                    'type'                 => $type,
                    'quarter'              => 'first',
                    'topic_id'             => $topicId,
                    'points_possible'      => $points,
                    'due_date'             => $due->copy()->setTime(17, 0),
                    'published'            => 1,
                    'allow_read_aloud'     => 1,
                    'close_after_due_date' => 0,
                    'quiz_id'              => ($key === 'ww1' && $quiz) ? $quiz->id : null,
                ]);

                if ($key === 'ww1' && $quiz) {
                    $this->quizAttempts($workId, $quiz, $studentIds, $due);
                } else {
                    $this->manualScores($workId, $studentIds, $points, $key, $due);
                }

                if ($key === 'pt1') {
                    $this->performanceTaskExtras($workId, $studentIds, $teacherUserId, $due);
                }
            }
        }

        // `rubrics` is a placeholder table with no columns of its own yet.
        if (! DB::table('rubrics')->exists()) {
            DB::table('rubrics')->insert(['created_at' => now(), 'updated_at' => now()]);
        }
    }

    /** Scores for items that are graded by hand: 70–99% of the points. */
    private function manualScores(int $workId, array $studentIds, $points, string $key, Carbon $due): void
    {
        foreach ($studentIds as $i => $studentId) {
            $pending = $key === 'pt1' && $i === 7;
            $score   = round($points * (70 + (($studentId * 7 + $workId * 3) % 30)) / 100, 1);

            $this->upsert('classwork_scores', ['classwork_id' => $workId, 'student_id' => $studentId], [
                'score'           => $pending ? null : $score,
                'status'          => $pending ? 'turned_in' : 'graded',
                'submitted_at'    => $due->copy()->subDay()->setTime(14, 0),
                'graded_at'       => $pending ? null : $due->copy()->addDay()->setTime(10, 0),
                'teacher_comment' => $pending ? null : ($score / $points >= 0.9 ? 'Excellent work!' : 'Good job. Keep practicing.'),
            ]);
        }
    }

    /** One finished attempt per learner; roughly three in four answers are correct. */
    private function quizAttempts(int $workId, $quiz, array $studentIds, Carbon $due): void
    {
        $questions = DB::table('quiz_question as qq')
            ->join('questions as q', 'q.id', '=', 'qq.question_id')
            ->where('qq.quiz_id', $quiz->id)
            ->orderBy('qq.section_order')
            ->orderBy('qq.order')
            ->get(['qq.id as qq_id', 'qq.points', 'q.type', 'q.correct_answer']);

        foreach ($studentIds as $studentId) {
            $start = $due->copy()->subDay()->setTime(9, 0);

            $attemptId = $this->upsert('class_quiz', ['classwork_id' => $workId, 'student_id' => $studentId], [
                'status'     => 'done',
                'date'       => $start->toDateString(),
                'time'       => $start->format('H:i:s'),
                'start_time' => $start,
                'end_time'   => $start->copy()->addMinutes(12),
            ]);

            $total = 0;
            foreach ($questions as $n => $q) {
                $correct = (($studentId + $n) % 4) !== 0;
                $earned  = $correct ? $q->points : ($q->type === 'short-answer' ? 1 : 0);
                $total  += $earned;

                $this->upsert('class_quiz_questions', [
                    'class_quiz_id'    => $attemptId,
                    'quiz_question_id' => $q->qq_id,
                ], [
                    'answer'        => $correct ? $q->correct_answer : $this->wrongAnswer($q),
                    'answered_at'   => $start->copy()->addMinutes(2 + $n * 2),
                    'no'            => $n + 1,
                    'isCorrect'     => $correct ? 1 : 0,
                    'points'        => $q->points,
                    'points_earned' => $earned,
                ]);
            }

            $this->upsert('classwork_scores', ['classwork_id' => $workId, 'student_id' => $studentId], [
                'score'        => $total,
                'status'       => 'graded',
                'submitted_at' => $start->copy()->addMinutes(12),
                'graded_at'    => $start->copy()->addMinutes(12),
            ]);
        }
    }

    private function wrongAnswer($q): string
    {
        if ($q->type === 'true-false') {
            return $q->correct_answer === 'True' ? 'False' : 'True';
        }
        if ($q->type === 'multiple-choice') {
            return $q->correct_answer === 'A' ? 'B' : 'A';
        }

        return 'N/A';
    }

    private function performanceTaskExtras(int $workId, array $studentIds, ?int $teacherUserId, Carbon $due): void
    {
        $this->upsert('classwork_attachments', [
            'classwork_id' => $workId,
            'file_link'    => 'classwork/sample-worksheet.pdf',
        ], ['ext' => 'pdf']);

        $this->upsert('classwork_links', [
            'classwork_id' => $workId,
            'link'         => 'https://example.com/learning-resource',
        ]);

        // Submissions: mostly files, one pasted link.
        foreach ($studentIds as $i => $studentId) {
            $isLink = $i === 1;

            $this->upsert('student_submission', ['classwork_id' => $workId, 'student_id' => $studentId], [
                'file_link' => $isLink
                    ? 'https://docs.google.com/document/d/sample-output'
                    : "submissions/pt1/{$workId}-{$studentId}.pdf",
                'type'      => $isLink ? 'link' : 'file',
                'ext'       => $isLink ? 'link' : 'pdf',
            ]);
        }

        // A short comment thread on the task.
        $studentUserId = isset($studentIds[0])
            ? DB::table('students')->where('id', $studentIds[0])->value('user_id')
            : null;

        $thread = [
            [$teacherUserId, 'Please read the instructions carefully before starting.'],
            [$studentUserId, "Good day, ma'am! May we use colored paper for this task?"],
            [$teacherUserId, 'Yes, you may use any paper you have at home.'],
        ];

        foreach ($thread as [$userId, $content]) {
            if (! $userId) {
                continue;
            }

            $this->upsert('class_comments', [
                'classwork_id' => $workId,
                'user_id'      => $userId,
                'content'      => $content,
            ], ['is_read' => 0]);
        }
    }
}
