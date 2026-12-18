
/**
 * Generate grade distribution from students data
 * @param {Array} students - List of students
 * @param {number} totalPoints - Total points for the classwork
 * @returns {Object} Grade distribution object
 */
export const generateGradeDistribution = (students, totalPoints) => {
    const distribution = {
        "A (90-100%)": 0,
        "B (80-89%)": 0,
        "C (70-79%)": 0,
        "D (60-69%)": 0,
        "F (0-59%)": 0,
        "Not Graded": 0,
    };

    students.forEach((student) => {
        if (!student.rawScore || student.status !== "graded") {
            distribution["Not Graded"]++;
            return;
        }

        const scoreValue = parseFloat(student.rawScore);
        if (isNaN(scoreValue)) {
            distribution["Not Graded"]++;
            return;
        }

        const percentage = (scoreValue / totalPoints) * 100;

        if (percentage >= 90) distribution["A (90-100%)"]++;
        else if (percentage >= 80) distribution["B (80-89%)"]++;
        else if (percentage >= 70) distribution["C (70-79%)"]++;
        else if (percentage >= 60) distribution["D (60-69%)"]++;
        else distribution["F (0-59%)"]++;
    });

    return distribution;
};

/**
 * Generate submission timeline from students data
 * @param {Array} students - List of students
 * @returns {Array} Timeline data array
 */
export const generateSubmissionTimeline = (students) => {
    const submittedStudents = students.filter(
        (student) => student.created_at && student.created_at !== "Invalid date"
    );

    if (submittedStudents.length === 0) return [];

    const dateCounts = {};
    
    submittedStudents.forEach((student) => {
        const submissionDate = new Date(student.created_at);
        if (isNaN(submissionDate.getTime())) return;

        const dateKey = submissionDate.toISOString().split("T")[0];
        dateCounts[dateKey] = (dateCounts[dateKey] || 0) + 1;
    });

    const timeline = Object.entries(dateCounts)
        .map(([date, count]) => ({
            date: new Date(date),
            submissions: count,
            dayName: new Date(date).toLocaleDateString("en-US", { weekday: "long" }),
        }))
        .sort((a, b) => a.date - b.date);

    return timeline.length > 7 ? timeline.slice(-7) : timeline;
};

/**
 * Calculate class statistics
 * @param {Array} students - List of students
 * @param {number} totalPoints - Total points for the classwork
 * @returns {Object} Statistics object
 */
export const calculateClassStatistics = (students, totalPoints) => {
    const validScores = students
        .filter(s => s.status === "graded" && !isNaN(parseFloat(s.rawScore)))
        .map(s => parseFloat(s.rawScore))
        .filter(score => !isNaN(score));

    if (validScores.length === 0) {
        return {
            average: 0,
            highest: 0,
            lowest: 0,
            totalGraded: 0,
            percentage: 0,
            hasData: false,
        };
    }

    const average = validScores.reduce((a, b) => a + b, 0) / validScores.length;
    const percentage = (average / totalPoints) * 100;

    return {
        average: Math.round(average * 10) / 10,
        highest: Math.round(Math.max(...validScores) * 10) / 10,
        lowest: Math.round(Math.min(...validScores) * 10) / 10,
        totalGraded: validScores.length,
        percentage: Math.round(percentage),
        hasData: true,
    };
};

/**
 * Validate score input
 * @param {string} value - Input value
 * @param {number} maxScore - Maximum allowed score
 * @returns {Object} Validation result
 */
export const validateScore = (value, maxScore) => {
    if (value === "") {
        return { value: "", isValid: true };
    }

    const match = value.match(/^(\d{1,3})(?:\/(\d{1,3}))?$/);
    if (!match) {
        return { 
            value, 
            isValid: false, 
            error: "Invalid format. Use 'score' or 'score/max'" 
        };
    }

    const score = parseInt(match[1], 10);
    const max = match[2] ? parseInt(match[2], 10) : maxScore;

    if (isNaN(score) || isNaN(max) || score < 0 || score > maxScore || max <= 0 || max > maxScore) {
        return { 
            value, 
            isValid: false, 
            error: `Score and max must be between 0 and ${maxScore}` 
        };
    }

    return { value, isValid: true };
};

/**
 * Format score for display
 * @param {string|number} score - Raw score
 * @param {number} maxScore - Maximum score
 * @returns {string} Formatted score
 */
export const formatScore = (score, maxScore) => {
    if (!score || score === "-") return "-";
    const numScore = parseFloat(score);
    return isNaN(numScore) ? "-" : `${numScore}/${maxScore}`;
};