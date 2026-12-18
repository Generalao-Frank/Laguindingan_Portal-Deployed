import { BASE_URL, DEFAULT_BANNER } from "./constant";

const PORTAL_BACKGROUND_BASE = `${BASE_URL}images/portal-backgrounds/`;

export const PORTAL_BACKGROUND_OPTIONS = [
    {
        key: "portal-bg-0",
        label: "Dark Theme",
        hint: "Clean dark background with subtle texture for better focus.",
        category: "Nature",
        provider: "Nature HD",
        preview: `${PORTAL_BACKGROUND_BASE}dark_theme.png`,
    },
    {
        key: "portal-bg-1",
        label: "Learning Hall",
        hint: "Clean classroom workspace with a wide HD frame.",
        category: "Campus",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-1.jpg`,
    },
    {
        key: "portal-bg-2",
        label: "Study Session",
        hint: "Bright academic desk scene for the main portal.",
        category: "Campus",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-2.jpg`,
    },
    {
        key: "portal-bg-3",
        label: "Digital Lab",
        hint: "Modern computer lab background with softer contrast.",
        category: "Workspace",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-3.jpg`,
    },
    {
        key: "portal-bg-4",
        label: "Team Classroom",
        hint: "Collaborative room scene with strong depth.",
        category: "Campus",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-4.jpg`,
    },
    {
        key: "portal-bg-5",
        label: "Golden Meadow",
        hint: "Warm open landscape with a calm natural feel.",
        category: "Nature",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-5.jpg`,
    },
    {
        key: "portal-bg-6",
        label: "Ocean Horizon",
        hint: "Wide sea view with bright blue water and sky.",
        category: "Ocean",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-6.jpg`,
    },
    {
        key: "portal-bg-7",
        label: "Mountain Lake",
        hint: "Cool-toned mountain scene for a softer backdrop.",
        category: "Nature",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-7.jpg`,
    },
    {
        key: "portal-bg-8",
        label: "Deep Waves",
        hint: "Textured ocean surface with stronger contrast.",
        category: "Ocean",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-8.jpg`,
    },
    {
        key: "portal-bg-9",
        label: "Night City",
        hint: "Urban skyline with lights for a modern portal mood.",
        category: "City",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-9.jpg`,
    },
    {
        key: "portal-bg-10",
        label: "Forest Road",
        hint: "Green trail scene with a deeper natural atmosphere.",
        category: "Nature",
        provider: "Local HD",
        preview: `${PORTAL_BACKGROUND_BASE}portal-bg-10.jpg`,
    },
    {
        key: "classic-banner",
        label: "Classic Banner",
        hint: "Built-in local fallback banner.",
        category: "Classic",
        provider: "Local",
        preview: DEFAULT_BANNER,
    },
];

export const PORTAL_DEFAULT_BACKGROUND =
    PORTAL_BACKGROUND_OPTIONS[0]?.preview || DEFAULT_BANNER;
