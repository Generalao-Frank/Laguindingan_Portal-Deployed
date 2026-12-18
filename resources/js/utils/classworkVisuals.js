const SMART_DEFAULT_COVER = "__smart_default__";

const createUnsplashImage = ({ id, title, photographer, page }) => ({
    key: `unsplash-${id}`,
    label: title,
    hint: `Photo by ${photographer}`,
    provider: "Unsplash",
    attributionUrl: page,
    value: `${page}/download?force=true&w=1600`,
    preview: `${page}/download?force=true&w=1200`,
});

const CURATED_COVER_LIBRARY = [
    {
        ...createUnsplashImage({
            id: "HNjWq8WPyoY",
            title: "Study Desk",
            photographer: "Yen Vu",
            page: "https://unsplash.com/photos/HNjWq8WPyoY",
        }),
        types: ["written-work", "default"],
    },
    {
        ...createUnsplashImage({
            id: "xY83U6AHXP4",
            title: "Calculation Notes",
            photographer: "Minh Duc",
            page: "https://unsplash.com/photos/xY83U6AHXP4",
        }),
        types: ["written-work", "quarterly-assessment"],
    },
    {
        ...createUnsplashImage({
            id: "J3BtDWQcnZ8",
            title: "Focused Classroom",
            photographer: "Storyzangu Hub",
            page: "https://unsplash.com/photos/J3BtDWQcnZ8",
        }),
        types: ["performance-task", "written-work", "default"],
    },
    {
        ...createUnsplashImage({
            id: "TmdrCRVDOnQ",
            title: "Exam Session",
            photographer: "Fajar Herlambang STUDIO",
            page: "https://unsplash.com/photos/TmdrCRVDOnQ",
        }),
        types: ["quarterly-assessment"],
    },
    {
        ...createUnsplashImage({
            id: "9kaaSDE5JQ0",
            title: "Board Practice",
            photographer: "Yanhao Fang",
            page: "https://unsplash.com/photos/9kaaSDE5JQ0",
        }),
        types: ["written-work", "default"],
    },
    {
        ...createUnsplashImage({
            id: "BRyudC3Ygwk",
            title: "Planning Workspace",
            photographer: "Jess Bailey",
            page: "https://unsplash.com/photos/BRyudC3Ygwk",
        }),
        types: ["performance-task", "default"],
    },
];

const CLASSWORK_COVER_THEMES = {
    "written-work": {
        eyebrow: "Written Works",
        title: "Written Work",
        subtitle: "Quizzes, seatwork and long tests that check understanding.",
        icon: "W",
        colors: {
            start: "#1d4ed8",
            end: "#0ea5e9",
            surface: "#eff6ff",
            accent: "#93c5fd",
        },
    },
    "performance-task": {
        eyebrow: "Performance Tasks",
        title: "Performance Task",
        subtitle: "Projects, recitations and hands-on work learners produce.",
        icon: "P",
        colors: {
            start: "#6d28d9",
            end: "#8b5cf6",
            surface: "#f5f3ff",
            accent: "#c4b5fd",
        },
    },
    "quarterly-assessment": {
        eyebrow: "Quarterly Assessment",
        title: "Quarterly Assessment",
        subtitle: "The single end-of-quarter test for this learning area.",
        icon: "Q",
        colors: {
            start: "#c2410c",
            end: "#f59e0b",
            surface: "#fff7ed",
            accent: "#fdba74",
        },
    },
    default: {
        eyebrow: "Class Activity",
        title: "Classwork",
        subtitle: "A focused task prepared for your learners.",
        icon: "C",
        colors: {
            start: "#334155",
            end: "#64748b",
            surface: "#f8fafc",
            accent: "#cbd5e1",
        },
    },
};

const buildCoverSvg = (theme) => {
    const { eyebrow, title, subtitle, icon, colors } = theme;

    return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" role="img" aria-label="${title}">
            <defs>
                <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="${colors.start}" />
                    <stop offset="100%" stop-color="${colors.end}" />
                </linearGradient>
                <linearGradient id="card" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="rgba(255,255,255,0.96)" />
                    <stop offset="100%" stop-color="rgba(255,255,255,0.78)" />
                </linearGradient>
            </defs>

            <rect width="1280" height="720" fill="url(#bg)" />
            <circle cx="1050" cy="90" r="220" fill="rgba(255,255,255,0.14)" />
            <circle cx="142" cy="590" r="180" fill="rgba(255,255,255,0.10)" />
            <rect x="66" y="66" width="1148" height="588" rx="36" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.18)" />

            <rect x="126" y="134" width="676" height="418" rx="34" fill="url(#card)" />
            <rect x="168" y="182" width="212" height="212" rx="44" fill="${colors.surface}" />
            <rect x="202" y="216" width="144" height="144" rx="36" fill="url(#bg)" />
            <text x="274" y="308" text-anchor="middle" font-size="90" font-weight="700" fill="#ffffff" font-family="Arial, sans-serif">${icon}</text>

            <text x="168" y="458" font-size="34" font-weight="700" fill="${colors.start}" font-family="Arial, sans-serif" letter-spacing="3">${eyebrow.toUpperCase()}</text>
            <text x="168" y="516" font-size="68" font-weight="700" fill="#0f172a" font-family="Arial, sans-serif">${title}</text>
           

            <rect x="860" y="164" width="254" height="50" rx="25" fill="rgba(255,255,255,0.18)" />
            <rect x="860" y="246" width="322" height="20" rx="10" fill="rgba(255,255,255,0.22)" />
            <rect x="860" y="286" width="264" height="20" rx="10" fill="rgba(255,255,255,0.18)" />
            <rect x="860" y="372" width="274" height="184" rx="30" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.16)" />
            <rect x="892" y="406" width="210" height="18" rx="9" fill="${colors.accent}" opacity="0.85" />
            <rect x="892" y="446" width="162" height="18" rx="9" fill="rgba(255,255,255,0.46)" />
            <rect x="892" y="486" width="190" height="18" rx="9" fill="rgba(255,255,255,0.34)" />
        </svg>
    `;
};

const toDataUri = (svg) =>
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;

export const getClassworkCoverTheme = (type) =>
    CLASSWORK_COVER_THEMES[type] || CLASSWORK_COVER_THEMES.default;

export const getClassworkCoverFallback = (type) =>
    toDataUri(buildCoverSvg(getClassworkCoverTheme(type)));

export const getClassworkCoverOptions = ({ type, classroomHeroImage }) => {
    const fallbackPreview = getClassworkCoverFallback(type);
    const curatedImages = CURATED_COVER_LIBRARY.filter(
        (item) => item.types.includes(type) || item.types.includes("default"),
    );

    return [
        {
            key: "smart-default",
            label: "Smart Default",
            hint: "Matches the selected classwork type",
            value: SMART_DEFAULT_COVER,
            preview: fallbackPreview,
        },
        {
            key: "default-banner",
            label: "Classic Banner",
            hint: "Shared banner for general classwork",
            provider: "Local",
            value: "default-banner",
            preview: null,
        },
        ...(classroomHeroImage
            ? [
                  {
                      key: "classroom-banner",
                      label: "Classroom Banner",
                      hint: "Use your classroom hero image",
                      provider: "Classroom",
                      attributionUrl: null,
                      value: classroomHeroImage,
                      preview: classroomHeroImage,
                  },
              ]
            : []),
        ...curatedImages,
    ];
};

export { SMART_DEFAULT_COVER };
