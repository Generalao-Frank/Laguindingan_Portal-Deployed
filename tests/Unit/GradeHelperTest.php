<?php

namespace Tests\Unit;

use App\Helpers\GradeHelper;
use PHPUnit\Framework\TestCase;

class GradeHelperTest extends TestCase
{
    /**
     * Spot-checks against the published DepEd transmutation table
     * (DepEd Order No. 8, s. 2015) — both the upper and lower segments,
     * plus the boundary where the two meet.
     *
     * @dataProvider transmutationTable
     */
    public function test_transmutes_initial_grade_to_deped_scale(float $initial, int $expected): void
    {
        $this->assertSame($expected, GradeHelper::transmute($initial));
    }

    public static function transmutationTable(): array
    {
        return [
            'perfect score'      => [100.00, 100],
            'top of 99 band'     => [99.99, 99],
            'bottom of 99 band'  => [98.40, 99],
            'mid table'          => [92.00, 95],
            'mid table 2'        => [84.00, 90],
            'lowest passing'     => [60.00, 75],
            'just below passing' => [59.99, 74],
            'lower segment'      => [40.00, 70],
            'floor'              => [0.00, 60],
        ];
    }

    public function test_transmuted_grade_never_leaves_the_60_to_100_range(): void
    {
        $this->assertSame(100, GradeHelper::transmute(150.0));
        $this->assertSame(60, GradeHelper::transmute(-20.0));
    }

    public function test_ungraded_quarter_has_no_grade(): void
    {
        $this->assertNull(GradeHelper::transmute(null));
        $this->assertSame('No Grade Yet', GradeHelper::descriptor(null));
    }

    public function test_computes_a_quarterly_grade_from_the_three_components(): void
    {
        // WW 45/50 @40% = 36.0 | PT 38/40 @40% = 38.0 | QA 18/20 @20% = 18.0
        $result = GradeHelper::quarterlyGrade(
            [
                'ww' => ['earned' => 45, 'total' => 50, 'recorded' => 1],
                'pt' => ['earned' => 38, 'total' => 40, 'recorded' => 1],
                'qa' => ['earned' => 18, 'total' => 20, 'recorded' => 1],
            ],
            ['ww' => 40, 'pt' => 40, 'qa' => 20],
        );

        $this->assertSame(90.0, $result['components']['ww']['percentageScore']);
        $this->assertSame(36.0, $result['components']['ww']['weightedScore']);
        $this->assertSame(92.0, $result['initialGrade']);
        $this->assertSame(95, $result['quarterlyGrade']);
        $this->assertSame('Outstanding', $result['descriptor']);
    }

    public function test_honours_per_subject_weights(): void
    {
        // The same raw scores under the MAPEH split (20/60/20) land elsewhere:
        // WW 18.0 + PT 57.0 + QA 18.0 = 93.0 → 95.
        $result = GradeHelper::quarterlyGrade(
            [
                'ww' => ['earned' => 45, 'total' => 50, 'recorded' => 1],
                'pt' => ['earned' => 38, 'total' => 40, 'recorded' => 1],
                'qa' => ['earned' => 18, 'total' => 20, 'recorded' => 1],
            ],
            ['ww' => 20, 'pt' => 60, 'qa' => 20],
        );

        $this->assertSame(93.0, $result['initialGrade']);
        $this->assertSame(95, $result['quarterlyGrade']);
    }

    public function test_a_quarter_with_no_published_work_is_ungraded(): void
    {
        $result = GradeHelper::quarterlyGrade(
            [
                'ww' => ['earned' => 0, 'total' => 0, 'recorded' => 0],
                'pt' => ['earned' => 0, 'total' => 0, 'recorded' => 0],
                'qa' => ['earned' => 0, 'total' => 0, 'recorded' => 0],
            ],
            ['ww' => 40, 'pt' => 40, 'qa' => 20],
        );

        $this->assertNull($result['initialGrade']);
        $this->assertNull($result['quarterlyGrade']);
    }

    public function test_a_learner_with_no_score_yet_is_ungraded_not_sixty(): void
    {
        // The teacher published a 50-point Written Work but has not encoded
        // this learner's mark. Reporting 60 here would flag the whole class as
        // failing the moment any classwork goes live.
        $result = GradeHelper::quarterlyGrade(
            [
                'ww' => ['earned' => 0, 'total' => 50, 'recorded' => 0],
                'pt' => ['earned' => 0, 'total' => 0,  'recorded' => 0],
                'qa' => ['earned' => 0, 'total' => 0,  'recorded' => 0],
            ],
            ['ww' => 40, 'pt' => 40, 'qa' => 20],
        );

        $this->assertNull($result['quarterlyGrade']);
        $this->assertSame('No Grade Yet', $result['descriptor']);
    }

    public function test_a_learner_scored_zero_is_graded_sixty(): void
    {
        // Once a mark exists, a genuine zero must still produce a grade.
        $result = GradeHelper::quarterlyGrade(
            [
                'ww' => ['earned' => 0, 'total' => 50, 'recorded' => 1],
                'pt' => ['earned' => 0, 'total' => 0,  'recorded' => 0],
                'qa' => ['earned' => 0, 'total' => 0,  'recorded' => 0],
            ],
            ['ww' => 40, 'pt' => 40, 'qa' => 20],
        );

        $this->assertSame(0.0, $result['initialGrade']);
        $this->assertSame(60, $result['quarterlyGrade']);
        $this->assertSame('Did Not Meet Expectations', $result['descriptor']);
    }

    public function test_missing_marks_count_as_zero_once_any_score_exists(): void
    {
        // WW encoded 40/50 (PS 80 → WS 32); PT published but not yet encoded,
        // so it scores 0 rather than being skipped.
        $result = GradeHelper::quarterlyGrade(
            [
                'ww' => ['earned' => 40, 'total' => 50, 'recorded' => 1],
                'pt' => ['earned' => 0,  'total' => 40, 'recorded' => 0],
                'qa' => ['earned' => 0,  'total' => 0,  'recorded' => 0],
            ],
            ['ww' => 40, 'pt' => 40, 'qa' => 20],
        );

        $this->assertSame(32.0, $result['initialGrade']);
        $this->assertSame(68, $result['quarterlyGrade']);
    }

    /** @dataProvider descriptorBands */
    public function test_maps_grades_to_deped_descriptors(int $grade, string $expected): void
    {
        $this->assertSame($expected, GradeHelper::descriptor($grade));
    }

    public static function descriptorBands(): array
    {
        return [
            [98, 'Outstanding'],
            [90, 'Outstanding'],
            [89, 'Very Satisfactory'],
            [85, 'Very Satisfactory'],
            [84, 'Satisfactory'],
            [80, 'Satisfactory'],
            [79, 'Fairly Satisfactory'],
            [75, 'Fairly Satisfactory'],
            [74, 'Did Not Meet Expectations'],
            [60, 'Did Not Meet Expectations'],
        ];
    }

    public function test_final_grade_averages_the_quarters_on_record(): void
    {
        $this->assertSame(89, GradeHelper::finalGrade([88, 90, 90]));
        $this->assertSame(87, GradeHelper::finalGrade([85, 89]));   // ungraded 3rd skipped
        $this->assertSame(87, GradeHelper::finalGrade([85, 89, null]));
        $this->assertNull(GradeHelper::finalGrade([null, null, null]));
    }

    public function test_remarks_follow_the_75_passing_mark(): void
    {
        $this->assertSame('Passed', GradeHelper::remarks(75));
        $this->assertSame('Failed', GradeHelper::remarks(74));
        $this->assertSame('', GradeHelper::remarks(null));
    }
}
