<?php

namespace App\Support;

/**
 * Single source of truth for the printable answer-sheet geometry.
 *
 * The PDF and the photo checker must agree on where every bubble sits, so
 * both read their coordinates from here. Everything is expressed in mm on an
 * A4 portrait page; the checker converts to photo pixels through the four
 * corner markers, so a snapshot never needs to be perfectly straight.
 */
class AnswerSheetLayout
{
    public const PAGE_W = 210.0;
    public const PAGE_H = 297.0;

    /** Solid black squares the checker anchors on, one per corner. */
    public const MARKER_SIZE = 8.0;

    /** Marker centers [x, y] in mm. */
    public const MARKER_TL = [14.0, 14.0];
    public const MARKER_TR = [196.0, 14.0];
    public const MARKER_BL = [14.0, 283.0];
    public const MARKER_BR = [196.0, 283.0];

    public const BUBBLE_D = 5.0;   // bubble diameter
    public const ROW_H    = 7.0;   // vertical rhythm of the grid
    public const GRID_TOP = 58.0;  // first row center sits at GRID_TOP + ROW_H/2

    /** Two columns of at most 31 rows → 62 bubble questions per sheet. */
    public const ROWS_PER_COL = 31;
    public const COLS = 2;

    /** Left edge of the question-number label per column. */
    public const NUMBER_X = [18.0, 109.0];

    /** Bubble center x per column, option slots left→right. */
    public const BUBBLE_X = [
        [36.0, 47.0, 58.0, 69.0],
        [127.0, 138.0, 149.0, 160.0],
    ];

    public static function capacity(): int
    {
        return self::ROWS_PER_COL * self::COLS;
    }

    /**
     * Option slots for a question type: value stored in correct_answer
     * against the label printed inside the bubble.
     */
    public static function slots(string $type): array
    {
        if ($type === 'true-false') {
            return [
                ['value' => 'true',  'label' => 'T'],
                ['value' => 'false', 'label' => 'F'],
            ];
        }

        return [
            ['value' => 'a', 'label' => 'A'],
            ['value' => 'b', 'label' => 'B'],
            ['value' => 'c', 'label' => 'C'],
            ['value' => 'd', 'label' => 'D'],
        ];
    }

    public static function isBubbleType(string $type): bool
    {
        return in_array($type, ['multiple-choice', 'true-false'], true);
    }

    /**
     * Lay the bubble questions onto the grid.
     *
     * @param array $questions each ['question_id','type','points','correct','text']
     * @return array rows: question fields + 'number', and 'bubbles' as
     *               ['value','label','x','y'] with x/y the bubble center in mm.
     */
    public static function grid(array $questions): array
    {
        $rows = [];

        foreach (array_values($questions) as $i => $q) {
            $col = intdiv($i, self::ROWS_PER_COL);
            $row = $i % self::ROWS_PER_COL;

            $y = self::GRID_TOP + $row * self::ROW_H + self::ROW_H / 2;

            $bubbles = [];
            foreach (self::slots($q['type']) as $slot => $option) {
                $bubbles[] = [
                    'value' => $option['value'],
                    'label' => $option['label'],
                    'x'     => self::BUBBLE_X[$col][$slot],
                    'y'     => $y,
                ];
            }

            $rows[] = $q + [
                'number'   => $i + 1,
                'col'      => $col,
                'number_x' => self::NUMBER_X[$col],
                'y'        => $y,
                'bubbles'  => $bubbles,
            ];
        }

        return $rows;
    }

    /**
     * A point in mm → normalized (u, v) inside the marker quad, where
     * (0,0) is the TL marker center and (1,1) the BR marker center.
     */
    public static function normalized(float $x, float $y): array
    {
        return [
            ($x - self::MARKER_TL[0]) / (self::MARKER_TR[0] - self::MARKER_TL[0]),
            ($y - self::MARKER_TL[1]) / (self::MARKER_BL[1] - self::MARKER_TL[1]),
        ];
    }

    /** Bubble radius as a fraction of the marker-quad width. */
    public static function bubbleRadiusFraction(): float
    {
        return (self::BUBBLE_D / 2) / (self::MARKER_TR[0] - self::MARKER_TL[0]);
    }
}
