<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * A small question bank (5 questions each for English and Mathematics) and one
 * published quiz per subject, built from those questions in three sections.
 *
 * Conventions used: multiple-choice options are stored as {"A": …, "B": …} with
 * the correct answer as the letter; true/false answers are "True" / "False";
 * short-answer questions carry a rubric and a sample answer.
 */
class QuizSeeder extends Seeder
{
    use SeedsRows;

    public function run(): void
    {
        $teacherUserId = DB::table('faculty')->orderBy('id')->value('user_id')
            ?? DB::table('users')->orderBy('id')->value('id');
        $sy = DB::table('school_year')->orderByDesc('default')->orderBy('id')->first();

        $sections = [
            'multiple-choice' => ['sec-1', 'Part I - Multiple Choice', 'Choose the letter of the correct answer.', 1],
            'true-false'      => ['sec-2', 'Part II - True or False', 'Write True if the statement is correct, False if not.', 2],
            'short-answer'    => ['sec-3', 'Part III - Short Answer', 'Answer in a complete sentence or number.', 3],
        ];

        foreach ($sections as $type => [, $name, $instruction]) {
            $this->upsert('configuration_settings', ['section_name' => $name], [
                'section_instruction' => $instruction,
                'question_type'       => $type,
            ]);
        }
        $configId = DB::table('configuration_settings')->orderBy('id')->value('id');

        foreach ($this->bank() as $code => $questions) {
            $subject = DB::table('subjects')->where('subject_code', $code)->first();
            if (! $subject) {
                continue;
            }

            // Questions
            $rows = [];
            foreach ($questions as $q) {
                $id = $this->upsert('questions', [
                    'subject_id' => $subject->id,
                    'question'   => $q['question'],
                ], [
                    'user_id'        => $teacherUserId,
                    'sy_id'          => $sy->id,
                    'quarter'        => 'first',
                    'type'           => $q['type'],
                    'options'        => isset($q['options'])
                        ? json_encode(array_combine(['A', 'B', 'C', 'D'], $q['options']))
                        : null,
                    'correct_answer' => $q['answer'],
                    'question_image' => null,
                    'difficulty'     => $q['difficulty'] ?? 'easy',
                    'points'         => $q['points'] ?? 1,
                    'explanation'    => $q['explanation'] ?? null,
                    'rubric'         => isset($q['rubric']) ? json_encode($q['rubric']) : null,
                ]);
                $rows[] = [$id, $q];
            }

            // Quiz
            $total = array_sum(array_map(fn ($r) => $r[1]['points'] ?? 1, $rows));

            $quizId = $this->upsert('quizzes', [
                'subject_id' => $subject->id,
                'title'      => "{$subject->subject_name} Quiz 1",
            ], [
                'created_by'   => $teacherUserId,
                'description'  => "First-quarter quiz for {$subject->subject_name}.",
                'category'     => 'Quiz',
                'difficulty'   => 'easy',
                'time_limit'   => 15,
                'is_published' => 1,
                'published_at' => now(),
                'total_points' => $total,
                'config_id'    => $configId,
            ]);

            // Quiz ↔ question links, grouped into sections
            foreach ($rows as $n => [$questionId, $q]) {
                [$sectionId, $sectionTitle, $sectionInstructions, $sectionOrder] = $sections[$q['type']];

                $this->upsert('quiz_question', [
                    'quiz_id'     => $quizId,
                    'question_id' => $questionId,
                ], [
                    'section_id'           => $sectionId,
                    'section_title'        => $sectionTitle,
                    'section_instructions' => $sectionInstructions,
                    'section_order'        => $sectionOrder,
                    'order'                => $n + 1,
                    'points'               => $q['points'] ?? 1,
                ]);
            }
        }
    }

    private function bank(): array
    {
        return [
            'ENG' => [
                [
                    'type' => 'multiple-choice', 'question' => 'Which word is a noun?',
                    'options' => ['run', 'happy', 'dog', 'quickly'], 'answer' => 'C',
                    'explanation' => 'A noun names a person, animal, place or thing.',
                ],
                [
                    'type' => 'multiple-choice', 'question' => 'Which sentence is written correctly?',
                    'options' => ['she like apples.', 'She likes apples.', 'she likes Apples', 'She like apples'], 'answer' => 'B',
                ],
                [
                    'type' => 'multiple-choice', 'question' => 'Which word means the opposite of "hot"?',
                    'options' => ['warm', 'cold', 'sunny', 'dry'], 'answer' => 'B',
                ],
                [
                    'type' => 'true-false', 'question' => 'A sentence begins with a capital letter.',
                    'answer' => 'True',
                ],
                [
                    'type' => 'short-answer', 'question' => 'Write one sentence about your school.',
                    'answer' => 'My school is big and clean.', 'points' => 2, 'difficulty' => 'medium',
                    'rubric' => [
                        ['criteria' => 'Complete sentence', 'points' => 1],
                        ['criteria' => 'Capital letter and punctuation', 'points' => 1],
                    ],
                ],
            ],
            'MATH' => [
                [
                    'type' => 'multiple-choice', 'question' => 'What is 5 + 7?',
                    'options' => ['10', '11', '12', '13'], 'answer' => 'C',
                ],
                [
                    'type' => 'multiple-choice', 'question' => 'What is 6 x 4?',
                    'options' => ['18', '24', '28', '30'], 'answer' => 'B',
                ],
                [
                    'type' => 'multiple-choice', 'question' => 'Which number is even?',
                    'options' => ['7', '9', '12', '15'], 'answer' => 'C',
                ],
                [
                    'type' => 'true-false', 'question' => '10 is greater than 9.',
                    'answer' => 'True',
                ],
                [
                    'type' => 'short-answer', 'question' => 'What is half of 20?',
                    'answer' => '10', 'points' => 2, 'difficulty' => 'medium',
                    'rubric' => [['criteria' => 'Correct answer', 'points' => 2]],
                ],
            ],
        ];
    }
}
