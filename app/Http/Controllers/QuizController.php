<?php

namespace App\Http\Controllers;

use App\Models\Quiz;
use App\Models\QuizQuestion;
use App\Models\ClassQuiz;
use App\Models\Students;
use App\Models\Classwork;
use App\Models\ClassQuizQuestions;
use App\Models\ClassworkScores;
use App\Models\Question;
use App\Models\Settings;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Carbon\Carbon;


class QuizController extends Controller
{
    public function store(Request $request)
    {
        DB::beginTransaction();
        try {
            $request->validate([
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'quiz_image_file' => 'nullable|image|max:5120',
                'category' => 'nullable|string|max:100',
                'difficulty' => 'nullable|string|max:50',
                'duration' => 'nullable|integer|min:1',
                'time_limit' => 'nullable|integer|min:1',
                'passing_score' => 'nullable|integer|min:0|max:100',
                'attempts_allowed' => 'nullable|integer|min:1|max:10',
                'questions' => 'required|array',
            ]);

            $quizImage = $request->input('quiz_image');

            if ($request->hasFile('quiz_image_file')) {
                $imageFile = $request->file('quiz_image_file');
                File::ensureDirectoryExists(public_path('uploads/quiz-list/covers'));
                $quizImage = time() . '_quiz_cover_' . Str::random(8) . '.' . $imageFile->getClientOriginalExtension();
                $imageFile->move(public_path('uploads/quiz-list/covers'), $quizImage);
            }

            // Create the quiz
            $quiz = Quiz::create([
                'subject_id' => $request->subject_id,
                'title' => $request->title,
                'description' => $request->description,
                'quiz_image' => $quizImage,
                'category' => $request->category,
                'difficulty' => $request->difficulty,
                'date' => $request->date,
                'time_limit' => $request->duration ?? $request->time_limit,
                'has_time_limit' => $request->boolean('has_time_limit', true),
                'passing_score' => $request->input('passing_score', 70),
                'attempts_allowed' => $request->input('attempts_allowed', 1),
                'shuffle_questions' => $request->boolean('shuffle_questions', true),
                'show_results_immediately' => $request->boolean('show_results_immediately', true),
                'allow_retake' => $request->boolean('allow_retake', true),
                'show_correct_answers' => $request->boolean('show_correct_answers', false),
                'require_all_questions' => $request->boolean('require_all_questions', true),
                'is_published' => $request->boolean('is_published', false),
                'published_at' => $request->boolean('is_published', false) ? now() : null,
                'total_points' => $request->total_points,
                'created_by'    =>  auth('api')->user()->id,
            ]);

            // Add questions
            foreach ($request->questions as $questionData) {
                $question = QuizQuestion::create([
                    'quiz_id' => $quiz->id,
                    'question_id' => $questionData['id'],
                    'section_id' => $questionData['section_id'] ?? null,
                    'section_title' => $questionData['section_title'] ?? null,
                    'section_instructions' => $questionData['section_instructions'] ?? null,
                    'section_order' => $questionData['section_order'] ?? 0,
                    'order' => $questionData['order'] ?? 0,
                    'points' => $questionData['points'] ?? 1,
                ]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Quiz created successfully',
                'quiz_id' => $quiz->id
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to create quiz',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show(Request $request)
    {
        $subjectId = $request->input('subject_id');
        $year      = $request->input('year');   // created_at year filter

        $quizzes = Quiz::with([
            'questions',
            'questionList.question',
            'classworks.scores.student',
        ])
            ->withCount('questions')
            ->where('created_by', auth('api')->user()->id)
            ->when($subjectId, fn($q) => $q->where('subject_id', $subjectId))
            ->when($year,      fn($q) => $q->whereYear('created_at', $year))
            ->latest()
            ->get()
            ->map(function ($quiz) {
                $quiz->question_count = $quiz->questions_count;
                $quiz->submissions    = $quiz->classworks->flatMap->scores->values();
                return $quiz;
            });

        return response()->json($quizzes);
    }

    /**
     * Return the distinct years in which the authenticated user has created quizzes.
     * Used to populate the Year filter dropdown on the Quiz List page.
     */
    public function getCreatedYears()
    {
        $years = Quiz::where('created_by', auth('api')->user()->id)
            ->selectRaw('YEAR(created_at) as year')
            ->distinct()
            ->orderByRaw('YEAR(created_at) DESC')
            ->pluck('year')
            ->filter()
            ->values();

        return response()->json($years);
    }

    public function getStudentDetails()
    {
        $user = auth('api')->user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }
        $student = Students::where('user_id', $user->id)->first();
        if (!$student) {
            return response()->json(['error' => 'Student not found'], 404);
        }

        return $student;
    }

    public function startQuizWork(Request $request)
    {

        DB::beginTransaction();
        $classwork_id = ($request->id ? getClassWorkId($request->id)->id : null);
        $student_id   = $this->getStudentDetails()->id;

        try {
            $result = $this->openQuizRequest($classwork_id, $student_id);

            DB::commit();

            return response()->json([
                'success'       => true,
                'message'       => $result['created']
                    ? 'Quiz created successfully'
                    : 'Quiz updated successfully',
                'quiz_id'       => $result['class_quiz']->id,
                'class_quiz_id' => $result['class_quiz']->id,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to process quiz',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function checkQuizApproval(Request $request)
    {
        $exists = ClassQuiz::where('id', $request->quizId)
            ->where('status', 'approved-admin')
            ->first();
        if (!empty($exists)) {
            // $quiz_data = Quiz::where('id', $exists->quiz_id)
            //     ->first();
            // if (!$quiz_data) {
            $quiz = Classwork::where('id', $exists->classwork_id)->first();
            $question = QuizQuestion::with(['questionList'])->where('quiz_id', $quiz->quiz_id)->inRandomOrder()
                ->get();
            $quiz_data = Quiz::where('id', $quiz->quiz_id)
                ->first();
            return response()->json([
                'class_quiz' => $exists,
                'quiz' => $quiz,
                'quiz_data' => $quiz_data,
                'questions' => $question,
                'approved' => true,
            ]);
            //}
            // return response()->json([
            //     'approved' => false,
            // ]);
        }

        return response()->json([
            'approved' => false,
        ]);
    }


    public function getQuizRequest()
    {
        // One-shot hydration for the faculty panel on mount — Reverb handles
        // everything live after that. The previous 1-minute window caused
        // pending requests to silently disappear if the teacher took longer
        // than 60s to react.
        //
        // Scoped to the logged-in instructor: a faculty only ever sees pending
        // requests for classrooms they own. Non-faculty (admin/student) get an
        // empty list — approval requests are an instructor-only concern.
        $user = auth('api')->user();
        $faculty = \App\Models\Faculties::where('user_id', $user->id)->first();

        if (!$faculty) {
            return response()->json([]);
        }

        $quizzes = ClassQuiz::with(['student.user', 'classwork', 'classwork.classroom'])
            ->where('status', 'pending')
            ->where('updated_at', '>=', now()->subMinutes(1))
            ->whereHas('classwork.classroom', function ($q) use ($faculty) {
                $q->where('faculty_id', $faculty->id);
            })
            ->orderByDesc('updated_at')
            ->get();

        return response()->json($quizzes);
    }

    public function approveRequest(Request $request)
    {
        DB::beginTransaction();
        try {
            $classwork_id = $request->classwork_id;
            $students     = $request->students ?? [];

            $classwork = Classwork::with('classroom', 'quiz')->find($classwork_id);

            if (!$classwork) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Classwork not found',
                ], 404);
            }

            $approved = [];

            foreach ($students as $student_id) {
                $quizRequest = ClassQuiz::with(['student', 'classwork', 'classwork.classroom'])
                    ->where('classwork_id', $classwork_id)
                    ->where('student_id', $student_id)
                    ->first();

                if (!$quizRequest) {
                    continue;
                }

                // 1) Persist the approval to DB
                $quizRequest->update([
                    'status'     => 'approved-admin',
                    'updated_at' => now(),
                    'start_time' => now(),
                ]);



                $approved[] = $quizRequest->id;
            }

            DB::commit();

            return response()->json([
                'success'      => true,
                'message'      => count($approved) . ' request(s) approved',
                'approved_ids' => $approved,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('approveRequest failed', [
                'error' => $e->getMessage(),
                'file'  => $e->getFile(),
                'line'  => $e->getLine(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to approve request',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Check and log available questions for debugging
     *
     * @param int $quiz_id
     * @return void
     */
    private function logAvailableQuestions(int $quiz_id): void
    {
        $questions = QuizQuestion::with('question')
            ->where('quiz_id', $quiz_id)
            ->get()
            ->map(function ($qq) {
                return [
                    'id' => $qq->id,
                    'question_id' => $qq->question_id,
                    'question_text' => $qq->question?->question ?? 'N/A',
                    'type' => $qq->question?->type ?? 'N/A',
                    'correct_answer' => $qq->question?->correct_answer ?? 'N/A',
                    'points' => $qq->points,
                ];
            });

        Log::info('Available Questions for Quiz', [
            'quiz_id' => $quiz_id,
            'question_count' => $questions->count(),
            'questions' => $questions->toArray(),
        ]);
    }

    /**
     * Verify student answer against correct answer
     * Handles multiple question types with case-insensitive text comparison
     *
     * @param string|null $studentAnswer
     * @param string|null $correctAnswer
     * @param string $questionType
     * @return bool
     */
    private function verifyAnswer(?string $studentAnswer, ?string $correctAnswer, string $questionType): bool
    {
        if (!$studentAnswer || !$correctAnswer) {
            return false;
        }

        // For multiple-choice and true-false: exact match
        if ($questionType === 'multiple-choice' || $questionType === 'true-false') {
            return $studentAnswer === $correctAnswer;
        }

        // For text-based answers: normalize and compare
        if ($questionType === 'fill-blanks' || $questionType === 'short-answer') {
            $studentClean = strtolower(trim(preg_replace('/\s+/', ' ', $studentAnswer)));
            $correctClean = strtolower(trim(preg_replace('/\s+/', ' ', $correctAnswer)));
            return $studentClean === $correctClean;
        }

        return false;
    }

    public function saveStudentQuiz(Request $request)
    {

        DB::beginTransaction();
        try {
            $answers = $request->answers;
            $class_quiz = ClassQuiz::with(['classwork'])->find($request->class_quiz_id);

            // Check if quiz is already completed
            if ($class_quiz->status === 'done') {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'This quiz has already been completed and cannot be resubmitted.',
                ], 409);
            }

            $total_score = 0;
            $total_points = 0;
            $hasShortAnswers = false;
            foreach ($answers as $index => $answer) {
                // quiz_question table stores question_id, not id - so the questionId is actually the question_id
                $quiz_question = QuizQuestion::with('question')
                    ->where('question_id', $answer['questionId'])
                    ->where('quiz_id', $class_quiz->classwork->quiz_id)
                    ->first();


                // Check if question exists in database
                if (!$quiz_question || !$quiz_question->question) {
                    Log::error("QuizQuestion not found", [
                        'questionId' => $answer['questionId'],
                        'quiz_id' => $request->quiz_id,
                        'answer_index' => $index,
                        'class_quiz_id' => $request->class_quiz_id,
                    ]);
                    // Log all available questions for this quiz to help debug
                    $this->logAvailableQuestions($request->quiz_id);
                    throw new \Exception("Question with ID {$answer['questionId']} not found in this quiz. Please verify the question exists.");
                }

                // Get the actual question details
                $question = $quiz_question->question;


                // Verify required fields exist
                if (!isset($question->correct_answer) || !isset($question->type) || !isset($quiz_question->points)) {
                    Log::error("Question missing required fields", [
                        'questionId' => $answer['questionId'],
                        'question' => $question->toArray(),
                    ]);
                    throw new \Exception("Question with ID {$answer['questionId']} is missing required fields (correct_answer, type, or points).");
                }

                $isShortAnswer = $question->type === 'short-answer';

                // Device-reported answer time. Clamped to the attempt's own
                // lifetime so a wrong or tampered clock cannot place an answer
                // outside the exam.
                $answeredAt = null;
                if (!empty($answer['answeredAt'])) {
                    try {
                        $claimed = Carbon::parse($answer['answeredAt']);
                        $earliest = $class_quiz->created_at ?? now()->subDay();
                        if ($claimed->betweenIncluded($earliest, now())) {
                            $answeredAt = $claimed;
                        }
                    } catch (\Throwable $e) {
                        // unparseable — leave null rather than reject the submit
                    }
                }

                if ($isShortAnswer) {
                    // Short-answer questions are graded by AI in a background job.
                    // Store the answer as pending (0 pts) so the quiz can be marked done
                    // immediately; the job will update the score once AI evaluates it.
                    $hasShortAnswers = true;
                    $total_points += $quiz_question->points;

                    ClassQuizQuestions::updateOrCreate(
                        [
                            'class_quiz_id'    => $request->class_quiz_id,
                            'quiz_question_id' => $quiz_question->id,
                        ],
                        [
                            'answer'             => $answer['selectedAnswer'],
                            'answered_at'        => $answeredAt,
                            'no'                 => $index + 1,
                            'points'             => $quiz_question->points,
                            'points_earned'      => 0,
                            'isCorrect'          => 0,
                            'ai_grading_pending' => 1,
                        ]
                    );
                } else {
                    // Verify answer on backend - compare with correct answer from database
                    $isCorrect = $this->verifyAnswer(
                        $answer['selectedAnswer'],
                        $question->correct_answer,
                        $question->type
                    );

                    if ($isCorrect) {
                        $total_score += $quiz_question->points;
                    }
                    $total_points += $quiz_question->points;

                    ClassQuizQuestions::updateOrCreate(
                        [
                            'class_quiz_id'    => $request->class_quiz_id,
                            'quiz_question_id' => $quiz_question->id,
                        ],
                        [
                            'answer'        => $answer['selectedAnswer'],
                            'answered_at'   => $answeredAt,
                            'no'            => $index + 1,
                            'points'        => $quiz_question->points,
                            'points_earned' => $isCorrect ? $quiz_question->points : 0,
                            'isCorrect'     => $isCorrect ? 1 : 0,
                        ]
                    );
                }
            }

            // Log::info("Quiz scoring summary", [
            //     'class_quiz_id' => $request->class_quiz_id,
            //     'total_score' => $total_score,
            //     'total_points' => $total_points,
            //     'percentage' => $total_points > 0 ? ($total_score / $total_points * 100) : 0,
            // ]);

            $class_quiz->update([
                'status' => "done",
                'start_time' => $request->dateStart,
                'end_time' => $request->dateEnd,
                'total_score' => $total_score,
                'total_points' => $total_points,
            ]);

            ClassworkScores::updateOrCreate(
                [
                    'student_id' => $class_quiz["student_id"],
                    'classwork_id' => $class_quiz["classwork_id"],
                ],
                [
                    'score' => $total_score,
                    'status' => "graded",
                ]
            );

            DB::commit();


            return response()->json([
                'success' => true,
                'message' => 'Quiz saved successfully.',
                'data' => [
                    'total_score'           => $total_score,
                    'total_points'          => $total_points,
                    'ai_grading_pending'    => $hasShortAnswers,
                ]
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Quiz Save Error:', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to save quiz.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function getQuizStatuses($class_id)
    {
        $classwork_id = getClassWorkId($class_id)->id ?? null;

        $quizzes = ClassQuiz::with([
            'student.user:id,image',
            'questions.quizQuestionList.question',
        ])
            ->where('classwork_id', $classwork_id)
            ->get();

        // ->map(function ($quiz) {
        //     // $question_list = $quiz->questions;
        //     // foreach ($question_list as $k) {
        //     //     $ClassQuizQuestions = ClassQuizQuestions::where('class_quiz_id', $k->class_quiz_id)->get();
        //     //     foreach ($ClassQuizQuestions as $ClassQuizQuestion) {
        //     //         $QuizQuestions = QuizQuestion::where('id',$ClassQuizQuestion->quiz_question_id)->get();
        //     //         foreach($QuizQuestions  as $QuizQuestion){
        //     //                $Question = Question::where('id', $QuizQuestion->question_id)->first();
        //     //                var_dump( $Question);
        //     //         }
        //     //     }
        //     // }
        //     // Calculate score
        //     $totalQuestions = $quiz->questions->count();
        //     $correctAnswers = $quiz->questions->where('isCorrect', true)->count();
        //     $quiz->score = $totalQuestions > 0
        //         ? "{$correctAnswers}/{$totalQuestions}"
        //         : "0/0";

        //     return $quiz;
        // });

        return response()->json($quizzes);
    }

    public function updateQuizQuestionScore(Request $request)
    {
        $validated = $request->validate([
            'class_quiz_id' => 'required|integer|exists:class_quiz,id',
            'class_quiz_question_id' => 'required|integer|exists:class_quiz_questions,id',
            'points_earned' => 'required|numeric|min:0',
            'isCorrect' => 'required|in:0,1',
        ]);

        DB::beginTransaction();

        try {
            $classQuiz = ClassQuiz::findOrFail($validated['class_quiz_id']);
            $classQuizQuestion = ClassQuizQuestions::where('id', $validated['class_quiz_question_id'])
                ->where('class_quiz_id', $classQuiz->id)
                ->firstOrFail();

            $maxPoints = (float) ($classQuizQuestion->points ?? 0);
            $earnedPoints = (float) $validated['points_earned'];
            $isCorrect = (int) $validated['isCorrect'];

            if ($earnedPoints > $maxPoints) {
                return response()->json([
                    'success' => false,
                    'message' => "Score cannot be greater than {$maxPoints}.",
                ], 422);
            }

            if (!$isCorrect && $earnedPoints != 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Wrong status must have a score of 0.',
                ], 422);
            }

            if ($isCorrect && $maxPoints > 0 && $earnedPoints <= 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Correct status must have a score greater than 0.',
                ], 422);
            }

            $classQuizQuestion->update([
                'points_earned' => $earnedPoints,
                'isCorrect' => $isCorrect,
            ]);

            $totalScore = (float) ClassQuizQuestions::where('class_quiz_id', $classQuiz->id)
                ->sum('points_earned');
            $totalPoints = (float) ClassQuizQuestions::where('class_quiz_id', $classQuiz->id)
                ->sum('points');

            $classQuiz->update([
                'total_score' => $totalScore,
                'total_points' => $totalPoints,
            ]);

            ClassworkScores::updateOrCreate(
                [
                    'student_id' => $classQuiz->student_id,
                    'classwork_id' => $classQuiz->classwork_id,
                ],
                [
                    'score' => $totalScore,
                    'status' => 'graded',
                ]
            );


            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Question score updated successfully.',
                'total_score' => $totalScore,
                'total_points' => $totalPoints,
                'question' => [
                    'id' => $classQuizQuestion->id,
                    'points_earned' => $earnedPoints,
                    'isCorrect' => $isCorrect,
                ],
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Failed to update question score.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }


    public function questionsStatistics($id)
    {
        $classwork_id = getClassWorkId($id)->id ?? null;

        $quizzes = ClassQuiz::with(['student', 'questions.quizQuestionList.question'])
            ->where('classwork_id', $classwork_id)
            ->get();

        $stats = [];

        foreach ($quizzes as $quiz) {
            foreach ($quiz->questions as $question) {
                $questionId   = $question->quizQuestionList->question->id ?? null;
                $questionText = $question->quizQuestionList->question->question ?? null;

                if ($questionId) {
                    // Initialize if not exists
                    if (!isset($stats[$questionId])) {
                        $stats[$questionId] = [
                            'question' => $questionText, // store question text
                            'correct'  => 0,
                            'wrong'    => 0,
                        ];
                    }

                    // Count correct/wrong
                    if ($question->isCorrect == 1) {
                        $stats[$questionId]['correct']++;
                    } else {
                        $stats[$questionId]['wrong']++;
                    }
                }
            }
        }

        return response()->json(array_values($stats));
    }

    public function sendQuizRequest(Request $request)
    {
        DB::beginTransaction();
        try {
            $validated = $request->validate([
                'classroom_id'    => 'required|integer|exists:classroom,id',
                'student_id'      => 'required|integer|exists:students,id',
                'student_name'    => 'required|string',
                'classwork_id'    => 'required|integer|exists:classwork,id',
                'classwork_title' => 'required|string',
            ]);

            $result = $this->openQuizRequest(
                $validated['classwork_id'],
                $validated['student_id'],
            );

            DB::commit();

            return response()->json([
                'success'       => true,
                'message'       => 'Quiz request sent to instructor',
                'request_id'    => 'req_' . $result['class_quiz']->id,
                'class_quiz_id' => $result['class_quiz']->id,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to send quiz request',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Shared core for "student opens / re-opens a quiz request".
     *
     * - Idempotent: ONE ClassQuiz row per (classwork_id, student_id).
     *   Repeated calls just bump status back to "pending" and update the
     *   timestamp — no duplicate rows, no duplicate panel chips.
     *
     * @return array{class_quiz: ClassQuiz, created: bool}
     */
    private function openQuizRequest(int $classwork_id, int $student_id): array
    {
        $classwork = Classwork::with('classroom')->find($classwork_id);

        $existed   = ClassQuiz::where('classwork_id', $classwork_id)
            ->where('student_id', $student_id)
            ->exists();

        // Idempotent upsert — one row per (classwork, student)
        $classQuiz = ClassQuiz::updateOrCreate(
            [
                'classwork_id' => $classwork_id,
                'student_id'   => $student_id,
            ],
            [
                'status'     => 'pending',
                'updated_at' => now(),
            ],
        );

        $classQuiz->load(['student.user', 'classwork', 'classwork.classroom']);

        return [
            'class_quiz' => $classQuiz,
            'created'    => !$existed,
        ];
    }

    /**
     * Cancel a pending quiz request when the learner backs out of the
     * "waiting for approval" screen.
     *
     * Marks the matching ClassQuiz row as 'cancelled' (only if still pending).
     */
    public function cancelQuizRequest(Request $request)
    {
        try {
            $classwork_id = $request->classwork_id;
            $student_id = $request->student_id;
            $classwork = Classwork::with('classroom')->where('slug', $classwork_id)->first();

            $quizRequest = ClassQuiz::with(['student', 'classwork', 'classwork.classroom'])
                ->where('classwork_id', $classwork->id)
                ->where('student_id', $student_id)
                ->where('status', 'pending')
                ->first();

            if ($quizRequest) {
                $quizRequest->update([
                    'status'     => 'cancelled',
                    'updated_at' => now(),
                ]);
            }


            return response()->json([
                'success'   => true,
                'message'   => 'Quiz request cancelled',
                'cancelled' => (bool) $quizRequest,
            ]);
        } catch (\Exception $e) {
            Log::error('cancelQuizRequest failed', [
                'error' => $e->getMessage(),
                'file'  => $e->getFile(),
                'line'  => $e->getLine(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to cancel quiz request',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /* ──────────────────────────────────────────────────────────────────────── */
    /* AI Endpoints — all API calls to AI provider happen here (secure backend) */
    /* ──────────────────────────────────────────────────────────────────────── */

    private function callAiProvider(array $messages, $json = true, $temperature = null)
    {
        $apiKey = env('AI_API_KEY');
        $model = env('AI_MODEL', 'llama-3.3-70b-versatile');
        $baseUrl = env('AI_BASE_URL', 'https://api.groq.com/openai/v1');

        if (!$apiKey) {
            throw new \Exception('AI is not configured. Add AI_API_KEY to .env');
        }

        try {
            $response = Http::withToken($apiKey)
                ->timeout(45)
                ->post("{$baseUrl}/chat/completions", [
                    'model' => $model,
                    'temperature' => $temperature ?? 0.6,
                    'response_format' => $json ? ['type' => 'json_object'] : null,
                    'messages' => $messages,
                ]);

            if (!$response->successful()) {
                throw new \Exception("AI provider error: " . $response->body());
            }

            return $response->json()['choices'][0]['message']['content'] ?? '';
        } catch (\Exception $e) {
            Log::error('AI Provider Error', ['error' => $e->getMessage()]);
            throw $e;
        }
    }

    private function parseJsonish(string $raw)
    {
        $raw = trim($raw);
        $raw = preg_replace('/^```(?:json)?/i', '', $raw);
        $raw = preg_replace('/```$/i', '', $raw);
        $raw = trim($raw);

        preg_match_all('/[{\[]/', $raw, $start_matches, PREG_OFFSET_CAPTURE);
        preg_match_all('/[}\]]/', $raw, $end_matches, PREG_OFFSET_CAPTURE);

        if (!empty($start_matches[0]) && !empty($end_matches[0])) {
            $start = $start_matches[0][0][1];
            $end = $end_matches[0][count($end_matches[0]) - 1][1];
            $raw = substr($raw, $start, $end - $start + 1);
        }

        try {
            return json_decode($raw, true);
        } catch (\Exception $e) {
            $raw = preg_replace('/,(\s*[}\]])/g', '$1', $raw);
            return json_decode($raw, true);
        }
    }

    public function getQuizResult(int $classQuizId)
    {
        $classQuiz = ClassQuiz::find($classQuizId);

        if (!$classQuiz) {
            return response()->json(['success' => false, 'message' => 'Result not found'], 404);
        }

        $score = ClassworkScores::where('student_id', $classQuiz->student_id)
            ->where('classwork_id', $classQuiz->classwork_id)
            ->first();

        return response()->json([
            'success' => true,
            'data' => [
                'learning_guide' => $score?->learning_guide,
            ],
        ]);
    }

}
