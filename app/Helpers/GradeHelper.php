<?php

namespace App\Helpers;

/**
 * DepEd grading for Grades Kinder–6 (DepEd Order No. 8, s. 2015).
 *
 * A quarterly grade is built from three weighted components:
 *
 *   Written Works · Performance Tasks · Quarterly Assessment
 *
 * For each component:
 *   PS (Percentage Score) = total raw score / highest possible score × 100
 *   WS (Weighted Score)   = PS × component weight
 *
 * Initial Grade   = WS(WW) + WS(PT) + WS(QA)
 * Quarterly Grade = transmute(Initial Grade)  →  60–100
 *
 * The weights are not fixed across learning areas — see Subjects::weights().
 */
class GradeHelper
{
    /** A learner passes at 75. */
    public const PASSING_GRADE = 75;

    /**
     * Convert an Initial Grade into the DepEd transmuted grade (60–100).
     *
     * The published transmutation table is two straight lines, so it is
     * expressed as arithmetic rather than a 40-row lookup:
     *
     *   IG ≥ 60 : each 1.6 points of Initial Grade is worth one grade point
     *             above 75  →  IG 60.00–61.59 = 75 … IG 100 = 100
     *   IG < 60 : each 4 points is worth one grade point above 60
     *             →  IG 56.00–59.99 = 74 … IG 0–3.99 = 60
     */
    public static function transmute(?float $initialGrade): ?int
    {
        if ($initialGrade === null) {
            return null;
        }

        $ig = max(0.0, min(100.0, $initialGrade));

        if ($ig >= 60) {
            return min(100, 75 + (int) floor(($ig - 60) / 1.6));
        }

        return 60 + (int) floor($ig / 4);
    }

    /**
     * The DepEd descriptor for a transmuted grade.
     */
    public static function descriptor(?int $grade): string
    {
        if ($grade === null) {
            return 'No Grade Yet';
        }

        return match (true) {
            $grade >= 90 => 'Outstanding',
            $grade >= 85 => 'Very Satisfactory',
            $grade >= 80 => 'Satisfactory',
            $grade >= 75 => 'Fairly Satisfactory',
            default      => 'Did Not Meet Expectations',
        };
    }

    /**
     * Percentage Score for one component: raw total over highest possible.
     */
    public static function percentageScore(float $earned, float $highestPossible): float
    {
        if ($highestPossible <= 0) {
            return 0.0;
        }

        return round(($earned / $highestPossible) * 100, 2);
    }

    /**
     * Compute one quarterly grade from the three class-record components.
     *
     * A learner with no score recorded anywhere in the quarter is reported as
     * ungraded rather than as a zero: publishing the first Written Work would
     * otherwise drop the whole class to 60 until the teacher finishes encoding.
     * Once at least one score exists, the blanks do count as zero — so the
     * number is the true DepEd figure by the time the quarter closes.
     *
     * @param  array{ww:array{earned:float,total:float,recorded?:int}, pt:array{...}, qa:array{...}}  $components
     * @param  array{ww:int, pt:int, qa:int}  $weights  Whole percents; should total 100.
     * @return array{
     *     components: array<string, array{earned:float,total:float,percentageScore:float,weight:int,weightedScore:float}>,
     *     initialGrade: float|null,
     *     quarterlyGrade: int|null,
     *     descriptor: string
     * }
     */
    public static function quarterlyGrade(array $components, array $weights): array
    {
        $breakdown = [];
        $initialGrade = 0.0;

        // Is there any graded classwork at all, and has this learner been
        // scored on any of it? Both must hold for the quarter to have a grade.
        $hasPublishedWork = false;
        $hasRecordedScore = false;

        foreach (['ww', 'pt', 'qa'] as $key) {
            $earned = (float) ($components[$key]['earned'] ?? 0);
            $total  = (float) ($components[$key]['total'] ?? 0);
            $weight = (int) ($weights[$key] ?? 0);

            if ($total > 0) {
                $hasPublishedWork = true;
            }

            if ((int) ($components[$key]['recorded'] ?? 0) > 0) {
                $hasRecordedScore = true;
            }

            $percentageScore = self::percentageScore($earned, $total);
            $weightedScore   = round($percentageScore * ($weight / 100), 2);

            $breakdown[$key] = [
                'earned'          => round($earned, 2),
                'total'           => round($total, 2),
                'percentageScore' => $percentageScore,
                'weight'          => $weight,
                'weightedScore'   => $weightedScore,
            ];

            $initialGrade += $weightedScore;
        }

        $isGraded       = $hasPublishedWork && $hasRecordedScore;
        $initialGrade   = $isGraded ? round($initialGrade, 2) : null;
        $quarterlyGrade = self::transmute($initialGrade);

        return [
            'components'     => $breakdown,
            'initialGrade'   => $initialGrade,
            'quarterlyGrade' => $quarterlyGrade,
            'descriptor'     => self::descriptor($quarterlyGrade),
        ];
    }

    /**
     * Final grade for the school year — the mean of the quarters on record.
     *
     * Quarters that have not been graded yet are skipped rather than counted
     * as zero, so a class record part-way through the year still shows a
     * meaningful running average.
     */
    public static function finalGrade(array $quarterlyGrades): ?int
    {
        $graded = array_values(array_filter(
            $quarterlyGrades,
            fn($g) => $g !== null && $g !== '',
        ));

        if (empty($graded)) {
            return null;
        }

        return (int) round(array_sum($graded) / count($graded));
    }

    /**
     * "Passed" / "Failed" for a final grade, or an empty string if ungraded.
     */
    public static function remarks(?int $finalGrade): string
    {
        if ($finalGrade === null) {
            return '';
        }

        return $finalGrade >= self::PASSING_GRADE ? 'Passed' : 'Failed';
    }
}
