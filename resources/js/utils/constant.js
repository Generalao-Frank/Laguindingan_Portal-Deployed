export const PER_PAGE = 10;
export const ERROR_MESSAGE = "Error found please contact administrator!";

// ─── Environment switch ─────────────────────────────────
// 'auto' → uses whatever domain served the page (recommended).
// 'local' / 'live' → forces BASE_URL regardless of where the page is served.
const ENV = 'local'; // 'auto' | 'local' | 'live'

const ENV_URLS = {
    local: 'http://127.0.0.1:8000/',
    live:  'http://165.232.162.11:8000/',
};

export const BASE_URL =
    ENV === 'auto' ? window.location.origin + '/' : ENV_URLS[ENV];
// ────────────────────────────────────────────────────────
export const DIR_LOCATION = {
    profile: `${BASE_URL}uploads/profile/`,
};
export const CONCAT_IDS = { student: "0934765" };

/**
 * The three DepEd class-record components. `weightKey` is how the API keys the
 * weights, and `shortValue` is what fits in a class-record column header.
 */
export const CLASS_WORK_TYPES = [
    {
        key: "written-work",
        value: "Written Work",
        shortValue: "WW",
        weightKey: "ww",
        iconType: "edit",
        colorClass: "type-ww",
    },
    {
        key: "performance-task",
        value: "Performance Task",
        shortValue: "PT",
        weightKey: "pt",
        iconType: "star",
        colorClass: "type-pt",
    },
    {
        key: "quarterly-assessment",
        value: "Quarterly Test",
        shortValue: "QA",
        weightKey: "qa",
        iconType: "trophy",
        colorClass: "type-qa",
    },
];

/** The three grading periods. Keys match the `quarter` column. */
export const QUARTERS = [
    { key: "first", value: "1st Quarter", short: "Q1" },
    { key: "second", value: "2nd Quarter", short: "Q2" },
    { key: "third", value: "3rd Quarter", short: "Q3" },
];

export const DEFAULT_WEIGHTS = { ww: 40, pt: 40, qa: 20 };


export const ATTENDANCE_IMAGE = BASE_URL + "uploads/attendance/";
export const HERO_IMAGE = BASE_URL + "uploads/classroom/hero_image/";
export const DEFAULT_BANNER = BASE_URL + "images/default-banner.jpg";
export const CLASSWORK_COVER_IMAGE = BASE_URL + "uploads/classwork/cover_image/";
export const STUDENT_SUBMISSION = BASE_URL + "uploads/submission/";
export const PROFILE = BASE_URL + "uploads/profile/";
export const CLASSWORK_ATTACHMENT = BASE_URL + "uploads/classwork/";


export const API_BASE = BASE_URL + "api/";
export const VERSION = 'V1.0.6';