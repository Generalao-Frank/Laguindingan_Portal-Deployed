/**
 * DepEd grading helpers — the client-side mirror of app/Helpers/GradeHelper.php.
 *
 * These exist so the class record can show a live Initial Grade / Quarterly
 * Grade while a teacher is still typing scores, before anything is saved. The
 * server remains the source of truth; keep the two in step.
 */

/** A learner passes at 75. */
export const PASSING_GRADE = 75;

/**
 * Convert an Initial Grade into the DepEd transmuted grade (60–100).
 *
 * The published transmutation table (DepEd Order No. 8, s. 2015) is two
 * straight lines: above an Initial Grade of 60 each 1.6 points is worth one
 * grade point over 75; below it each 4 points is worth one over 60.
 */
export const transmute = (initialGrade) => {
    if (initialGrade === null || initialGrade === undefined || isNaN(initialGrade)) {
        return null;
    }

    const ig = Math.max(0, Math.min(100, Number(initialGrade)));

    return ig >= 60
        ? Math.min(100, 75 + Math.floor((ig - 60) / 1.6))
        : 60 + Math.floor(ig / 4);
};

/** The DepEd descriptor for a transmuted grade. */
export const descriptor = (grade) => {
    if (grade === null || grade === undefined || isNaN(grade)) return "No Grade Yet";
    if (grade >= 90) return "Outstanding";
    if (grade >= 85) return "Very Satisfactory";
    if (grade >= 80) return "Satisfactory";
    if (grade >= 75) return "Fairly Satisfactory";
    return "Did Not Meet Expectations";
};

/**
 * A colour token per descriptor band, for grade cells and chips.
 * Kept as plain hex so it works in tables, tags and exported HTML alike.
 */
export const gradeColor = (grade) => {
    if (grade === null || grade === undefined || isNaN(grade)) return "#94a3b8"; // slate
    if (grade >= 90) return "#16a34a"; // green
    if (grade >= 85) return "#2563eb"; // blue
    if (grade >= 80) return "#ca8a04"; // amber
    if (grade >= 75) return "#ea580c"; // orange
    return "#dc2626"; // red
};

/** Percentage Score: raw total over highest possible, to 2 decimals. */
export const percentageScore = (earned, highestPossible) => {
    if (!highestPossible || highestPossible <= 0) return 0;
    return Math.round((earned / highestPossible) * 10000) / 100;
};

/**
 * Compute one quarterly grade from the three class-record components.
 *
 * A learner with no score recorded anywhere in the quarter comes back
 * ungraded rather than as a zero — publishing the first Written Work would
 * otherwise drop the whole class to 60 until encoding finishes. Once at least
 * one score exists the blanks do count as zero, so the number is the true
 * DepEd figure by the time the quarter closes.
 *
 * @param {{ww:{earned:number,total:number,recorded?:number}, pt:{...}, qa:{...}}} components
 * @param {{ww:number, pt:number, qa:number}} weights whole percents, total 100
 */
export const quarterlyGrade = (components, weights) => {
    const breakdown = {};
    let initialGrade = 0;
    let hasPublishedWork = false;
    let hasRecordedScore = false;

    ["ww", "pt", "qa"].forEach((key) => {
        const earned = Number(components?.[key]?.earned ?? 0);
        const total = Number(components?.[key]?.total ?? 0);
        const weight = Number(weights?.[key] ?? 0);

        if (total > 0) hasPublishedWork = true;
        if (Number(components?.[key]?.recorded ?? 0) > 0) hasRecordedScore = true;

        const ps = percentageScore(earned, total);
        const ws = Math.round(ps * (weight / 100) * 100) / 100;

        breakdown[key] = { earned, total, percentageScore: ps, weight, weightedScore: ws };
        initialGrade += ws;
    });

    const isGraded = hasPublishedWork && hasRecordedScore;
    const ig = isGraded ? Math.round(initialGrade * 100) / 100 : null;
    const qg = transmute(ig);

    return { components: breakdown, initialGrade: ig, quarterlyGrade: qg, descriptor: descriptor(qg) };
};

/** Final grade for the year: the mean of the quarters actually on record. */
export const finalGrade = (quarterlyGrades = []) => {
    const graded = quarterlyGrades.filter(
        (g) => g !== null && g !== undefined && g !== "" && !isNaN(g),
    );

    if (!graded.length) return null;

    return Math.round(graded.reduce((sum, g) => sum + Number(g), 0) / graded.length);
};

/** "Passed" / "Failed", or an empty string when there is no grade yet. */
export const remarks = (grade) => {
    if (grade === null || grade === undefined || isNaN(grade)) return "";
    return grade >= PASSING_GRADE ? "Passed" : "Failed";
};
