import React, {
    useEffect,
    useRef,
    useState,
    useMemo,
    useCallback,
} from "react";
import * as pdfjsLib from "pdfjs-dist";
import "pdfjs-dist/web/pdf_viewer.css";
import {
    Button,
    Space,
    Input,
    Modal,
    Card,
    List,
    Tag,
    Tooltip,
    Select,
    ColorPicker,
    Slider,
    Popover,
    Avatar,
    Badge,
    Drawer,
    Dropdown,
    Menu,
    Radio,
    Switch,
    InputNumber,
    Divider,
    Typography,
    Row,
    Col,
    message,
    Upload,
    Progress,
    Tabs,
    Spin,
    theme as AntTheme,
} from "antd";
import {
    DeleteOutlined,
    EditOutlined,
    SaveOutlined,
    CloseOutlined,
    UndoOutlined,
    RedoOutlined,
    BorderOutlined,
    LineOutlined,
    EditFilled,
    HighlightOutlined,
    ArrowRightOutlined,
    EllipsisOutlined,
    BgColorsOutlined,
    FileTextOutlined,
    ScissorOutlined,
    DownloadOutlined,
    CommentOutlined,
    EyeOutlined,
    EyeInvisibleOutlined,
    PlusOutlined,
    MinusCircleOutlined,
    FullscreenOutlined,
    DragOutlined,
    StarOutlined,
    StarFilled,
    PaperClipOutlined,
    MoreOutlined,
    CopyOutlined,
    ShareAltOutlined,
    LockOutlined,
    UnlockOutlined,
    SettingOutlined,
    QuestionCircleOutlined,
    BulbOutlined,
    CheckCircleOutlined,
    ExclamationCircleOutlined,
    LeftOutlined,
    RightOutlined,
    VerticalLeftOutlined,
    VerticalRightOutlined,
    FilePdfOutlined,
    AppstoreOutlined,
    ClockCircleOutlined,
    HistoryOutlined,
    ExpandOutlined,
    CompressOutlined,
    VerticalAlignTopOutlined,
    RobotOutlined,
    SyncOutlined,
    CaretDownOutlined,
    FullscreenExitOutlined,
    UpOutlined,
    DownOutlined,
    PlusCircleOutlined,
    MinusOutlined,
    CheckOutlined,
    FontSizeOutlined,
    AimOutlined,
    ClearOutlined,
} from "@ant-design/icons";
import "antd/dist/reset.css";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import ShapeManipulationToolbar from "./components/ShapeManipulationToolbar";
import LeftSidebar from "./components/LeftSidebar";
import PdfLoading from "./components/LoadingPdf";
import NoteSidebar from "./components/NoteSidebar";

//https://chat.deepseek.com/a/chat/s/25553bd4-4a7b-444d-83c7-5cf238bae5d9

import "./PdfAnnotator.scss";

const { useToken } = AntTheme;
const { TextArea } = Input;
const { Title, Paragraph, Text } = Typography;
import "pdfjs-dist/build/pdf.worker.min.mjs";
// pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.530/build/pdf.worker.min.js`;

const TOOL_TYPES = {
    SELECT: "select",
    LINE: "line",
    CIRCLE: "circle",
    RECTANGLE: "rectangle",
    ARROW: "arrow",
    TEXT: "text",
    NOTE: "note",
    ERASER: "eraser",
    LASSO: "lasso",
    AREA_HIGHLIGHT: "area_highlight",
    SHAPE_RECOGNITION: "shape_recognition",
    FREEHAND: "freehand",
    PEN: "pen",
    HIGHLIGHTER: "highlighter",
};

const Tools = {
    SELECT: "select",
    LINE: "line",
    CIRCLE: "circle",
    RECTANGLE: "rectangle",
    PEN: "pen",
    HIGHLIGHTER: "highlighter",
    ARROW: "arrow",
    TEXT: "text",
    NOTE: "note",
    ERASER: "eraser",
    LASSO: "lasso",
    AREA_HIGHLIGHT: "area_highlight",
    SHAPE_RECOGNITION: "shape_recognition",
    FREEHAND: "freehand",
};

const PenTypes = {
    PEN: "pen",
    CALLIGRAPHY: "calligraphy",
    NEON: "neon",
    GLOW: "glow",
    WATERCOLOR: "watercolor",
    MARKER: "marker",
    PENCIL: "pencil",
    BRUSH: "brush",
    SPRAY: "spray",
    CHALK: "chalk",
};

const LineStyles = {
    SOLID: "solid",
    DASHED: "dashed",
    DOTTED: "dotted",
    DASH_DOT: "dash_dot",
};

const LINE_STYLES = [
    { label: "Solid", value: "solid", dasharray: "none" },
    { label: "Dashed", value: "dashed", dasharray: "5,5" },
    { label: "Dotted", value: "dotted", dasharray: "2,2" }, // Add this
    { label: "Dash Dot", value: "dashdot", dasharray: "10,5,2,5" },
];

const NoteColors = [
    {
        name: "Blue",
        bg: "#E8F0FE",
        border: "#D2E3FC",
        icon: "#1A73E8",
        text: "#202124",
    },
    {
        name: "Red",
        bg: "#FCE8E6",
        border: "#FAD2CF",
        icon: "#D93025",
        text: "#202124",
    },
    {
        name: "Green",
        bg: "#E6F4EA",
        border: "#CEEAD6",
        icon: "#137333",
        text: "#202124",
    },
    {
        name: "Yellow",
        bg: "#FEF7E0",
        border: "#FEEFC3",
        icon: "#F9AB00",
        text: "#202124",
    },
    {
        name: "Purple",
        bg: "#F3E8FD",
        border: "#EADCF8",
        icon: "#8E24AA",
        text: "#202124",
    },
    {
        name: "Teal",
        bg: "#E0F2F1",
        border: "#B2DFDB",
        icon: "#00796B",
        text: "#202124",
    },
    {
        name: "Pink",
        bg: "#FCE4EC",
        border: "#F8BBD0",
        icon: "#C2185B",
        text: "#202124",
    },
    {
        name: "Orange",
        bg: "#FFF3E0",
        border: "#FFE0B2",
        icon: "#F57C00",
        text: "#202124",
    },
    {
        name: "Gray",
        bg: "#F5F5F5",
        border: "#E0E0E0",
        icon: "#616161",
        text: "#202124",
    },
    {
        name: "Dark",
        bg: "#212121",
        border: "#424242",
        icon: "#FFFFFF",
        text: "#FFFFFF",
    },
];

const NoteTypes = {
    NOTE: "note",
    COMMENT: "comment",
    HIGHLIGHT: "highlight",
    QUESTION: "question",
    IDEA: "idea",
    TODO: "todo",
    IMPORTANT: "important",
};

const noteIcons = {
    [NoteTypes.NOTE]: <CommentOutlined />,
    [NoteTypes.COMMENT]: <EditOutlined />,
    [NoteTypes.HIGHLIGHT]: <HighlightOutlined />,
    [NoteTypes.QUESTION]: <QuestionCircleOutlined />,
    [NoteTypes.IDEA]: <BulbOutlined />,
    [NoteTypes.TODO]: <CheckCircleOutlined />,
    [NoteTypes.IMPORTANT]: <ExclamationCircleOutlined />,
};

const DEFAULT_SETTINGS = {
    lineColor: "#FF6B6B",
    highlightColor: "#FFD166",
    textColor: "#073B4C",
    shapeColor: "#118AB2",
    strokeWidth: 3,
    fontSize: 16,
    fontFamily: "Inter, sans-serif",
    opacity: 0.3,
    snapToGrid: true,
    gridSize: 20,
    autoSave: true,
    showRulers: true,
    showGuides: true,
    theme: "light",
};

const colors = [
    "#ff4d4f",
    "#ff7a45",
    "#ffa940",
    "#ffc53d",
    "#ffec3d",
    "#73d13d",
    "#36cfc9",
    "#40a9ff",
    "#597ef7",
    "#9254de",
    "#f759ab",
    "#000000",
    "#666666",
    "#ffffff",
];

// Constants
const SHAPE_TYPES = {
    SELECT: "select",
    LINE: "line",
    CIRCLE: "circle",
    RECTANGLE: "rectangle",
};

const DEFAULT_COLORS = {
    line: "#ff4d4f",
    circle: "#1890ff",
    rectangle: "#52c41a",
};

const BASE_SCALE = 1.5;

// Custom hooks
const useHistory = (initialState) => {
    const [history, setHistory] = useState([initialState]);
    const [index, setIndex] = useState(0);

    const push = useCallback(
        (newState) => {
            const newHistory = history.slice(0, index + 1);
            newHistory.push(newState);
            setHistory(newHistory);
            setIndex(newHistory.length - 1);
        },
        [history, index]
    );

    const undo = useCallback(() => {
        if (index > 0) {
            setIndex(index - 1);
            return history[index - 1];
        }
        return null;
    }, [history, index]);

    const redo = useCallback(() => {
        if (index < history.length - 1) {
            setIndex(index + 1);
            return history[index + 1];
        }
        return null;
    }, [history, index]);

    const current = useMemo(() => history[index], [history, index]);

    return {
        current,
        push,
        undo,
        redo,
        canUndo: index > 0,
        canRedo: index < history.length - 1,
    };
};

const CAPSTONE_USERS = [
    {
        id: 1,
        name: "Student",
        avatar: "S",
        color: "#667eea",
        isCurrentUser: true,
        role: "Student Researcher",
        status: "online",
        lastActive: "Now",
    },
    {
        id: 2,
        name: "Prof. Chen",
        avatar: "PC",
        color: "#52c41a",
        role: "Advisor",
        status: "online",
        lastActive: "2 min ago",
    },
    {
        id: 3,
        name: "Dr. Wilson",
        avatar: "DW",
        color: "#eb2f96",
        role: "Reviewer",
        status: "away",
        lastActive: "1 hour ago",
    },
    {
        id: 4,
        name: "Committee",
        avatar: "CM",
        color: "#fa8c16",
        role: "Committee Member",
        status: "offline",
        lastActive: "Yesterday",
    },
    {
        id: 5,
        name: "Peer Reviewer",
        avatar: "PR",
        color: "#13c2c2",
        role: "Peer Reviewer",
        status: "online",
        lastActive: "30 min ago",
    },
];

const initialDiscussions = [
    {
        id: "disc_1",
        author: CAPSTONE_USERS[1], // Professor
        content:
            "The methodology section needs more detail on the sampling procedure. Please elaborate on how participants were selected.",
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        replies: [
            {
                id: "reply_1",
                author: CAPSTONE_USERS[0], // Student
                content:
                    "I've added more details about the stratified random sampling method used. Please check section 3.2.",
                timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
                attachments: [
                    {
                        id: "att_1",
                        name: "Methodology_Revision.pdf",
                        type: "pdf",
                        size: "1.2MB",
                        uploadedBy: CAPSTONE_USERS[0].name,
                        uploadDate: new Date(
                            Date.now() - 65 * 60 * 1000
                        ).toISOString(),
                    },
                ],
                reactions: { "👍": [CAPSTONE_USERS[1].id] },
                mentions: [CAPSTONE_USERS[1]],
            },
        ],
        resolved: false,
        type: "feedback",
        priority: "high",
        mentions: [CAPSTONE_USERS[0]],
        attachments: [],
        reactions: { "🔍": [CAPSTONE_USERS[3].id] },
        viewers: [1, 2, 3],
        lastActivity: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        section: "Methodology",
        pageNumber: 12,
        shapeId: null, // Optional: link to a shape
    },
    {
        id: "disc_2",
        author: CAPSTONE_USERS[2], // Reviewer
        content:
            "Excellent literature review. The analysis of recent studies is comprehensive and well-structured.",
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        replies: [],
        resolved: true,
        type: "approval",
        priority: "low",
        mentions: [],
        attachments: [
            {
                id: "att_2",
                name: "Literature_Review_Comments.pdf",
                type: "pdf",
                size: "0.8MB",
                uploadedBy: CAPSTONE_USERS[2].name,
                uploadDate: new Date(
                    Date.now() - 5 * 60 * 60 * 1000
                ).toISOString(),
            },
        ],
        reactions: { "✅": [CAPSTONE_USERS[0].id, CAPSTONE_USERS[1].id] },
        viewers: [1, 2],
        lastActivity: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        section: "Literature Review",
        pageNumber: 8,
        shapeId: "shape_123", // Linked to a shape
    },
    {
        id: "disc_3",
        author: CAPSTONE_USERS[0], // Student
        content:
            "Can someone clarify the formatting requirements for references? Should we use APA 7th edition?",
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        replies: [
            {
                id: "reply_2",
                author: CAPSTONE_USERS[1], // Professor
                content:
                    "Yes, use APA 7th edition. I've attached the style guide for reference.",
                timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
                attachments: [
                    {
                        id: "att_3",
                        name: "APA_7th_Style_Guide.pdf",
                        type: "pdf",
                        size: "2.1MB",
                        uploadedBy: CAPSTONE_USERS[1].name,
                        uploadDate: new Date(
                            Date.now() - 45 * 60 * 1000
                        ).toISOString(),
                    },
                ],
                reactions: { "💡": [CAPSTONE_USERS[0].id] },
                mentions: [CAPSTONE_USERS[0]],
            },
            {
                id: "reply_3",
                author: CAPSTONE_USERS[4], // Peer Reviewer
                content:
                    "Make sure to include DOIs for all journal articles if available.",
                timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
                attachments: [],
                reactions: { "📌": [CAPSTONE_USERS[0].id] },
                mentions: [],
            },
        ],
        resolved: false,
        type: "question",
        priority: "medium",
        mentions: [CAPSTONE_USERS[1], CAPSTONE_USERS[2]],
        attachments: [],
        reactions: { "❓": [CAPSTONE_USERS[4].id] },
        viewers: [1, 2, 3, 4, 5],
        lastActivity: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        section: "References",
        pageNumber: 45,
        shapeId: null,
    },
    {
        id: "disc_4",
        author: CAPSTONE_USERS[3], // Committee Member
        content:
            "The data analysis section needs more statistical tests to support the conclusions.",
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        replies: [
            {
                id: "reply_4",
                author: CAPSTONE_USERS[0], // Student
                content:
                    "I'll add t-tests and ANOVA to compare the experimental groups.",
                timestamp: new Date(
                    Date.now() - 2 * 60 * 60 * 1000
                ).toISOString(),
                attachments: [],
                reactions: { "👍": [CAPSTONE_USERS[3].id] },
                mentions: [CAPSTONE_USERS[3]],
            },
        ],
        resolved: false,
        type: "issue",
        priority: "high",
        mentions: [CAPSTONE_USERS[0]],
        attachments: [
            {
                id: "att_4",
                name: "Statistical_Analysis_Notes.docx",
                type: "doc",
                size: "0.5MB",
                uploadedBy: CAPSTONE_USERS[3].name,
                uploadDate: new Date(
                    Date.now() - 3 * 60 * 60 * 1000
                ).toISOString(),
            },
        ],
        reactions: { "⚠️": [CAPSTONE_USERS[1].id] },
        viewers: [1, 3],
        lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        section: "Data Analysis",
        pageNumber: 23,
        shapeId: "shape_456", // Linked to a shape
    },
    {
        id: "disc_5",
        author: CAPSTONE_USERS[0], // Student
        content:
            "I have an idea for improving the user interface of the proposed system. What if we add a dark mode option?",
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        replies: [
            {
                id: "reply_5",
                author: CAPSTONE_USERS[2], // Reviewer
                content:
                    "Great idea! This would improve accessibility and user experience.",
                timestamp: new Date(
                    Date.now() - 3.5 * 60 * 60 * 1000
                ).toISOString(),
                attachments: [],
                reactions: {
                    "💡": [CAPSTONE_USERS[0].id, CAPSTONE_USERS[1].id],
                },
                mentions: [],
            },
            {
                id: "reply_6",
                author: CAPSTONE_USERS[1], // Professor
                content:
                    "Include this in the future work section. It's a good enhancement but not critical for the current study.",
                timestamp: new Date(
                    Date.now() - 3 * 60 * 60 * 1000
                ).toISOString(),
                attachments: [],
                reactions: { "✅": [CAPSTONE_USERS[2].id] },
                mentions: [CAPSTONE_USERS[0]],
            },
        ],
        resolved: true,
        type: "idea",
        priority: "low",
        mentions: [CAPSTONE_USERS[1], CAPSTONE_USERS[2]],
        attachments: [
            {
                id: "att_5",
                name: "Dark_Mode_Mockup.png",
                type: "image",
                size: "1.5MB",
                uploadedBy: CAPSTONE_USERS[0].name,
                uploadDate: new Date(
                    Date.now() - 4 * 60 * 60 * 1000
                ).toISOString(),
            },
        ],
        reactions: { "👍": [CAPSTONE_USERS[3].id, CAPSTONE_USERS[4].id] },
        viewers: [1, 2, 3],
        lastActivity: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        section: "Future Work",
        pageNumber: 56,
        shapeId: "shape_789", // Linked to a shape
    },
    {
        id: "disc_6",
        author: CAPSTONE_USERS[4], // Peer Reviewer
        content: "There's a typo in the abstract: 'teh' should be 'the'.",
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        replies: [
            {
                id: "reply_7",
                author: CAPSTONE_USERS[0], // Student
                content: "Fixed! Thanks for catching that.",
                timestamp: new Date(
                    Date.now() - 5.5 * 60 * 60 * 1000
                ).toISOString(),
                attachments: [],
                reactions: { "✅": [CAPSTONE_USERS[4].id] },
                mentions: [CAPSTONE_USERS[4]],
            },
        ],
        resolved: true,
        type: "comment",
        priority: "low",
        mentions: [CAPSTONE_USERS[0]],
        attachments: [],
        reactions: {},
        viewers: [1, 4, 5],
        lastActivity: new Date(Date.now() - 5.5 * 60 * 60 * 1000).toISOString(),
        section: "Abstract",
        pageNumber: 1,
        shapeId: null,
    },
    {
        id: "disc_7",
        author: CAPSTONE_USERS[1], // Professor
        content:
            "Please add the survey questionnaire as an appendix. This is required for methodology validation.",
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        replies: [],
        resolved: false,
        type: "todo",
        priority: "medium",
        mentions: [CAPSTONE_USERS[0]],
        attachments: [],
        reactions: { "📌": [CAPSTONE_USERS[0].id] },
        viewers: [1, 2],
        lastActivity: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        section: "Appendices",
        pageNumber: 67,
        shapeId: null,
    },
    {
        id: "disc_8",
        author: CAPSTONE_USERS[0], // Student
        content:
            "I need feedback on the conclusion section. Does it effectively summarize the findings?",
        timestamp: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
        replies: [
            {
                id: "reply_8",
                author: CAPSTONE_USERS[2], // Reviewer
                content:
                    "The conclusion is strong but could better connect back to the research questions.",
                timestamp: new Date(
                    Date.now() - 6 * 60 * 60 * 1000
                ).toISOString(),
                attachments: [
                    {
                        id: "att_6",
                        name: "Conclusion_Feedback.pdf",
                        type: "pdf",
                        size: "0.9MB",
                        uploadedBy: CAPSTONE_USERS[2].name,
                        uploadDate: new Date(
                            Date.now() - 6 * 60 * 60 * 1000
                        ).toISOString(),
                    },
                ],
                reactions: { "🔍": [CAPSTONE_USERS[1].id] },
                mentions: [CAPSTONE_USERS[0]],
            },
        ],
        resolved: false,
        type: "review",
        priority: "medium",
        mentions: [CAPSTONE_USERS[1], CAPSTONE_USERS[2], CAPSTONE_USERS[3]],
        attachments: [
            {
                id: "att_7",
                name: "Current_Conclusion.docx",
                type: "doc",
                size: "0.3MB",
                uploadedBy: CAPSTONE_USERS[0].name,
                uploadDate: new Date(
                    Date.now() - 7 * 60 * 60 * 1000
                ).toISOString(),
            },
        ],
        reactions: { "❓": [CAPSTONE_USERS[3].id] },
        viewers: [1, 2, 3],
        lastActivity: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        section: "Conclusion",
        pageNumber: 58,
        shapeId: "shape_101", // Linked to a shape
    },
];

// Helper function to create new discussion
const createNewCapstoneDiscussion = (
    content,
    author = CAPSTONE_USERS[0],
    type = "feedback",
    priority = "medium",
    mentions = [],
    attachments = [],
    pageNumber = 1,
    section = "Introduction",
    shapeId = null
) => ({
    id: `disc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    author: author,
    content: content,
    timestamp: new Date().toISOString(),
    replies: [],
    resolved: false,
    type: type,
    priority: priority,
    mentions: mentions,
    attachments: attachments,
    reactions: {},
    viewers: [author.id, ...mentions.map((m) => m.id)],
    lastActivity: new Date().toISOString(),
    section: section,
    pageNumber: pageNumber,
    shapeId: shapeId,
});

export default function App() {
    const { token } = useToken();
    const canvasRef = useRef(null);
    const svgRef = useRef(null);
    const drawingCanvasRef = useRef(null);
    const containerRef = useRef(null);

    const [size, setSize] = useState({ width: 0, height: 0 });
    const [notes, setNotes] = useState({});
    const [texts, setTexts] = useState({});
    const [activeNote, setActiveNote] = useState(null);
    const [activeText, setActiveText] = useState(null);
    const [noteContent, setNoteContent] = useState("");
    const [textContent, setTextContent] = useState("");
    const [notePosition, setNotePosition] = useState({ x: 0, y: 0 });
    const [textPosition, setTextPosition] = useState({ x: 0, y: 0 });
    const [showNoteModal, setShowNoteModal] = useState(false);
    const [showTextModal, setShowTextModal] = useState(false);
    const [redoHistory, setRedoHistory] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [selectedItemType, setSelectedItemType] = useState(null);
    const [hoveredNote, setHoveredNote] = useState(null);
    const [expandedNotes, setExpandedNotes] = useState({});
    const [showAllNotes, setShowAllNotes] = useState(true);
    const [pdfScale, setPdfScale] = useState(1.5);
    const [fullscreen, setFullscreen] = useState(false);
    const [noteColor, setNoteColor] = useState(NoteColors[0]);
    const [noteType, setNoteType] = useState(NoteTypes.NOTE);
    const [showNoteSidebar, setShowNoteSidebar] = useState(true);
    const [noteSort, setNoteSort] = useState("recent");
    const [noteFilter, setNoteFilter] = useState("all");
    const [draggingNote, setDraggingNote] = useState(null);

    const [shapeNoteData, setShapeNoteData] = useState({
        shapeId: null,
        isAdding: false,
        existingNote: null,
    });

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [pdfDocument, setPdfDocument] = useState(null);
    const [pageRendered, setPageRendered] = useState({});

    const [pageThumbnails, setPageThumbnails] = useState({});

    const [penType, setPenType] = useState(PenTypes.PEN);
    const [pressureSensitive, setPressureSensitive] = useState(false);
    const [smoothing, setSmoothing] = useState(50);
    const [opacity, setOpacity] = useState(100);
    const [strokeColor, setStrokeColor] = useState("#ff4d4f");
    const [fillColor, setFillColor] = useState("transparent");

    const [drawingHistory, setDrawingHistory] = useState({});
    const [drawingRedoHistory, setDrawingRedoHistory] = useState({});
    const [pressurePoints, setPressurePoints] = useState([]);

    const [fontSize, setFontSize] = useState(14);
    const [textColor, setTextColor] = useState("#000000");
    const [editingShape, setEditingShape] = useState(null);
    const [editingShapeId, setEditingShapeId] = useState(null);
    const [editingShapeData, setEditingShapeData] = useState(null);

    const [draggedShape, setDraggedShape] = useState(null);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [resizingShape, setResizingShape] = useState(null);
    const [rotationAngle, setRotationAngle] = useState(0);
    const [selectedShapes, setSelectedShapes] = useState([]);

    const [brushPresets, setBrushPresets] = useState([
        {
            name: "Red Pen",
            type: PenTypes.PEN,
            color: "#ff4d4f",
            width: 2,
            opacity: 100,
            smoothing: 50,
            timestamp: new Date().toISOString(),
        },
        {
            name: "Blue Highlighter",
            type: PenTypes.MARKER,
            color: "#40a9ff",
            width: 12,
            opacity: 40,
            smoothing: 20,
            timestamp: new Date().toISOString(),
        },
        {
            name: "Black Pencil",
            type: PenTypes.PENCIL,
            color: "#000000",
            width: 1,
            opacity: 70,
            smoothing: 90,
            timestamp: new Date().toISOString(),
        },
    ]);
    const [currentBrush, setCurrentBrush] = useState(null);
    const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
    const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);

    const pageRefs = useRef({});
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [isSelecting, setIsSelecting] = useState(false);
    const [selection, setSelection] = useState(null);
    const [pageData, setPageData] = useState({});
    const [textDivs, setTextDivs] = useState({});
    const [selectedText, setSelectedText] = useState("");
    const [scale, setScale] = useState(1.5);
    const [showSidebar, setShowSidebar] = useState(false);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [zoomLevel, setZoomLevel] = useState(75);
    const [showGrid, setShowGrid] = useState(false);

    const [activePage, setActivePage] = useState(1);
    const [showTemplates, setShowTemplates] = useState(false);
    const [showStamps, setShowStamps] = useState(false);
    const [activeStamp, setActiveStamp] = useState(null);
    const [freehandPoints, setFreehandPoints] = useState([]);
    const [isDrawingFreehand, setIsDrawingFreehand] = useState(false);
    const [uploadedImages, setUploadedImages] = useState([]);
    const [showImagePanel, setShowImagePanel] = useState(false);
    const [showTextEditor, setShowTextEditor] = useState(false);
    const [textEditorPosition, setTextEditorPosition] = useState(null);
    const [guides, setGuides] = useState([]);
    const [rulers, setRulers] = useState({ show: true, unit: "px" });
    const [layers, setLayers] = useState([]);
    const [activeLayer, setActiveLayer] = useState(0);
    const [tourOpen, setTourOpen] = useState(false);
    const [showStatistics, setShowStatistics] = useState(false);
    const [exportFormat, setExportFormat] = useState("json");
    const [aiSuggestions, setAiSuggestions] = useState([]);
    const [sidebarTab, setSidebarTab] = useState("preview");
    const [pagePreviews, setPagePreviews] = useState([]);
    const [previewScale, setPreviewScale] = useState(0.1);
    const [collaborators, setCollaborators] = useState([
        {
            id: 1,
            name: "You",
            color: "#FF6B6B",
            avatar: "Y",
            online: true,
            role: "Author",
        },
        {
            id: 2,
            name: "Alex Chen",
            color: "#06D6A0",
            avatar: "A",
            online: true,
            role: "Reviewer",
        },
        {
            id: 3,
            name: "Sam Wilson",
            color: "#118AB2",
            avatar: "S",
            online: false,
            role: "Editor",
        },
        {
            id: 4,
            name: "Maria Garcia",
            color: "#5E60CE",
            avatar: "M",
            online: true,
            role: "Supervisor",
        },
    ]);
    const [shouldDuplicate, setShouldDuplicate] = useState(false);
    const [currentStroke, setCurrentStroke] = useState(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [filtersCollapsed, setFiltersCollapsed] = useState(true);
    const [showLeftSidebar, setShowLeftSidebar] = useState(true);
    const [sidebarAnimation, setSidebarAnimation] = useState("");
    const [thumbnailsGenerated, setThumbnailsGenerated] = useState(false);
    const [pagesLoaded, setPagesLoaded] = useState(0);
    const [elapsedTime, setElapsedTime] = useState(0);

    // for check new  state

    // Refs
    const svgRefs = useRef({});
    const containerRefs = useRef({});
    const pagesContainerRef = useRef(null);
    const canvasRefs = useRef({});

    // State
    const [pdf, setPdf] = useState(null);
    const [numPages, setNumPages] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [loadingProgress, setLoadingProgress] = useState(0);
    const [tool, setTool] = useState(SHAPE_TYPES.LINE);
    const [shapes, setShapes] = useState([]);
    const [comments, setComments] = useState([]);
    const [drawing, setDrawing] = useState(null);
    const [selectedShapeId, setSelectedShapeId] = useState(null);
    const [zoom, setZoom] = useState(0.75);
    const [showSettings, setShowSettings] = useState(false);
    const [visibleShapes, setVisibleShapes] = useState(true);
    const [showPageNavigator, setShowPageNavigator] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [resizeHandle, setResizeHandle] = useState(null);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [activeTransform, setActiveTransform] = useState({
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rotation: 0,
    });

    // Settings state
    const [lineColor, setLineColor] = useState(DEFAULT_COLORS.line);
    const [circleColor, setCircleColor] = useState(DEFAULT_COLORS.circle);
    const [rectangleColor, setRectangleColor] = useState(
        DEFAULT_COLORS.rectangle
    );
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [lineStyle, setLineStyle] = useState("solid");
    const [commentText, setCommentText] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [discussions, setDiscussions] = useState(initialDiscussions);
    const [expandedDiscussions, setExpandedDiscussions] = useState({});
    const [discussionFilter, setDiscussionFilter] = useState("all");
    const [discussionSort, setDiscussionSort] = useState("recent");

    // History
    const history = useHistory({ shapes: [], comments: [] });

    // Generate ID
    const generateId = useCallback(
        () => `shape_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
        []
    );

    useEffect(() => {
        //http://127.0.0.1:8000/uploads/classwork/2025-2026/syllabus/syllabus-1767502754-HlF3xLYy9I.pdf
        //  "https://ontheline.trincoll.edu/images/bookdown/sample-local-pdf.pdf"
        loadPdf(
            "http://127.0.0.1:8000/uploads/classwork/2025-2026/syllabus/syllabus-1768194978-18Yzhly6EA.pdf"
        );
    }, []);

    // Scroll to page function
    const scrollToPage = useCallback((pageNum) => {
        const container = containerRefs.current[pageNum];
        if (container && pagesContainerRef.current) {
            container.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, []);

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
                return;

            switch (e.key) {
                case "Delete":
                case "Backspace":
                    if (selectedShapeId) deleteSelectedShape();
                    break;
                case "d":
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        duplicateSelectedShape();
                    }
                    break;
                case "z":
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        undo();
                    }
                    break;
                case "y":
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        redo();
                    }
                    break;
                case "Escape":
                    setSelectedShapeId(null);
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [
        selectedShapeId,
        deleteSelectedShape,
        duplicateSelectedShape,
        undo,
        redo,
    ]);

    // Handle global mouse up for resizing and dragging
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (isResizing) {
                finishResizing();
            }
            if (isDragging) {
                finishDragging();
            }
        };

        window.addEventListener("mouseup", handleGlobalMouseUp);
        return () => window.removeEventListener("mouseup", handleGlobalMouseUp);
    }, [isResizing, finishResizing, isDragging, finishDragging]);

    const loadPdf = useCallback(
        async (url) => {
            setIsLoading(true);
            setLoadingProgress(0);
            setPagesLoaded(0);
            setTotalPages(0);

            const startTime = Date.now();

            try {
                // Step 1: Load PDF document
                const loadingTask = pdfjsLib.getDocument(url);
                const pdfDoc = await loadingTask.promise;
                const totalPageCount = pdfDoc.numPages;

                setPdf(pdfDoc);
                setNumPages(totalPageCount);
                setTotalPages(totalPageCount);
                setLoadingProgress(20);

                // Step 2: Load all pages
                const pagePromises = [];
                for (let i = 1; i <= totalPageCount; i++) {
                    const promise = pdfDoc
                        .getPage(i)
                        .then(async (page) => {
                            await renderPage(page, i, BASE_SCALE * zoom);
                            setPagesLoaded((prev) => prev + 1);

                            // Update progress smoothly
                            const progress = 20 + (i / totalPageCount) * 40;
                            setLoadingProgress(Math.round(progress));

                            return page;
                        })
                        .catch((error) => {
                            console.error(`Error loading page ${i}:`, error);
                            return null;
                        });

                    pagePromises.push(promise);
                }

                const pages = (await Promise.all(pagePromises)).filter(Boolean);
                setLoadingProgress(60);

                // Step 3: Generate thumbnails
                const thumbnailPromises = pages.map((page, index) => {
                    const pageNum = index + 1;

                    return (async () => {
                        try {
                            const viewport = page.getViewport({ scale: 1 });
                            const dpr = Math.max(
                                window.devicePixelRatio || 1,
                                2
                            );
                            const targetWidth = 250;
                            const scale = (targetWidth * dpr) / viewport.width;

                            const scaledViewport = page.getViewport({ scale });
                            const canvas = document.createElement("canvas");
                            canvas.width = scaledViewport.width;
                            canvas.height = scaledViewport.height;

                            const ctx = canvas.getContext("2d");
                            ctx.fillStyle = "#ffffff";
                            ctx.fillRect(0, 0, canvas.width, canvas.height);

                            await page.render({
                                canvasContext: ctx,
                                viewport: scaledViewport,
                                intent: "print",
                            }).promise;

                            const thumbnailUrl = canvas.toDataURL(
                                "image/webp",
                                1.0
                            );

                            canvas.width = canvas.height = 0;

                            setPageThumbnails((prev) => ({
                                ...prev,
                                [pageNum]: thumbnailUrl,
                            }));

                            // Update progress
                            const progress =
                                60 + ((index + 1) / totalPageCount) * 35;
                            setLoadingProgress(Math.round(progress));

                            return thumbnailUrl;
                        } catch (error) {
                            console.error(
                                `Error generating thumbnail for page ${pageNum}:`,
                                error
                            );
                            return null;
                        }
                    })();
                });

                await Promise.all(thumbnailPromises);

                // Step 4: Set final state
                setLoadingProgress(100);
                setPagesLoaded(totalPageCount);

                // Step 5: Calculate elapsed time
                const elapsedSeconds = Math.floor(
                    (Date.now() - startTime) / 1000
                );
                setElapsedTime(elapsedSeconds);

                // Step 6: Wait exactly 2 seconds
                console.log("All loading complete. Waiting 2 seconds...");
                await new Promise((resolve) => setTimeout(resolve, 3000));

                // Step 7: Hide loading screen
                setIsLoading(false);
                console.log("Loading screen hidden.");
            } catch (error) {
                console.error("Error loading PDF:", error);

                // Show 100% for 2 seconds even on error
                setLoadingProgress(100);

                const elapsedSeconds = Math.floor(
                    (Date.now() - startTime) / 1000
                );
                setElapsedTime(elapsedSeconds);

                await new Promise((resolve) => setTimeout(resolve, 3000));
                setIsLoading(false);
            }
        },
        [zoom]
    );

    const renderPage = useCallback(async (page, pageNum, scale) => {
        const canvas = canvasRefs.current[pageNum];
        if (!canvas) {
            console.warn(`Canvas not found for page ${pageNum}`);
            return;
        }

        try {
            const viewport = page.getViewport({ scale });
            const ctx = canvas.getContext("2d");

            // Set canvas dimensions
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            // Update SVG dimensions
            const svg = svgRefs.current[pageNum];
            if (svg) {
                svg.setAttribute("width", viewport.width);
                svg.setAttribute("height", viewport.height);
            }

            // Update container dimensions
            const container = containerRefs.current[pageNum];
            if (container) {
                container.style.width = `${viewport.width}px`;
                container.style.height = `${viewport.height}px`;
            }

            // Render PDF content
            await page.render({ canvasContext: ctx, viewport }).promise;
            return true;
        } catch (error) {
            console.error(`Error rendering page ${pageNum}:`, error);
            return false;
        }
    }, []);

    useEffect(() => {
        if (pdf && !isLoading) {
            const reRenderPages = async () => {
                for (let i = 1; i <= pdf.numPages; i++) {
                    try {
                        const page = await pdf.getPage(i);
                        await renderPage(page, i, BASE_SCALE * zoom);
                    } catch (error) {
                        console.error(`Error re-rendering page ${i}:`, error);
                    }
                }
            };
            reRenderPages();
        }
    }, [zoom, pdf, isLoading, renderPage]);

    // You can remove this useEffect since we're calling generateThumbnails directly
    // useEffect(() => {
    //     if (pdf && totalPages > 0 && !thumbnailsGenerated) {
    //         generateThumbnails(pdf);
    //     }
    // }, [pdf, totalPages, thumbnailsGenerated]);

    // Add toggle function
    const toggleLeftSidebar = () => {
        setShowLeftSidebar(!showLeftSidebar);
    };

    // Add keyboard shortcut
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.ctrlKey && e.key === "b") {
                e.preventDefault();
                toggleLeftSidebar();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [showLeftSidebar]);

    const addToHistory = useCallback();
    // (newShapes) => {
    //     const newHistory = history.slice(0, historyIndex + 1);
    //     newHistory.push(JSON.parse(JSON.stringify(newShapes)));
    //     setHistory(newHistory);
    //     setHistoryIndex(newHistory.length - 1);
    // },
    // [history, historyIndex]

    const processPage = async (pdfDoc, pageNum) => {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: scale * (zoomLevel / 100) });

        setPageData((prev) => ({
            ...prev,
            [pageNum]: { viewport, page },
        }));

        await renderCanvas(page, pageNum, viewport);
        await extractText(page, pageNum, viewport);
        await generatePagePreview(page, pageNum);
    };

    const renderCanvas = async (page, pageNum, viewport) => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
            canvasContext: ctx,
            viewport: viewport,
        }).promise;

        canvasRefs.current[pageNum] = canvas;
    };

    const generatePagePreview = async (page, pageNum) => {
        const previewCanvas = document.createElement("canvas");
        const previewCtx = previewCanvas.getContext("2d");

        const previewViewport = page.getViewport({ scale: previewScale });
        previewCanvas.width = previewViewport.width;
        previewCanvas.height = previewViewport.height;

        await page.render({
            canvasContext: previewCtx,
            viewport: previewViewport,
        }).promise;

        setPagePreviews((prev) => ({
            ...prev,
            [pageNum]: previewCanvas.toDataURL(),
        }));
    };

    const extractText = async (page, pageNum, viewport) => {
        try {
            const textContent = await page.getTextContent();
            const textItems = textContent.items.map((item) => ({
                x: item.transform[4],
                y: viewport.height - item.transform[5],
                width: item.width,
                height: item.height,
                text: item.str,
                page: pageNum,
            }));

            setTextDivs((prev) => ({
                ...prev,
                [pageNum]: textItems,
            }));
        } catch (error) {
            console.error("Error extracting text:", error);
        }
    };

    const getAntIconSVGPath = (iconType) => {
        const iconPaths = {
            [NoteTypes.NOTE]:
                "M14.046 2.242l-4.148-.01h-.002c-4.374 0-7.8 3.427-7.8 7.802 0 4.098 3.186 7.206 7.465 7.37v3.828c0 .108.044.286.12.403.142.225.384.347.632.347.138 0 .277-.038.402-.118.264-.168 6.473-4.14 8.088-5.506 1.902-1.61 3.04-3.97 3.043-6.312v-.017c-.006-4.367-3.43-7.787-7.8-7.788zm3.787 12.972c-1.134.96-4.862 3.405-6.772 4.643V16.67c0-.414-.335-.75-.75-.75h-.396c-3.66 0-6.318-2.476-6.318-5.886 0-3.535 2.783-6.302 6.3-6.302l4.147.01h.002c3.532 0 6.3 2.766 6.302 6.296-.003 1.91-.942 3.844-2.514 5.176z",
            [NoteTypes.COMMENT]:
                "M18.363 8.464l1.433 1.431-12.67 12.669-7.125 1.436 1.439-7.127 12.665-12.668 1.431 1.431-12.255 12.224-.726 3.584 3.584-.723 12.224-12.257zm3.604-3.604l-1.431-1.433-1.434 1.433 1.434 1.431 1.431-1.431z",
            [NoteTypes.HIGHLIGHT]:
                "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm4.59-12.42L10 14.17l-2.59-2.58L6 13l4 4 8-8z",
            [NoteTypes.QUESTION]:
                "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z",
            [NoteTypes.IDEA]:
                "M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z",
            [NoteTypes.TODO]:
                "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z",
            [NoteTypes.IMPORTANT]:
                "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z",
        };

        return iconPaths[iconType] || iconPaths[NoteTypes.NOTE];
    };

    const getMousePosition = (e, pageNum) => {
        const pageContainer = pageRefs.current[pageNum];
        if (!pageContainer) return null;

        const rect = pageContainer.getBoundingClientRect();
        const canvas = canvasRefs.current[pageNum];
        if (!canvas) return null;

        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        let x = (e.clientX - rect.left) * scaleX;
        let y = (e.clientY - rect.top) * scaleY;

        if (settings.snapToGrid && showGrid) {
            const gridSize = settings.gridSize;
            x = Math.round(x / gridSize) * gridSize;
            y = Math.round(y / gridSize) * gridSize;
        }

        return { x, y };
    };

    const handleShapeStart = (pos, pageNum) => {
        setDrawing({
            type: tool,
            x1: pos.x,
            y1: pos.y,
            x2: pos.x,
            y2: pos.y,
            color:
                tool === TOOL_TYPES.LINE || tool === TOOL_TYPES.ARROW
                    ? settings.lineColor
                    : settings.shapeColor,
            strokeWidth: settings.strokeWidth,
            page: pageNum,
            layer: activeLayer,
            collaborator: 1,
        });
    };

    const handleShapeMove = (pos) => {
        if (drawing) {
            setDrawing((prev) => ({
                ...prev,
                x2: pos.x,
                y2: pos.y,
            }));
        }
    };

    const highlightNewShape = (shapeId) => {
        setSelectedShapeId(shapeId);
        setSelectedShapes([shapeId]);

        setTimeout(() => {}, 1000);
    };

    const handleShapeEnd = () => {
        if (!drawing) return;

        const shape = {
            ...drawing,
            id: generateId(),
            timestamp: new Date().toISOString(),
        };

        setShapes((prev) => {
            const newShapes = [...prev, shape];
            addToHistory(newShapes);
            return newShapes;
        });

        setDrawing(null);
        highlightNewShape(shape.id);
        message.success(`${tool} added`);
    };

    const handleShapeSelect = (shapeId, e) => {
        if (e) e.stopPropagation();

        if (tool === Tools.SELECT) {
            setSelectedItem(shapeId);
            setSelectedItemType("shape");
            setSelectedShapeId(shapeId);
            setSelectedShapes([shapeId]);

            if (e && e.shiftKey) {
                setSelectedShapes((prev) =>
                    prev.includes(shapeId)
                        ? prev.filter((id) => id !== shapeId)
                        : [...prev, shapeId]
                );
            }
        }
    };

    const handleShapeDragStart = (shapeId, e) => {
        if (tool !== Tools.SELECT) return;

        const shape = shapes.find((s) => s.id === shapeId);
        if (!shape) return;

        const pos = getMousePosition(e, shape.page || currentPage);
        if (!pos) return;

        setDraggedShape(shapeId);
        setDragStart(pos);
        setIsDragging(true);

        const shouldDuplicate = e.altKey || e.ctrlKey;
        setShouldDuplicate(shouldDuplicate);

        if (!selectedShapes.includes(shapeId)) {
            setSelectedShapes([shapeId]);
            setSelectedItem(shapeId);
            setSelectedItemType("shape");
        }

        e.stopPropagation();
    };

    const handleShapeDrag = (e) => {
        if (!draggedShape || !isDragging) return;

        const shape = shapes.find((s) => s.id === draggedShape);
        if (!shape) return;

        const pos = getMousePosition(e, shape.page || currentPage);
        if (!pos) return;

        const dx = pos.x - dragStart.x;
        const dy = pos.y - dragStart.y;

        if (shouldDuplicate) {
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
                const newShape = duplicateAndMoveShape(draggedShape, dx, dy);
                if (newShape) {
                    setShapes((prev) => [...prev, newShape]);
                    setSelectedShapes([newShape.id]);
                    setSelectedItem(newShape.id);
                    setDraggedShape(newShape.id);
                    setDragStart(pos);
                    message.success("New shape created");
                }
            }
        } else {
            setShapes((prev) =>
                prev.map((s) => {
                    if (s.id === draggedShape) {
                        switch (s.type) {
                            case "rectangle":
                            case "line":
                            case "arrow":
                            case "circle":
                                return {
                                    ...s,
                                    x1: s.x1 + dx,
                                    y1: s.y1 + dy,
                                    x2: s.x2 + dx,
                                    y2: s.y2 + dy,
                                };

                            case "highlight":
                                if (s.rect) {
                                    return {
                                        ...s,
                                        rect: {
                                            ...s.rect,
                                            x: s.rect.x + dx,
                                            y: s.rect.y + dy,
                                        },
                                    };
                                }
                                return s;

                            case "freehand":
                                if (s.points) {
                                    return {
                                        ...s,
                                        points: s.points.map((point) => ({
                                            x: point.x + dx,
                                            y: point.y + dy,
                                        })),
                                    };
                                }
                                return s;

                            default:
                                return s;
                        }
                    }
                    return s;
                })
            );
            setDragStart(pos);
        }
    };

    const duplicateAndMoveShape = (shapeId, dx, dy) => {
        const originalShape = shapes.find((s) => s.id === shapeId);
        if (!originalShape) return null;

        const newShape = {
            ...originalShape,
            id: generateId(),
            x1: originalShape.x1 + dx,
            y1: originalShape.y1 + dy,
            x2: originalShape.x2 + dx,
            y2: originalShape.y2 + dy,
            timestamp: new Date().toISOString(),
        };

        if (originalShape.type === "highlight" && originalShape.rect) {
            newShape.rect = {
                ...originalShape.rect,
                x: originalShape.rect.x + dx,
                y: originalShape.rect.y + dy,
            };
        }

        if (originalShape.type === "freehand" && originalShape.points) {
            newShape.points = originalShape.points.map((p) => ({
                x: p.x + dx,
                y: p.y + dy,
            }));
        }

        return newShape;
    };

    const handleShapeDragEnd = () => {
        if (draggedShape && isDragging) {
            addToHistory(shapes);
        }
        setDraggedShape(null);
        setIsDragging(false);
    };

    const handleResizeStart = (shapeId, handleType, e) => {
        if (tool !== Tools.SELECT) return;

        e.stopPropagation();
        const shape = shapes.find((s) => s.id === shapeId);
        if (!shape) return;

        const pos = getMousePosition(e, shape.page || currentPage);
        if (!pos) return;

        setResizingShape(shapeId);
        setResizeHandle(handleType);
        setDragStart(pos);

        if (!selectedShapes.includes(shapeId)) {
            setSelectedShapes([shapeId]);
        }
    };

    const handleResizeEnd = () => {
        if (resizingShape) {
            addToHistory(shapes);
        }
        setResizingShape(null);
        setResizeHandle(null);
    };

    const handleMouseDown = (e, pageNum) => {
        e.preventDefault();
        e.stopPropagation();

        const pos = getMousePosition(e, pageNum);
        if (!pos) return;

        setActivePage(pageNum);

        switch (tool) {
            case Tools.SELECT:
                const clickedShape = shapes.find(
                    (shape) =>
                        shape.page === pageNum && isPointInShape(pos, shape)
                );

                if (clickedShape) {
                    handleShapeSelect(clickedShape.id, e);
                } else {
                    setIsSelecting(true);
                    setSelection({
                        startX: pos.x,
                        startY: pos.y,
                        endX: pos.x,
                        endY: pos.y,
                        page: pageNum,
                    });
                    setSelectedShapes([]);
                }
                break;

            case Tools.FREEHAND:
                handleFreehandStart(pos, pageNum);
                break;

            case Tools.PEN:
            case Tools.HIGHLIGHTER:
                handleDrawingStart(pos, pageNum);
                break;

            case Tools.LINE:
            case Tools.ARROW:
            case Tools.CIRCLE:
            case Tools.RECTANGLE:
                handleShapeStart(pos, pageNum);
                break;

            case Tools.ERASER:
                handleEraserStart(pos, pageNum);
                break;

            case Tools.NOTE:
                handleNoteStart(pos, pageNum);
                break;
        }
    };

    const handleFreehandStart = (pos, pageNum) => {
        setIsDrawingFreehand(true);
        const newShape = {
            id: generateId(),
            type: "freehand",
            points: [pos],
            stroke: strokeColor,
            strokeWidth: strokeWidth,
            fill: "none",
            page: pageNum,
            timestamp: new Date().toISOString(),
        };
        setShapes((prev) => [...prev, newShape]);
        setCurrentStroke(newShape);
        setFreehandPoints([pos]);
    };

    const handleFreehandMove = (pos) => {
        if (!isDrawingFreehand || !currentStroke) return;

        setFreehandPoints((prev) => [...prev, pos]);

        const updatedStroke = {
            ...currentStroke,
            points: [...freehandPoints, pos],
        };

        setShapes((prev) =>
            prev.map((shape) =>
                shape.id === currentStroke.id ? updatedStroke : shape
            )
        );

        setCurrentStroke(updatedStroke);
    };

    const handleDrawingStart = (pos, pageNum) => {
        setIsDrawing(true);
        const newStroke = {
            id: `drawing_${Date.now()}`,
            type: tool,
            points: [pos],
            stroke: strokeColor,
            strokeWidth:
                tool === Tools.HIGHLIGHTER ? strokeWidth * 3 : strokeWidth,
            opacity: tool === Tools.HIGHLIGHTER ? 0.3 : 1,
            fill: "none",
            page: pageNum,
            timestamp: new Date().toISOString(),
        };
        setCurrentStroke(newStroke);
        setShapes((prev) => [...prev, newStroke]);
    };

    const handleDrawingMove = (pos) => {
        if (!isDrawing || !currentStroke) return;

        const updatedStroke = {
            ...currentStroke,
            points: [...currentStroke.points, pos],
        };
        setCurrentStroke(updatedStroke);

        setShapes((prev) =>
            prev.map((shape) =>
                shape.id === currentStroke.id ? updatedStroke : shape
            )
        );
    };

    const handleDrawingEnd = () => {
        if (!isDrawing || !currentStroke) {
            setIsDrawing(false);
            setCurrentStroke(null);
            return;
        }
        if (currentStroke.points.length < 2) {
            setShapes((prev) =>
                prev.filter((shape) => shape.id !== currentStroke.id)
            );
        } else {
            addToHistory(shapes);
            message.success(
                `${tool === Tools.PEN ? "Pen" : "Highlighter"} stroke added`
            );
        }
        setIsDrawing(false);
        setCurrentStroke(null);
    };

    const handleMouseMove = (e, pageNum) => {
        if (!activePage || activePage !== pageNum) return;

        const pos = getMousePosition(e, pageNum);
        if (!pos) return;

        switch (tool) {
            case Tools.SELECT:
                if (isDragging && draggedShape) {
                    handleShapeDrag(e);
                } else if (resizingShape && resizeHandle) {
                    handleResize(e);
                } else if (isSelecting && selection) {
                    setSelection((prev) => ({
                        ...prev,
                        endX: pos.x,
                        endY: pos.y,
                    }));
                }
                break;

            case Tools.FREEHAND:
                handleFreehandMove(pos);
                break;

            case Tools.PEN:
            case Tools.HIGHLIGHTER:
                handleDrawingMove(pos);
                break;

            case Tools.LINE:
            case Tools.ARROW:
            case Tools.CIRCLE:
            case Tools.RECTANGLE:
                handleShapeMove(pos);
                break;

            case Tools.ERASER:
                handleEraserMove(pos);
                break;
        }
    };

    const handleMouseUp = (e, pageNum) => {
        if (!activePage || activePage !== pageNum) return;

        const pos = getMousePosition(e, pageNum);
        if (!pos) return;

        switch (tool) {
            case Tools.SELECT:
                if (isDragging) {
                    handleShapeDragEnd();
                } else if (resizingShape) {
                    handleResizeEnd();
                } else if (isSelecting) {
                    handleSelectionEnd(pos);
                }
                break;

            case Tools.FREEHAND:
                handleFreehandEnd();
                break;

            case Tools.PEN:
            case Tools.HIGHLIGHTER:
                handleDrawingEnd();
                break;

            case Tools.LINE:
            case Tools.ARROW:
            case Tools.CIRCLE:
            case Tools.RECTANGLE:
                handleShapeEnd();
                break;

            case Tools.ERASER:
                handleEraserEnd();
                break;
        }

        setIsDragging(false);
        setIsSelecting(false);
    };

    const isPointInShape = (point, shape) => {
        const tolerance = 8;

        switch (shape.type) {
            case "rectangle":
                const rectX = Math.min(shape.x1, shape.x2);
                const rectY = Math.min(shape.y1, shape.y2);
                const rectWidth = Math.abs(shape.x2 - shape.x1);
                const rectHeight = Math.abs(shape.y2 - shape.y1);
                return (
                    point.x >= rectX - tolerance &&
                    point.x <= rectX + rectWidth + tolerance &&
                    point.y >= rectY - tolerance &&
                    point.y <= rectY + rectHeight + tolerance
                );

            case "circle":
                const centerX = (shape.x1 + shape.x2) / 2;
                const centerY = (shape.y1 + shape.y2) / 2;
                const radius = Math.abs(shape.x2 - shape.x1) / 2;
                const distance = Math.sqrt(
                    Math.pow(point.x - centerX, 2) +
                        Math.pow(point.y - centerY, 2)
                );
                return distance <= radius + tolerance;

            case "line":
            case "arrow":
                const lineLength = Math.sqrt(
                    Math.pow(shape.x2 - shape.x1, 2) +
                        Math.pow(shape.y2 - shape.y1, 2)
                );

                if (lineLength === 0) return false;

                const dot =
                    ((point.x - shape.x1) * (shape.x2 - shape.x1) +
                        (point.y - shape.y1) * (shape.y2 - shape.y1)) /
                    (lineLength * lineLength);

                const closestX = shape.x1 + dot * (shape.x2 - shape.x1);
                const closestY = shape.y1 + dot * (shape.y2 - shape.y1);
                const onSegment = dot >= 0 && dot <= 1;
                const distanceToLine = Math.sqrt(
                    Math.pow(point.x - closestX, 2) +
                        Math.pow(point.y - closestY, 2)
                );

                return onSegment && distanceToLine <= tolerance;

            default:
                return false;
        }
    };

    const handleSelectionEnd = (pos) => {
        if (isSelecting && selection) {
            const rect = {
                left: Math.min(selection.startX, selection.endX),
                top: Math.min(selection.startY, selection.endY),
                right: Math.max(selection.startX, selection.endX),
                bottom: Math.max(selection.startY, selection.endY),
            };

            const selectedIds = shapes
                .filter((shape) => shape.page === selection.page)
                .filter((shape) => isShapeInSelection(shape, rect))
                .map((shape) => shape.id);

            setSelectedShapes(selectedIds);
            setIsSelecting(false);
            setSelection(null);

            if (selectedIds.length > 0) {
                setSelectedItem(selectedIds[0]);
                setSelectedItemType("shape");
            }
        }
    };

    const isShapeInSelection = (shape, selectionRect) => {
        switch (shape.type) {
            case "rectangle":
                const rectX = Math.min(shape.x1, shape.x2);
                const rectY = Math.min(shape.y1, shape.y2);
                const rectWidth = Math.abs(shape.x2 - shape.x1);
                const rectHeight = Math.abs(shape.y2 - shape.y1);
                return (
                    rectX >= selectionRect.left &&
                    rectX + rectWidth <= selectionRect.right &&
                    rectY >= selectionRect.top &&
                    rectY + rectHeight <= selectionRect.bottom
                );

            case "circle":
                const centerX = (shape.x1 + shape.x2) / 2;
                const centerY = (shape.y1 + shape.y2) / 2;
                const radius = Math.abs(shape.x2 - shape.x1) / 2;
                return (
                    centerX - radius >= selectionRect.left &&
                    centerX + radius <= selectionRect.right &&
                    centerY - radius >= selectionRect.top &&
                    centerY + radius <= selectionRect.bottom
                );

            case "line":
            case "arrow":
                return (
                    shape.x1 >= selectionRect.left &&
                    shape.x1 <= selectionRect.right &&
                    shape.y1 >= selectionRect.top &&
                    shape.y1 <= selectionRect.bottom &&
                    shape.x2 >= selectionRect.left &&
                    shape.x2 <= selectionRect.right &&
                    shape.y2 >= selectionRect.top &&
                    shape.y2 <= selectionRect.bottom
                );

            default:
                return false;
        }
    };

    const deleteSelectedShapes = () => {
        if (selectedShapes.length === 0) return;

        const shapesToDelete = shapes.filter((shape) =>
            selectedShapes.includes(shape.id)
        );

        saveToHistory("delete_shapes", {
            shapes: shapesToDelete,
            page: currentPage,
        });

        setShapes((prev) =>
            prev.filter((shape) => !selectedShapes.includes(shape.id))
        );
        setSelectedShapes([]);
        setSelectedItem(null);
        setSelectedItemType(null);

        message.success(`Deleted ${selectedShapes.length} shape(s)`);
    };

    const duplicateSelectedShapes = () => {
        if (selectedShapes.length === 0) return;

        const newShapes = [];
        const offset = 20;

        selectedShapes.forEach((shapeId) => {
            const originalShape = shapes.find((s) => s.id === shapeId);
            if (originalShape) {
                const newShape = {
                    ...originalShape,
                    id: generateId(),
                    x1: originalShape.x1 + offset,
                    y1: originalShape.y1 + offset,
                    x2: originalShape.x2 + offset,
                    y2: originalShape.y2 + offset,
                    timestamp: new Date().toISOString(),
                };

                if (originalShape.type === "highlight" && originalShape.rect) {
                    newShape.rect = {
                        ...originalShape.rect,
                        x: originalShape.rect.x + offset,
                        y: originalShape.rect.y + offset,
                    };
                }

                newShapes.push(newShape);
            }
        });

        setShapes((prev) => [...prev, ...newShapes]);
        setSelectedShapes(newShapes.map((s) => s.id));

        if (newShapes.length > 0) {
            setSelectedItem(newShapes[0].id);
            setSelectedItemType("shape");
        }

        message.success(`Duplicated ${selectedShapes.length} shape(s)`);
    };

    const getShapeBoundingBox = (shape) => {
        switch (shape.type) {
            case "rectangle":
                return {
                    x: Math.min(shape.x1, shape.x2),
                    y: Math.min(shape.y1, shape.y2),
                    width: Math.abs(shape.x2 - shape.x1),
                    height: Math.abs(shape.y2 - shape.y1),
                };
            case "circle":
                const radius = Math.abs(shape.x2 - shape.x1) / 2;
                const centerX = (shape.x1 + shape.x2) / 2;
                const centerY = (shape.y1 + shape.y2) / 2;
                return {
                    x: centerX - radius,
                    y: centerY - radius,
                    width: radius * 2,
                    height: radius * 2,
                };
            case "line":
            case "arrow":
                return {
                    x: Math.min(shape.x1, shape.x2),
                    y: Math.min(shape.y1, shape.y2),
                    width: Math.abs(shape.x2 - shape.x1),
                    height: Math.abs(shape.y2 - shape.y1),
                };
            case "highlight":
                return shape.rect;
            default:
                return null;
        }
    };

    const getResizeHandlePosition = (bbox, handleType) => {
        switch (handleType) {
            case "nw":
                return { x: bbox.x, y: bbox.y };
            case "ne":
                return { x: bbox.x + bbox.width, y: bbox.y };
            case "sw":
                return { x: bbox.x, y: bbox.y + bbox.height };
            case "se":
                return { x: bbox.x + bbox.width, y: bbox.y + bbox.height };
            case "n":
                return { x: bbox.x + bbox.width / 2, y: bbox.y };
            case "s":
                return { x: bbox.x + bbox.width / 2, y: bbox.y + bbox.height };
            case "e":
                return { x: bbox.x + bbox.width, y: bbox.y + bbox.height / 2 };
            case "w":
                return { x: bbox.x, y: bbox.y + bbox.height / 2 };
            default:
                return { x: 0, y: 0 };
        }
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Delete" && selectedShapes.length > 0) {
                deleteSelectedShapes();
            }

            if (e.ctrlKey && e.key === "d" && selectedShapes.length > 0) {
                e.preventDefault();
                duplicateSelectedShapes();
            }

            if (e.key === "Escape" && selectedShapes.length > 0) {
                setSelectedShapes([]);
                setSelectedItem(null);
                setSelectedItemType(null);
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [selectedShapes, shapes]);

    const enterFullscreen = () => {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else if (elem.mozRequestFullScreen) {
            elem.mozRequestFullScreen();
        } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
        } else if (elem.msRequestFullscreen) {
            elem.msRequestFullscreen();
        }
        setFullscreen(true);
    };

    const exitFullscreen = () => {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
        setFullscreen(false);
    };

    const undo = () => {};

    const redo = () => {};

    const redrawAll = (pageNum) => {};

    const drawFreehandShape = (ctx, shape) => {};

    const toggleAllNotes = () => {};

    const updateShapeNote = (noteId, updates) => {};

    const deleteNote = (noteId) => {};

    const changeNoteColor = (id, color) => {};

    const changeNoteType = (id, type) => {};

    const toggleNoteFavorite = (id, favorite) => {};

    const moveNote = (dragIndex, hoverIndex) => {};

    const getCursor = () => {
        // If shapes are selected and we're in select mode
        if (tool === SHAPE_TYPES.SELECT && SHAPE_TYPES.length > 0) {
            if (isDragging || resizingShape) {
                return "move-cursor";
            }
            return "move-cursor";
        }

        // If actively resizing
        if (resizingShape) return "move-cursor";

        // Custom cursor icons based on tool
        switch (tool) {
            case SHAPE_TYPES.SELECT:
                return "select-cursor";
            case SHAPE_TYPES.PEN:
            case SHAPE_TYPES.CIRCLE:
            case SHAPE_TYPES.ARROW:
            case SHAPE_TYPES.LINE:
            case SHAPE_TYPES.FREEHAND:
                // Change cursor color based on strokeColor
                return createPenCursor(strokeColor);
            // case Tools.HIGHLIGHTER:
            //     return createHighlighterCursor(strokeColor);
            // case Tools.LINE:
            //     return createLineCursor(strokeColor);
            // case Tools.CIRCLE:
            //     return createCircleCursor(strokeColor);
            case SHAPE_TYPES.RECTANGLE:
                return createRectangleCursor(strokeColor);
            // case Tools.ARROW:
            //     return createArrowCursor(strokeColor);
            case SHAPE_TYPES.ERASER:
                return "eraser-cursor";
            default:
                return "default-cursor";
        }
    };

    // Helper functions to create colored cursors
    const createPenCursor = (color) => {
        // const hexColor = color.replace("#", "%23");
        // return `pen-cursor-${color.replace("#", "")}`;
        return "pen-cursor";
    };

    const createRectangleCursor = (color) => {
        const hexColor = color.replace("#", "%23");
        return `rectangle-cursor-${color.replace("#", "")}`;
    };

    const createArrowCursor = (color) => {
        const hexColor = color.replace("#", "%23");
        return `arrow-cursor-${color.replace("#", "")}`;
    };

    const handleEraserStart = (pos, pageNum) => {};

    const handleEraserMove = (pos) => {};

    const handleEraserEnd = () => {
        addToHistory(shapes);
    };

    const optimizePoints = (points) => {
        if (points.length < 3) return points;

        const optimized = [points[0]];
        for (let i = 1; i < points.length - 1; i++) {
            const prev = points[i - 1];
            const current = points[i];
            const next = points[i + 1];

            const distancePrev = Math.sqrt(
                Math.pow(current.x - prev.x, 2) +
                    Math.pow(current.y - prev.y, 2)
            );
            const distanceNext = Math.sqrt(
                Math.pow(next.x - current.x, 2) +
                    Math.pow(next.y - current.y, 2)
            );

            if (distancePrev > 2 || distanceNext > 2) {
                optimized.push(current);
            }
        }
        optimized.push(points[points.length - 1]);
        return optimized;
    };

    const handleFreehandEnd = () => {
        if (!isDrawingFreehand || !currentStroke) return;

        const optimizedPoints = optimizePoints(currentStroke.points);
        const optimizedStroke = {
            ...currentStroke,
            points: optimizedPoints,
        };

        setShapes((prev) =>
            prev.map((shape) =>
                shape.id === currentStroke.id ? optimizedStroke : shape
            )
        );

        if (optimizedPoints.length < 2) {
            setShapes((prev) =>
                prev.filter((shape) => shape.id !== currentStroke.id)
            );
        } else {
            addToHistory(shapes);
            highlightNewShape(currentStroke.id);
            message.success("Freehand drawing added");
        }

        setIsDrawingFreehand(false);
        setFreehandPoints([]);
        setCurrentStroke(null);
    };

    // Add these functions to your component

    // const handleNoteSelect = (noteId) => {
    //     setSelectedItem(noteId);
    //     setSelectedItemType("note");

    //     // Find and scroll to the note's position if it has a shape
    //     const note = (notes[currentPage] || []).find((n) => n.id === noteId);
    //     if (note && note.shapeId) {
    //         const shape = shapes.find((s) => s.id === note.shapeId);
    //         if (shape) {
    //             // You might want to add a function to scroll to/shape highlight
    //             highlightShape(note.shapeId);
    //         }
    //     }
    // };

    const handleEditNote = (note) => {
        setActiveNote(note.id);
        setNoteContent(note.content);
        setNoteColor(note.color || NoteColors[0]);
        setNoteType(note.type || NoteTypes.NOTE);
        setShowNoteModal(true);
    };

    const highlightShape = (shapeId) => {
        setSelectedShapes([shapeId]);
        setSelectedItem(shapeId);
        setSelectedItemType("shape");

        // You could add animation or scrolling logic here
        message.info("Note's associated shape highlighted");
    };

    // Update getFilteredNotes to sort properly
    const getFilteredNotes = () => {
        const currentPageNotes = notes[currentPage] || [];

        let filtered = currentPageNotes;

        // Filter by type (category filters)
        if (noteFilter !== "all") {
            if (noteFilter === "shape-notes") {
                filtered = filtered.filter((note) => note.shapeId);
            } else if (noteFilter === "regular-notes") {
                filtered = filtered.filter((note) => !note.shapeId);
            } else {
                filtered = filtered.filter((note) => note.type === noteFilter);
            }
        }

        // Sort by selected criteria (independent of filters)
        filtered = [...filtered].sort((a, b) => {
            switch (noteSort) {
                case "recent":
                    return new Date(b.timestamp) - new Date(a.timestamp);
                case "oldest":
                    return new Date(a.timestamp) - new Date(b.timestamp);
                case "favorite":
                    // Favorites first, then by recent
                    const favoriteDiff =
                        (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0);
                    if (favoriteDiff !== 0) return favoriteDiff;
                    return new Date(b.timestamp) - new Date(a.timestamp);
                case "type":
                    // Sort by type, then recent
                    const typeDiff = a.type.localeCompare(b.type);
                    if (typeDiff !== 0) return typeDiff;
                    return new Date(b.timestamp) - new Date(a.timestamp);
                default:
                    return new Date(b.timestamp) - new Date(a.timestamp);
            }
        });

        return filtered;
    };

    const handleSaveNote = () => {
        if (!activeNote || !noteContent.trim()) {
            message.warning("Please enter note content");
            return;
        }

        const oldNote = (notes[currentPage] || []).find(
            (n) => n.id === activeNote
        );
        if (!oldNote) return;

        const updatedNote = {
            ...oldNote,
            content: noteContent.trim(),
            color: noteColor,
            type: noteType,
            timestamp: new Date().toISOString(),
        };

        // Save to history for undo/redo
        saveToHistory("update_note", {
            oldNote,
            updatedNote,
        });

        // Update notes state
        setNotes((prev) => ({
            ...prev,
            [currentPage]: (prev[currentPage] || []).map((note) =>
                note.id === activeNote ? updatedNote : note
            ),
        }));

        setShowNoteModal(false);
        setActiveNote(null);
        setNoteContent("");
        message.success("Note updated successfully!");
    };

    // Also add the saveToHistory function if not exists:
    const saveToHistory = (action, data) => {};

    // Convert shapes to page-based structure
    const shapesByPage = useMemo(() => {
        const organized = {};
        shapes.forEach((shape) => {
            const page = shape.page || currentPage;
            if (!organized[page]) organized[page] = [];
            organized[page].push(shape);
        });
        return organized;
    }, [shapes, currentPage]);

    // Convert notes to page-based structure
    const notesByPage = useMemo(() => {
        const organized = {};
        Object.entries(notes).forEach(([page, pageNotes]) => {
            organized[page] = pageNotes || [];
        });
        return organized;
    }, [notes]);

    // Update handlePageChange function
    const handlePageChange = (page) => {
        setCurrentPage(page);
        // Add any other logic for page change
    };

    const totalShapes = useMemo(() => shapes.length, [shapes]);
    const totalComments = useMemo(() => comments.length, [comments]);

    // Calculate page stats
    const pageStats = useMemo(() => {
        const stats = {};
        for (let i = 1; i <= numPages; i++) {
            stats[i] = {
                shapes: shapes.filter((s) => s.page === i).length,
                comments: comments.filter((c) => {
                    const shape = shapes.find((s) => s.id === c.shapeId);
                    return shape && shape.page === i;
                }).length,
            };
        }
        return stats;
    }, [shapes, comments, numPages]);

    const getNormalizedPoint = useCallback(
        (e, page) => {
            const svg = svgRefs.current[page];
            if (!svg) return { x: 0, y: 0 };

            const rect = svg.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const currentScale = BASE_SCALE * zoom;
            return {
                x: x / currentScale,
                y: y / currentScale,
            };
        },
        [zoom]
    );

    const getDisplayPoint = useCallback(
        (normalizedPoint) => {
            const currentScale = BASE_SCALE * zoom;
            return {
                x: normalizedPoint.x * currentScale,
                y: normalizedPoint.y * currentScale,
            };
        },
        [zoom]
    );

    const startDrawing = useCallback(
        (e, page) => {
            if (isLoading || tool === SHAPE_TYPES.SELECT) return;

            e.preventDefault();
            setIsDrawing(true);
            const normalizedPoint = getNormalizedPoint(e, page);

            let strokeColor = lineColor;
            if (tool === SHAPE_TYPES.CIRCLE) strokeColor = circleColor;
            if (tool === SHAPE_TYPES.RECTANGLE) strokeColor = rectangleColor;

            const newDrawing = {
                type: tool,
                normalized: {
                    x1: normalizedPoint.x,
                    y1: normalizedPoint.y,
                    x2: normalizedPoint.x,
                    y2: normalizedPoint.y,
                },
                stroke: strokeColor,
                strokeWidth: strokeWidth,
                strokeDasharray:
                    LINE_STYLES.find((s) => s.value === lineStyle)?.dasharray ||
                    "none",
                page,
                id: "drawing_" + Date.now(),
            };

            setDrawing(newDrawing);
            setSelectedShapeId(null); // Clear selection when starting new drawing
        },
        [
            isLoading,
            getNormalizedPoint,
            tool,
            lineColor,
            circleColor,
            rectangleColor,
            strokeWidth,
            lineStyle,
        ]
    );

    const draw = useCallback(
        (e, page) => {
            if (!drawing || drawing.page !== page || !isDrawing) return;

            const normalizedPoint = getNormalizedPoint(e, page);

            setDrawing((prev) => ({
                ...prev,
                normalized: {
                    ...prev.normalized,
                    x2: normalizedPoint.x,
                    y2: normalizedPoint.y,
                },
            }));
        },
        [drawing, getNormalizedPoint, isDrawing]
    );

    /// final shapes value
    const finishDrawing = useCallback(
        (e, page) => {
            if (!drawing || drawing.page !== page || !isDrawing) return;

            setIsDrawing(false);

            // Don't create tiny shapes
            const display1 = getDisplayPoint({
                x: drawing.normalized.x1,
                y: drawing.normalized.y1,
            });
            const display2 = getDisplayPoint({
                x: drawing.normalized.x2,
                y: drawing.normalized.y2,
            });
            const distance = Math.sqrt(
                Math.pow(display2.x - display1.x, 2) +
                    Math.pow(display2.y - display1.y, 2)
            );

            if (distance < 5) {
                setDrawing(null);
                return;
            }

            const newShape = {
                ...drawing,
                id: generateId(),
                normalized: { ...drawing.normalized },
            };

            // Update shapes with history
            const newShapes = [...shapes, newShape];
            setShapes(newShapes);
            setSelectedShapeId(newShape.id); // Select the newly created shape
            history.push({ shapes: newShapes, comments });

            setDrawing(null);
        },
        [
            drawing,
            shapes,
            comments,
            history,
            generateId,
            getDisplayPoint,
            isDrawing,
        ]
    );

    // Start dragging a shape
    const startDragging = useCallback(
        (e, shape) => {
            e.stopPropagation();
            setIsDragging(true);
            setSelectedShapeId(shape.id);

            const normalizedPoint = getNormalizedPoint(e, shape.page);

            // Calculate the offset from the shape's center/bounding box
            const bounds = getNormalizedBounds(shape);
            const offsetX = normalizedPoint.x - bounds.x;
            const offsetY = normalizedPoint.y - bounds.y;

            setDragOffset({ x: offsetX, y: offsetY });
            setActiveTransform({
                x: bounds.x,
                y: bounds.y,
                width: bounds.width,
                height: bounds.height,
            });
        },
        [getNormalizedPoint]
    );

    // Get normalized bounds for dragging calculations
    const getNormalizedBounds = useCallback((shape) => {
        if (shape.type === SHAPE_TYPES.LINE) {
            const x = Math.min(shape.normalized.x1, shape.normalized.x2);
            const y = Math.min(shape.normalized.y1, shape.normalized.y2);
            const width = Math.abs(shape.normalized.x2 - shape.normalized.x1);
            const height = Math.abs(shape.normalized.y2 - shape.normalized.y1);
            return { x, y, width, height };
        } else if (shape.type === SHAPE_TYPES.CIRCLE) {
            const cx = (shape.normalized.x1 + shape.normalized.x2) / 2;
            const cy = (shape.normalized.y1 + shape.normalized.y2) / 2;
            const r =
                Math.sqrt(
                    Math.pow(shape.normalized.x2 - shape.normalized.x1, 2) +
                        Math.pow(shape.normalized.y2 - shape.normalized.y1, 2)
                ) / 2;
            return { x: cx - r, y: cy - r, width: r * 2, height: r * 2 };
        } else if (shape.type === SHAPE_TYPES.RECTANGLE) {
            const x = Math.min(shape.normalized.x1, shape.normalized.x2);
            const y = Math.min(shape.normalized.y1, shape.normalized.y2);
            const width = Math.abs(shape.normalized.x2 - shape.normalized.x1);
            const height = Math.abs(shape.normalized.y2 - shape.normalized.y1);
            return { x, y, width, height };
        }
        return { x: 0, y: 0, width: 0, height: 0 };
    }, []);

    // Handle dragging
    const handleDrag = useCallback(
        (e, page) => {
            if (!isDragging || !selectedShapeId) return;

            const normalizedPoint = getNormalizedPoint(e, page);
            const shape = shapes.find((s) => s.id === selectedShapeId);
            if (!shape) return;

            // Calculate new position
            const newX = normalizedPoint.x - dragOffset.x;
            const newY = normalizedPoint.y - dragOffset.y;
            const { width, height } = activeTransform;

            let newNormalized = { ...shape.normalized };

            if (shape.type === SHAPE_TYPES.LINE) {
                const dx = newX - activeTransform.x;
                const dy = newY - activeTransform.y;
                newNormalized.x1 += dx;
                newNormalized.y1 += dy;
                newNormalized.x2 += dx;
                newNormalized.y2 += dy;
            } else if (shape.type === SHAPE_TYPES.CIRCLE) {
                const dx = newX + width / 2 - (activeTransform.x + width / 2);
                const dy = newY + height / 2 - (activeTransform.y + height / 2);
                newNormalized.x1 += dx;
                newNormalized.y1 += dy;
                newNormalized.x2 += dx;
                newNormalized.y2 += dy;
            } else if (shape.type === SHAPE_TYPES.RECTANGLE) {
                const dx = newX - activeTransform.x;
                const dy = newY - activeTransform.y;
                newNormalized.x1 += dx;
                newNormalized.y1 += dy;
                newNormalized.x2 += dx;
                newNormalized.y2 += dy;
            }

            const updatedShapes = shapes.map((s) =>
                s.id === selectedShapeId
                    ? { ...s, normalized: newNormalized }
                    : s
            );
            setShapes(updatedShapes);

            // Update active transform for continuous dragging
            setActiveTransform((prev) => ({
                ...prev,
                x: newX,
                y: newY,
            }));
        },
        [
            isDragging,
            selectedShapeId,
            shapes,
            dragOffset,
            activeTransform,
            getNormalizedPoint,
        ]
    );

    const finishDragging = useCallback(() => {
        if (isDragging) {
            setIsDragging(false);
            setDragOffset({ x: 0, y: 0 });
            history.push({ shapes, comments });
        }
    }, [isDragging, shapes, comments, history]);

    // Resize handles functions
    const startResizing = useCallback((e, handle, shape) => {
        e.stopPropagation();
        setIsResizing(true);
        setResizeHandle(handle);
        setSelectedShapeId(shape.id);
        setActiveTransform({
            x: shape.normalized.x1,
            y: shape.normalized.y1,
            width: Math.abs(shape.normalized.x2 - shape.normalized.x1),
            height: Math.abs(shape.normalized.y2 - shape.normalized.y1),
        });
    }, []);

    const handleResize = useCallback(
        (e, page) => {
            if (!isResizing || !selectedShapeId) return;

            const normalizedPoint = getNormalizedPoint(e, page);
            const shape = shapes.find((s) => s.id === selectedShapeId);
            if (!shape) return;

            const { x, y, width, height } = activeTransform;
            let newNormalized = { ...shape.normalized };

            switch (resizeHandle) {
                case "nw":
                    newNormalized.x1 = normalizedPoint.x;
                    newNormalized.y1 = normalizedPoint.y;
                    break;
                case "ne":
                    newNormalized.x2 = normalizedPoint.x;
                    newNormalized.y1 = normalizedPoint.y;
                    break;
                case "sw":
                    newNormalized.x1 = normalizedPoint.x;
                    newNormalized.y2 = normalizedPoint.y;
                    break;
                case "se":
                    newNormalized.x2 = normalizedPoint.x;
                    newNormalized.y2 = normalizedPoint.y;
                    break;
                case "n":
                    newNormalized.y1 = normalizedPoint.y;
                    break;
                case "s":
                    newNormalized.y2 = normalizedPoint.y;
                    break;
                case "w":
                    newNormalized.x1 = normalizedPoint.x;
                    break;
                case "e":
                    newNormalized.x2 = normalizedPoint.x;
                    break;
                case "start": // For line endpoints
                    newNormalized.x1 = normalizedPoint.x;
                    newNormalized.y1 = normalizedPoint.y;
                    break;
                case "end": // For line endpoints
                    newNormalized.x2 = normalizedPoint.x;
                    newNormalized.y2 = normalizedPoint.y;
                    break;
            }

            const updatedShapes = shapes.map((s) =>
                s.id === selectedShapeId
                    ? { ...s, normalized: newNormalized }
                    : s
            );
            setShapes(updatedShapes);
        },
        [
            isResizing,
            selectedShapeId,
            shapes,
            activeTransform,
            resizeHandle,
            getNormalizedPoint,
        ]
    );

    // Shape operations with history
    const deleteSelectedShape = useCallback(() => {
        if (selectedShapeId) {
            const newShapes = shapes.filter(
                (shape) => shape.id !== selectedShapeId
            );
            const newComments = comments.filter(
                (comment) => comment.shapeId !== selectedShapeId
            );

            setShapes(newShapes);
            setComments(newComments);
            setSelectedShapeId(null);

            history.push({ shapes: newShapes, comments: newComments });
        }
    }, [selectedShapeId, shapes, comments, history]);

    const duplicateSelectedShape = useCallback(() => {
        if (selectedShapeId) {
            const shape = shapes.find((s) => s.id === selectedShapeId);
            if (shape) {
                const newShape = {
                    ...shape,
                    id: generateId(),
                    normalized: {
                        x1: shape.normalized.x1 + 20,
                        y1: shape.normalized.y1 + 20,
                        x2: shape.normalized.x2 + 20,
                        y2: shape.normalized.y2 + 20,
                    },
                };
                const newShapes = [...shapes, newShape];
                setShapes(newShapes);
                setSelectedShapeId(newShape.id);
                history.push({ shapes: newShapes, comments });
            }
        }
    }, [selectedShapeId, shapes, comments, history, generateId]);

    const finishResizing = useCallback(() => {
        if (isResizing) {
            setIsResizing(false);
            setResizeHandle(null);
            history.push({ shapes, comments });
        }
    }, [isResizing, shapes, comments, history]);

    // Zoom controls
    const handleZoom = useCallback((newZoom) => {
        const clampedZoom = Math.max(0.5, Math.min(newZoom, 5.0));
        setZoom(clampedZoom);
    }, []);

    const zoomIn = useCallback(() => {
        handleZoom(zoom + 0.25);
    }, [zoom, handleZoom]);

    const zoomOut = useCallback(() => {
        handleZoom(zoom - 0.25);
    }, [zoom, handleZoom]);

    const zoomToFit = useCallback(() => {
        if (containerRefs.current[1]?.parentElement) {
            const containerWidth =
                containerRefs.current[1].parentElement.clientWidth - 100;
            const baseWidth = 600;
            const fitZoom = containerWidth / baseWidth;
            handleZoom(Math.min(fitZoom, 2.0));
        }
    }, [handleZoom]);

    const zoomTo100 = useCallback(() => {
        handleZoom(1.0);
    }, [handleZoom]);

    // Handle click on background to deselect
    const handleBackgroundClick = useCallback(() => {
        // setSelectedShapeId(null);
    }, []);

    // Active shape bounding box and handles
    const getActiveShapeBounds = useCallback(
        (shape) => {
            const display = getShapeDisplayProps(shape);

            if (shape.type === SHAPE_TYPES.LINE) {
                // For lines, use a tighter bounding box
                const x = Math.min(display.x1, display.x2);
                const y = Math.min(display.y1, display.y2);
                const width = Math.abs(display.x2 - display.x1);
                const height = Math.abs(display.y2 - display.y1);
                return {
                    x: x - 8,
                    y: y - 8,
                    width: width + 16,
                    height: height + 16,
                };
            } else if (shape.type === SHAPE_TYPES.CIRCLE) {
                return {
                    x: display.cx - display.r - 10,
                    y: display.cy - display.r - 10,
                    width: display.r * 2 + 20,
                    height: display.r * 2 + 20,
                };
            } else if (shape.type === SHAPE_TYPES.RECTANGLE) {
                return {
                    x: display.x - 10,
                    y: display.y - 10,
                    width: display.width + 20,
                    height: display.height + 20,
                };
            }
            return { x: 0, y: 0, width: 0, height: 0 };
        },
        [getShapeDisplayProps, zoom]
    );

    // Handle shape selection with click
    const handleShapeClick = useCallback((shapeId, e) => {
        e.stopPropagation();
        setSelectedShapeId(shapeId);
    }, []);

    // Memoized calculations
    const getShapeDisplayProps = useCallback(
        (shape) => {
            const currentScale = BASE_SCALE * zoom;

            if (shape.type === SHAPE_TYPES.LINE) {
                const { x1, y1, x2, y2 } = shape.normalized;
                return {
                    x1: x1 * currentScale,
                    y1: y1 * currentScale,
                    x2: x2 * currentScale,
                    y2: y2 * currentScale,
                    strokeWidth: shape.strokeWidth,
                };
            } else if (shape.type === SHAPE_TYPES.CIRCLE) {
                const { x1, y1, x2, y2 } = shape.normalized;
                const cx = (x1 + x2) / 2;
                const cy = (y1 + y2) / 2;
                const r =
                    Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2)) / 2;
                return {
                    cx: cx * currentScale,
                    cy: cy * currentScale,
                    r: r * currentScale,
                    strokeWidth: shape.strokeWidth,
                };
            } else if (shape.type === SHAPE_TYPES.RECTANGLE) {
                const { x1, y1, x2, y2 } = shape.normalized;
                return {
                    x: Math.min(x1, x2) * currentScale,
                    y: Math.min(y1, y2) * currentScale,
                    width: Math.abs(x2 - x1) * currentScale,
                    height: Math.abs(y2 - y1) * currentScale,
                    strokeWidth: shape.strokeWidth,
                };
            }

            return {};
        },
        [zoom]
    );

    const calculateLineNotePosition = (
        display,
        offset,
        placement = "start"
    ) => {
        if (placement === "start") {
            // Always at starting point
            return {
                x: display.x1 - offset,
                y: display.y1,
            };
        } else if (placement === "end") {
            // Always at ending point
            return {
                x: display.x2 - offset,
                y: display.y2,
            };
        } else if (placement === "midpoint") {
            // At midpoint (your original logic)
            return {
                x: Math.min(display.x1, display.x2) - offset,
                y: (display.y1 + display.y2) / 2,
            };
        } else if (placement === "smart") {
            // Smart placement based on line direction
            const dx = display.x2 - display.x1;
            const dy = display.y2 - display.y1;

            if (dx >= 0) {
                // Line goes right → place at start
                return {
                    x: display.x1 - offset,
                    y: display.y1,
                };
            } else {
                // Line goes left → place at end
                return {
                    x: display.x2 + offset,
                    y: display.y2,
                };
            }
        }

        // Default to start
        return {
            x: display.x1 - offset,
            y: display.y1,
        };
    };

    // const addNoteToShape =  useCallback((shapeId, noteData) => {
    //     const newNote = {
    //         id: generateId(),
    //         shapeId,
    //         ...noteData,
    //         page: currentPage,
    //         timestamp: new Date().toISOString(),
    //     };

    //     setNotes((prev) => ({
    //         ...prev,
    //         [currentPage]: [...(prev[currentPage] || []), newNote],
    //     }));

    //     saveToHistory("add_shape_note", newNote);
    //     history.push({ shapes: newShapes, comments });
    // });

    // Helper functions
    const calculateNotePosition = (shapeType, display) => {
        const OFFSET = 12;

        switch (shapeType) {
            case SHAPE_TYPES.LINE:
                return calculateLineNotePosition(display, OFFSET, "start");
            // or 'end', 'midpoint', 'smart'

            case SHAPE_TYPES.CIRCLE:
                return {
                    x: display.cx - display.r - OFFSET,
                    y: display.cy,
                };

            case SHAPE_TYPES.RECTANGLE:
            default:
                return {
                    x: display.x - OFFSET,
                    y: display.y + display.height / 2,
                };
        }
    };

    const getNoteIconColor = (noteStyles) => {
        // Ensure good contrast between icon and background
        return noteStyles.text;
        // Or use this for automatic contrast calculation:
        // return getContrastColor(noteStyles.bg);
    };

    const addNoteToShape = useCallback(
        (shapeId, noteData) => {
            if (!shapeId) return;

            // const newComment = {
            //     id: generateId(),
            //     shapeId: selectedShapeId,
            //     ...noteData,
            //     createdAt: new Date().toISOString(),
            // };

            // const newComments = [...comments, newComment];
            // setComments(newComments);
            const newNote = {
                id: generateId(),
                shapeId,
                ...noteData,
                page: currentPage,
                timestamp: new Date().toISOString(),
            };

            setNotes((prev) => ({
                ...prev,
                [currentPage]: [...(prev[currentPage] || []), newNote],
            }));
            history.push({ shapes, note: newNote });
        },
        [selectedShapeId, shapes, notes, history, generateId]
    );

    const getShapeNote = useCallback((shapeId) => {
        return (notes[currentPage] || []).find((n) => n.shapeId === shapeId);
    });

    const handleNoteSelect = (noteId) => {
        setSelectedItem(noteId);
        setSelectedItemType("note");
        const note = (notes[currentPage] || []).find((n) => n.id === noteId);
        if (note && note.shapeId) {
            const shape = shapes.find((s) => s.id === note.shapeId);
            if (shape) {
                setSelectedShapes([note.shapeId]);
                setSelectedItem(note.shapeId);
                setSelectedItemType("shape");
                message.info("Note's associated shape highlighted");
            }
        }
    };

    const handleNoteDelete = (noteId) => {
        setNotes((prev) => ({
            ...prev,
            [currentPage]: (prev[currentPage] || []).filter(
                (n) => n.id !== noteId
            ),
        }));
        message.success("Note deleted");
    };

    const handleNoteEdit = (note) => {
        setActiveNote(note.id);
        setNoteContent(note.content);
        setNoteColor(note.color || NoteColors[0]);
        setNoteType(note.type || NoteTypes.NOTE);
        setShowNoteModal(true);
    };

    const handleColorChange = (noteId, color) => {
        setNotes((prev) => ({
            ...prev,
            [currentPage]: (prev[currentPage] || []).map((n) =>
                n.id === noteId ? { ...n, color } : n
            ),
        }));
    };

    const handleTypeChange = (noteId, type) => {
        setNotes((prev) => ({
            ...prev,
            [currentPage]: (prev[currentPage] || []).map((n) =>
                n.id === noteId ? { ...n, type } : n
            ),
        }));
    };

    const handleNoteFavorite = (noteId, favorite) => {
        setNotes((prev) => ({
            ...prev,
            [currentPage]: (prev[currentPage] || []).map((n) =>
                n.id === noteId ? { ...n, favorite } : n
            ),
        }));
    };

    const handleToggleNoteExpand = (page, expandedNotes) => {
        setExpandedNotes((prev) => ({
            ...prev,
            [page]: expandedNotes,
        }));
    };

    const handleDiscussionSelect = (discussionId) => {
        setSelectedItem(discussionId);
        setSelectedItemType("discussion");

        const discussion = discussions.find((d) => d.id === discussionId);
        if (discussion && discussion.shapeId) {
            setSelectedShapes([discussion.shapeId]);
            setSelectedItem(discussion.shapeId);
            setSelectedItemType("shape");
        }
    };

    const handleToggleDiscussionExpand = (page, expanded) => {
        setExpandedDiscussions((prev) => ({
            ...prev,
            [page]: expanded,
        }));
    };

    return (
        <DndProvider backend={HTML5Backend}>
            <div className="app-container" ref={containerRef}>
                <LeftSidebar
                    currentPage={currentPage}
                    totalPages={numPages}
                    onPageChange={(page) => setCurrentPage(page)}
                    pageThumbnails={pageThumbnails}
                    pdfScale={pdfScale}
                    shapes={shapesByPage}
                    notes={notesByPage}
                    isVisible={showLeftSidebar}
                    onToggleVisibility={toggleLeftSidebar}
                />
                <div className="main-content">
                    <div className="top-navbar">
                        <div className="navbar-left">
                            {/* <Tooltip title="Toggle Left Sidebar (Ctrl+B)">
                                <Button
                                    type="text"
                                    icon={
                                        showLeftSidebar ? (
                                            <LeftOutlined />
                                        ) : (
                                            <RightOutlined />
                                        )
                                    }
                                    onClick={toggleLeftSidebar}
                                    style={{ marginRight: 8 }}
                                />
                            </Tooltip> */}
                            <div className="brand-logo">
                                <div className="logo-icon">
                                    <FilePdfOutlined />
                                </div>
                                <div>
                                    <div className="app-title">Laguindingan Central School</div>
                                    <div className="app-subtitle">
                                        Document Annotation Tool
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="navbar-center">
                            <div className="page-info-badge">
                                <FileTextOutlined className="page-info-icon" />
                                <div className="page-info-text">
                                    Page{" "}
                                    <span className="current-page">
                                        {currentPage}
                                    </span>{" "}
                                    of{" "}
                                    <span className="total-pages">
                                        {totalPages}
                                    </span>
                                </div>
                            </div>

                            <div className="navigation-controls">
                                <Tooltip title="First Page">
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<VerticalLeftOutlined />}
                                        disabled={currentPage === 1}
                                        className="nav-button"
                                    />
                                </Tooltip>

                                <Tooltip title="Previous Page">
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<LeftOutlined />}
                                        disabled={currentPage === 1}
                                        className="nav-button"
                                    />
                                </Tooltip>

                                <div className="page-input-container">
                                    <InputNumber
                                        size="small"
                                        min={1}
                                        max={totalPages}
                                        value={currentPage}
                                        className="page-input"
                                        controls={false}
                                    />
                                    <div className="page-total">
                                        /{totalPages}
                                    </div>
                                </div>

                                <Tooltip title="Next Page">
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<RightOutlined />}
                                        disabled={currentPage === totalPages}
                                        className="nav-button"
                                    />
                                </Tooltip>

                                <Tooltip title="Last Page">
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<VerticalRightOutlined />}
                                        disabled={currentPage === totalPages}
                                        className="nav-button"
                                    />
                                </Tooltip>

                                <Divider
                                    type="vertical"
                                    className="nav-divider"
                                />

                                <div className="zoom-controls">
                                    <Tooltip title="Zoom Out (Ctrl -)">
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<MinusOutlined />}
                                            disabled={zoomLevel <= 25}
                                            className="zoom-button"
                                            onClick={zoomOut}
                                        />
                                    </Tooltip>

                                    <Tooltip title={`Zoom: ${zoom * 100}%`}>
                                        <div
                                            className="zoom-display"
                                            onClick={() =>
                                                handleZoom(zoomLevel / 100)
                                            }
                                        >
                                            <span>{zoom * 100}%</span>
                                            <div className="zoom-indicator" />
                                        </div>
                                    </Tooltip>

                                    <Tooltip title="Zoom In (Ctrl +)">
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<PlusOutlined />}
                                            disabled={zoom * 100 >= 200}
                                            className="zoom-button"
                                            onClick={zoomIn}
                                        />
                                    </Tooltip>

                                    <Tooltip title="Reset Zoom (100%)">
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<AimOutlined />}
                                            onClick={() => setZoomLevel(100)}
                                            className="zoom-reset-button"
                                        />
                                    </Tooltip>
                                </div>

                                <Divider
                                    type="vertical"
                                    className="nav-divider"
                                />

                                <Tooltip
                                    title={
                                        fullscreen
                                            ? "Exit Fullscreen (F11)"
                                            : "Enter Fullscreen (F11)"
                                    }
                                >
                                    <Button
                                        type={fullscreen ? "primary" : "text"}
                                        size="small"
                                        icon={
                                            fullscreen ? (
                                                <FullscreenExitOutlined />
                                            ) : (
                                                <FullscreenOutlined />
                                            )
                                        }
                                        onClick={
                                            fullscreen
                                                ? exitFullscreen
                                                : enterFullscreen
                                        }
                                        className="fullscreen-button"
                                    />
                                </Tooltip>

                                <Dropdown
                                    trigger={["click"]}
                                    placement="bottom"
                                    className="goto-dropdown"
                                >
                                    <Tooltip title="Quick Navigation">
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<VerticalAlignTopOutlined />}
                                            className="goto-button"
                                        />
                                    </Tooltip>
                                </Dropdown>
                            </div>
                        </div>

                        <div className="navbar-right">
                            <div className="history-controls">
                                <Tooltip title={`Undo (${history.length})`}>
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<UndoOutlined />}
                                        onClick={undo}
                                        disabled={history.length === 0}
                                        className="history-button"
                                    >
                                        {history.length > 0 && (
                                            <div className="history-badge">
                                                {history.length > 9
                                                    ? "9+"
                                                    : history.length}
                                            </div>
                                        )}
                                    </Button>
                                </Tooltip>

                                <Tooltip title={`Redo (${redoHistory.length})`}>
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<RedoOutlined />}
                                        onClick={redo}
                                        disabled={redoHistory.length === 0}
                                        className="history-button"
                                    >
                                        {redoHistory.length > 0 && (
                                            <div className="history-badge">
                                                {redoHistory.length > 9
                                                    ? "9+"
                                                    : redoHistory.length}
                                            </div>
                                        )}
                                    </Button>
                                </Tooltip>
                            </div>

                            <Divider type="vertical" className="nav-divider" />

                            <Tooltip
                                title={
                                    showAllNotes
                                        ? "Hide All Notes"
                                        : "Show All Notes"
                                }
                            >
                                <Button
                                    type={showAllNotes ? "primary" : "text"}
                                    size="small"
                                    icon={
                                        showAllNotes ? (
                                            <EyeOutlined />
                                        ) : (
                                            <EyeInvisibleOutlined />
                                        )
                                    }
                                    onClick={toggleAllNotes}
                                    className="notes-visibility-button"
                                />
                            </Tooltip>
                        </div>
                    </div>
                    <div className="workspace">
                        <div className="left-toolbar">
                            <div className="toolbar-logo">
                                <div className="logo-circle">
                                    <EditFilled />
                                </div>
                            </div>

                            <div className="toolbar-scroll-container">
                                <Tooltip title="Select (V)" placement="right">
                                    <div className="tool-button-container">
                                        <div
                                            className={`tool-button ${
                                                tool === Tools.SELECT
                                                    ? "active"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                setTool(Tools.SELECT)
                                            }
                                        >
                                            <DragOutlined className="tool-icon" />
                                            {tool === Tools.SELECT && (
                                                <div className="active-indicator" />
                                            )}
                                        </div>
                                    </div>
                                </Tooltip>

                                <div className="toolbar-divider" />

                                <div className="tool-section">
                                    <div className="section-title">Shapes</div>
                                    <div className="shape-buttons3">
                                        {[
                                            {
                                                tool: Tools.LINE,
                                                icon: <LineOutlined />,
                                                color: "#1890ff",
                                            },
                                            {
                                                tool: Tools.CIRCLE,
                                                icon: <EllipsisOutlined />,
                                                color: "#52c41a",
                                            },
                                            {
                                                tool: Tools.RECTANGLE,
                                                icon: <BorderOutlined />,
                                                color: "#fa8c16",
                                            },
                                            {
                                                tool: Tools.ARROW,
                                                icon: <ArrowRightOutlined />,
                                                color: "#722ed1",
                                            },
                                        ].map(
                                            ({
                                                tool: shapeTool,
                                                icon,
                                                color,
                                            }) => (
                                                <Tooltip
                                                    key={shapeTool}
                                                    title={
                                                        shapeTool
                                                            .charAt(0)
                                                            .toUpperCase() +
                                                        shapeTool.slice(1)
                                                    }
                                                    placement="right"
                                                >
                                                    <div className="tool-button-container">
                                                        <div
                                                            className={`tool-button ${
                                                                tool ===
                                                                shapeTool
                                                                    ? "active"
                                                                    : ""
                                                            }`}
                                                            onClick={() =>
                                                                setTool(
                                                                    shapeTool
                                                                )
                                                            }
                                                        >
                                                            {React.cloneElement(
                                                                icon,
                                                                {
                                                                    className:
                                                                        "tool-icon",
                                                                }
                                                            )}
                                                            {tool ===
                                                                shapeTool && (
                                                                <div
                                                                    className="active-indicator"
                                                                    style={{
                                                                        background:
                                                                            color,
                                                                    }}
                                                                />
                                                            )}
                                                        </div>
                                                    </div>
                                                </Tooltip>
                                                // <Tooltip key={shapeTool} title={shapeTool.charAt(0).toUpperCase() + shapeTool.slice(1)} placement="right">
                                                //     <div
                                                //         className={`tool-button ${tool === shapeTool ? 'active' : ''}`}
                                                //         onClick={() => setTool(shapeTool)}
                                                //     >
                                                // {React.cloneElement(icon, { className: "tool-icon" })}
                                                // {tool === shapeTool && <div className="active-indicator" style={{ background: color }} />}
                                                //     </div>
                                                // </Tooltip>
                                            )
                                        )}
                                    </div>
                                </div>

                                <div className="toolbar-divider" />

                                <div className="tool-section">
                                    <div className="section-title">Draw</div>
                                    <Tooltip title="Draw" placement="right">
                                        <div className="tool-button-container">
                                            <div
                                                className={`tool-button ${
                                                    tool === Tools.FREEHAND
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    setTool(Tools.FREEHAND)
                                                }
                                            >
                                                <HighlightOutlined className="tool-icon" />
                                                {tool === Tools.FREEHAND && (
                                                    <div
                                                        className="active-indicator"
                                                        style={{
                                                            background:
                                                                "#fa8c16",
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </Tooltip>
                                </div>

                                <div className="toolbar-divider" />

                                <div className="tool-section">
                                    <div className="section-title">
                                        Annotate
                                    </div>
                                    <div className="annotation-buttons">
                                        <Tooltip title="Note" placement="right">
                                            <div className="tool-button-container">
                                                <div
                                                    className={`tool-button ${
                                                        tool === Tools.NOTE
                                                            ? "active"
                                                            : ""
                                                    }`}
                                                    onClick={() =>
                                                        setTool(Tools.NOTE)
                                                    }
                                                >
                                                    <CommentOutlined className="tool-icon" />
                                                    {(notes[currentPage] || [])
                                                        .length > 0 && (
                                                        <div className="note-indicator-dot" />
                                                    )}
                                                    {tool === Tools.NOTE && (
                                                        <div
                                                            className="active-indicator"
                                                            style={{
                                                                background:
                                                                    "#52c41a",
                                                            }}
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </Tooltip>

                                        <Tooltip
                                            title="Eraser"
                                            placement="right"
                                        >
                                            <div className="tool-button-container">
                                                <div
                                                    className={`tool-button ${
                                                        tool === Tools.ERASER
                                                            ? "active"
                                                            : ""
                                                    }`}
                                                    onClick={() =>
                                                        setTool(Tools.ERASER)
                                                    }
                                                >
                                                    <ScissorOutlined className="tool-icon" />
                                                    {tool === Tools.ERASER && (
                                                        <div
                                                            className="active-indicator"
                                                            style={{
                                                                background:
                                                                    "#ff4d4f",
                                                            }}
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>

                            <div className="toolbar-bottom">
                                <Tooltip title="Settings" placement="right">
                                    <div className="bottom-button">
                                        <SettingOutlined />
                                    </div>
                                </Tooltip>

                                <Tooltip title="Share" placement="right">
                                    <div className="bottom-button">
                                        <ShareAltOutlined />
                                    </div>
                                </Tooltip>
                            </div>
                        </div>

                        {isLoading ? (
                            <>
                                <div
                                    style={{
                                        flex: 1,
                                    }}
                                ></div>
                                <PdfLoading
                                    progress={loadingProgress}
                                    totalPages={totalPages}
                                    pagesLoaded={pagesLoaded}
                                    elapsedTime={elapsedTime}
                                    message={
                                        loadingProgress < 100
                                            ? "Loading PDF document..."
                                            : "Almost ready..."
                                    }
                                />
                            </>
                        ) : (
                            <div className="pdf-viewer" ref={pagesContainerRef}>
                                <div className={`pdf-viewer__pages`}>
                                    {Array.from(
                                        { length: numPages },
                                        (_, i) => i + 1
                                    ).map((pageNum) => {
                                        return (
                                            <div
                                                key={pageNum}
                                                ref={(el) => {
                                                    if (el)
                                                        containerRefs.current[
                                                            pageNum
                                                        ] = el;
                                                }}
                                                className={`pdf-viewer__page-container`}
                                            >
                                                <div
                                                    className={`pdf-viewer__page-inner ${getCursor()}`}
                                                >
                                                    <canvas
                                                        ref={(el) => {
                                                            if (el)
                                                                canvasRefs.current[
                                                                    pageNum
                                                                ] = el;
                                                        }}
                                                        className="pdf-viewer__canvas"
                                                    />

                                                    <svg
                                                        ref={(el) => {
                                                            if (el) {
                                                                svgRefs.current[
                                                                    pageNum
                                                                ] = el;
                                                            }
                                                        }}
                                                        style={{
                                                            position:
                                                                "absolute",
                                                            top: 0,
                                                            left: 0,
                                                            cursor: isResizing
                                                                ? "grabbing"
                                                                : isDragging
                                                                ? "grabbing"
                                                                : isDrawing
                                                                ? "crosshair"
                                                                : tool ===
                                                                  SHAPE_TYPES.SELECT
                                                                ? "default"
                                                                : "crosshair",
                                                            pointerEvents:
                                                                "auto",
                                                            opacity:
                                                                visibleShapes
                                                                    ? 1
                                                                    : 0,
                                                        }}
                                                        onClick={
                                                            handleBackgroundClick
                                                        }
                                                        onMouseDown={(e) =>
                                                            tool ===
                                                            SHAPE_TYPES.SELECT
                                                                ? null
                                                                : startDrawing(
                                                                      e,
                                                                      pageNum
                                                                  )
                                                        }
                                                        onMouseMove={(e) => {
                                                            if (isResizing) {
                                                                handleResize(
                                                                    e,
                                                                    pageNum
                                                                );
                                                            } else if (
                                                                isDragging
                                                            ) {
                                                                handleDrag(
                                                                    e,
                                                                    pageNum
                                                                );
                                                            } else if (
                                                                isDrawing
                                                            ) {
                                                                draw(
                                                                    e,
                                                                    pageNum
                                                                );
                                                            }
                                                        }}
                                                        onMouseUp={(e) =>
                                                            isDrawing
                                                                ? finishDrawing(
                                                                      e,
                                                                      pageNum
                                                                  )
                                                                : null
                                                        }
                                                        onMouseLeave={(e) => {
                                                            if (
                                                                drawing &&
                                                                drawing.page ===
                                                                    pageNum &&
                                                                isDrawing
                                                            ) {
                                                                finishDrawing(
                                                                    e,
                                                                    pageNum
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        {/* Render shapes for this page */}
                                                        {shapes
                                                            .filter(
                                                                (shape) =>
                                                                    shape.page ===
                                                                    pageNum
                                                            )
                                                            .map((shape) => {
                                                                const display =
                                                                    getShapeDisplayProps(
                                                                        shape
                                                                    );
                                                                const isSelected =
                                                                    shape.id ===
                                                                    selectedShapeId;
                                                                const shapeCommentsCount =
                                                                    comments.filter(
                                                                        (c) =>
                                                                            c.shapeId ===
                                                                            shape.id
                                                                    ).length;
                                                                const bounds =
                                                                    getActiveShapeBounds(
                                                                        shape
                                                                    );

                                                                const shapeNote =
                                                                    getShapeNote(
                                                                        shape.id
                                                                    );
                                                                const hasNote =
                                                                    !!shapeNote;

                                                                const renderNoteIcon =
                                                                    () => {
                                                                        if (
                                                                            !hasNote
                                                                        )
                                                                            return null;

                                                                        const noteColor =
                                                                            shapeNote.color ||
                                                                            NoteColors[0];
                                                                        const noteStyles =
                                                                            {
                                                                                bg: noteColor.bg,
                                                                                border: noteColor.border,
                                                                                text:
                                                                                    noteColor.text ||
                                                                                    "#ffffff",
                                                                                shadow: `${noteColor.border}30`,
                                                                                icon: noteColor.icon,
                                                                            };

                                                                        // Calculate position based on shape type
                                                                        const notePosition =
                                                                            calculateNotePosition(
                                                                                shape.type,
                                                                                display
                                                                            );
                                                                        const noteIconColor =
                                                                            getNoteIconColor(
                                                                                noteStyles
                                                                            );

                                                                        return (
                                                                            <g
                                                                                key={`note-icon-${shape.id}`}
                                                                                style={{
                                                                                    pointerEvents:
                                                                                        "none",
                                                                                }}
                                                                            >
                                                                                {/* Background circle with shadow */}
                                                                                <circle
                                                                                    cx={
                                                                                        notePosition.x
                                                                                    }
                                                                                    cy={
                                                                                        notePosition.y
                                                                                    }
                                                                                    r="14"
                                                                                    fill={
                                                                                        noteStyles.bg
                                                                                    }
                                                                                    stroke={
                                                                                        noteStyles.border
                                                                                    }
                                                                                    strokeWidth="1.5"
                                                                                    style={{
                                                                                        filter: `drop-shadow(0 2px 4px ${noteStyles.shadow})`,
                                                                                    }}
                                                                                />

                                                                                {/* Custom Ant Design Icon - Centered */}
                                                                                <g
                                                                                    transform={`translate(${
                                                                                        notePosition.x -
                                                                                        10
                                                                                    }, ${
                                                                                        notePosition.y -
                                                                                        10
                                                                                    })`}
                                                                                    style={{
                                                                                        pointerEvents:
                                                                                            "none",
                                                                                        userSelect:
                                                                                            "none",
                                                                                    }}
                                                                                >
                                                                                    <path
                                                                                        d={getAntIconSVGPath(
                                                                                            shapeNote.type
                                                                                        )}
                                                                                        transform="scale(0.8) translate(0, 0)"
                                                                                        fill={
                                                                                            noteStyles.icon
                                                                                        }
                                                                                        stroke="none"
                                                                                    />
                                                                                </g>
                                                                            </g>
                                                                        );
                                                                    };

                                                                // const noteIcon =
                                                                //     noteIcons[
                                                                //         shapeNote
                                                                //             .type
                                                                //     ];

                                                                // const noteIconColor =
                                                                //     noteColor.icon;

                                                                // Calculate icon position based on shape type
                                                                const getIconPosition =
                                                                    () => {
                                                                        if (
                                                                            shape.type ===
                                                                            SHAPE_TYPES.LINE
                                                                        ) {
                                                                            return {
                                                                                x:
                                                                                    Math.min(
                                                                                        display.x1,
                                                                                        display.x2
                                                                                    ) -
                                                                                    20,
                                                                                y:
                                                                                    (display.y1 +
                                                                                        display.y2) /
                                                                                        2 -
                                                                                    12,
                                                                            };
                                                                        } else if (
                                                                            shape.type ===
                                                                            SHAPE_TYPES.CIRCLE
                                                                        ) {
                                                                            return {
                                                                                x:
                                                                                    display.cx -
                                                                                    display.r -
                                                                                    20,
                                                                                y:
                                                                                    display.cy -
                                                                                    12,
                                                                            };
                                                                        } else {
                                                                            // RECTANGLE or other shapes
                                                                            return {
                                                                                x:
                                                                                    display.x -
                                                                                    20,
                                                                                y:
                                                                                    display.y +
                                                                                    display.height /
                                                                                        2 -
                                                                                    12,
                                                                            };
                                                                        }
                                                                    };

                                                                const iconPos =
                                                                    getIconPosition();

                                                                // Calculate center for drag handle
                                                                const dragHandleX =
                                                                    bounds.x +
                                                                    bounds.width /
                                                                        2;
                                                                const dragHandleY =
                                                                    bounds.y -
                                                                    25; // Position above the bounding box

                                                                // Render the actual shape
                                                                let shapeElement;
                                                                if (
                                                                    shape.type ===
                                                                    SHAPE_TYPES.LINE
                                                                ) {
                                                                    shapeElement =
                                                                        (
                                                                            <line
                                                                                x1={
                                                                                    display.x1
                                                                                }
                                                                                y1={
                                                                                    display.y1
                                                                                }
                                                                                x2={
                                                                                    display.x2
                                                                                }
                                                                                y2={
                                                                                    display.y2
                                                                                }
                                                                                stroke={
                                                                                    shape.stroke
                                                                                }
                                                                                strokeWidth={
                                                                                    display.strokeWidth
                                                                                }
                                                                                strokeDasharray={
                                                                                    shape.strokeDasharray
                                                                                }
                                                                                onClick={(
                                                                                    e
                                                                                ) =>
                                                                                    handleShapeClick(
                                                                                        shape.id,
                                                                                        e
                                                                                    )
                                                                                }
                                                                                onMouseDown={(
                                                                                    e
                                                                                ) => {
                                                                                    if (
                                                                                        tool ===
                                                                                        SHAPE_TYPES.SELECT
                                                                                    ) {
                                                                                        startDragging(
                                                                                            e,
                                                                                            shape
                                                                                        );
                                                                                    }
                                                                                }}
                                                                                style={{
                                                                                    cursor:
                                                                                        tool ===
                                                                                        SHAPE_TYPES.SELECT
                                                                                            ? "move"
                                                                                            : "pointer",
                                                                                }}
                                                                            />
                                                                        );
                                                                } else if (
                                                                    shape.type ===
                                                                    SHAPE_TYPES.CIRCLE
                                                                ) {
                                                                    shapeElement =
                                                                        (
                                                                            <circle
                                                                                cx={
                                                                                    display.cx
                                                                                }
                                                                                cy={
                                                                                    display.cy
                                                                                }
                                                                                r={
                                                                                    display.r
                                                                                }
                                                                                stroke={
                                                                                    shape.stroke
                                                                                }
                                                                                strokeWidth={
                                                                                    display.strokeWidth
                                                                                }
                                                                                fill="none"
                                                                                onClick={(
                                                                                    e
                                                                                ) =>
                                                                                    handleShapeClick(
                                                                                        shape.id,
                                                                                        e
                                                                                    )
                                                                                }
                                                                                onMouseDown={(
                                                                                    e
                                                                                ) => {
                                                                                    if (
                                                                                        tool ===
                                                                                        SHAPE_TYPES.SELECT
                                                                                    ) {
                                                                                        startDragging(
                                                                                            e,
                                                                                            shape
                                                                                        );
                                                                                    }
                                                                                }}
                                                                                style={{
                                                                                    cursor:
                                                                                        tool ===
                                                                                        SHAPE_TYPES.SELECT
                                                                                            ? "move"
                                                                                            : "pointer",
                                                                                }}
                                                                            />
                                                                        );
                                                                } else if (
                                                                    shape.type ===
                                                                    SHAPE_TYPES.RECTANGLE
                                                                ) {
                                                                    shapeElement =
                                                                        (
                                                                            <rect
                                                                                x={
                                                                                    display.x
                                                                                }
                                                                                y={
                                                                                    display.y
                                                                                }
                                                                                width={
                                                                                    display.width
                                                                                }
                                                                                height={
                                                                                    display.height
                                                                                }
                                                                                stroke={
                                                                                    shape.stroke
                                                                                }
                                                                                strokeWidth={
                                                                                    display.strokeWidth
                                                                                }
                                                                                fill="none"
                                                                                onClick={(
                                                                                    e
                                                                                ) =>
                                                                                    handleShapeClick(
                                                                                        shape.id,
                                                                                        e
                                                                                    )
                                                                                }
                                                                                onMouseDown={(
                                                                                    e
                                                                                ) => {
                                                                                    if (
                                                                                        tool ===
                                                                                        SHAPE_TYPES.SELECT
                                                                                    ) {
                                                                                        startDragging(
                                                                                            e,
                                                                                            shape
                                                                                        );
                                                                                    }
                                                                                }}
                                                                                style={{
                                                                                    cursor:
                                                                                        tool ===
                                                                                        SHAPE_TYPES.SELECT
                                                                                            ? "move"
                                                                                            : "pointer",
                                                                                }}
                                                                            />
                                                                        );
                                                                }

                                                                // Render active shape overlay if selected
                                                                if (
                                                                    isSelected
                                                                ) {
                                                                    return (
                                                                        <g
                                                                            key={
                                                                                shape.id
                                                                            }
                                                                        >
                                                                            {/* Original shape */}
                                                                            {
                                                                                shapeElement
                                                                            }

                                                                            {/* Bounding box */}
                                                                            <rect
                                                                                x={
                                                                                    bounds.x
                                                                                }
                                                                                y={
                                                                                    bounds.y
                                                                                }
                                                                                width={
                                                                                    bounds.width
                                                                                }
                                                                                height={
                                                                                    bounds.height
                                                                                }
                                                                                stroke="#722ed1"
                                                                                strokeWidth="1"
                                                                                strokeDasharray="4,2"
                                                                                fill="transparent"
                                                                            />

                                                                            {/* Drag handle at top center */}
                                                                            <circle
                                                                                cx={
                                                                                    dragHandleX
                                                                                }
                                                                                cy={
                                                                                    dragHandleY
                                                                                }
                                                                                r="8"
                                                                                fill="#722ed1"
                                                                                stroke="white"
                                                                                strokeWidth="2"
                                                                                cursor="move"
                                                                                onMouseDown={(
                                                                                    e
                                                                                ) =>
                                                                                    startDragging(
                                                                                        e,
                                                                                        shape
                                                                                    )
                                                                                }
                                                                                style={{
                                                                                    filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.2))",
                                                                                }}
                                                                            />
                                                                            <DragOutlined
                                                                                x={
                                                                                    dragHandleX -
                                                                                    6
                                                                                }
                                                                                y={
                                                                                    dragHandleY -
                                                                                    6
                                                                                }
                                                                                width="12"
                                                                                height="12"
                                                                                fill="white"
                                                                                style={{
                                                                                    pointerEvents:
                                                                                        "none",
                                                                                }}
                                                                            />

                                                                            {/* Resize handles */}
                                                                            <>
                                                                                {/* Corner handles for all shapes */}
                                                                                <circle
                                                                                    cx={
                                                                                        bounds.x
                                                                                    }
                                                                                    cy={
                                                                                        bounds.y
                                                                                    }
                                                                                    r="4"
                                                                                    fill="white"
                                                                                    stroke="#722ed1"
                                                                                    strokeWidth="2"
                                                                                    cursor={
                                                                                        shape.type ===
                                                                                        SHAPE_TYPES.LINE
                                                                                            ? "crosshair"
                                                                                            : "nwse-resize"
                                                                                    }
                                                                                    onMouseDown={(
                                                                                        e
                                                                                    ) =>
                                                                                        startResizing(
                                                                                            e,
                                                                                            "nw",
                                                                                            shape
                                                                                        )
                                                                                    }
                                                                                />
                                                                                <circle
                                                                                    cx={
                                                                                        bounds.x +
                                                                                        bounds.width
                                                                                    }
                                                                                    cy={
                                                                                        bounds.y
                                                                                    }
                                                                                    r="4"
                                                                                    fill="white"
                                                                                    stroke="#722ed1"
                                                                                    strokeWidth="2"
                                                                                    cursor={
                                                                                        shape.type ===
                                                                                        SHAPE_TYPES.LINE
                                                                                            ? "crosshair"
                                                                                            : "nesw-resize"
                                                                                    }
                                                                                    onMouseDown={(
                                                                                        e
                                                                                    ) =>
                                                                                        startResizing(
                                                                                            e,
                                                                                            "ne",
                                                                                            shape
                                                                                        )
                                                                                    }
                                                                                />
                                                                                <circle
                                                                                    cx={
                                                                                        bounds.x
                                                                                    }
                                                                                    cy={
                                                                                        bounds.y +
                                                                                        bounds.height
                                                                                    }
                                                                                    r="4"
                                                                                    fill="white"
                                                                                    stroke="#722ed1"
                                                                                    strokeWidth="2"
                                                                                    cursor={
                                                                                        shape.type ===
                                                                                        SHAPE_TYPES.LINE
                                                                                            ? "crosshair"
                                                                                            : "nesw-resize"
                                                                                    }
                                                                                    onMouseDown={(
                                                                                        e
                                                                                    ) =>
                                                                                        startResizing(
                                                                                            e,
                                                                                            "sw",
                                                                                            shape
                                                                                        )
                                                                                    }
                                                                                />
                                                                                <circle
                                                                                    cx={
                                                                                        bounds.x +
                                                                                        bounds.width
                                                                                    }
                                                                                    cy={
                                                                                        bounds.y +
                                                                                        bounds.height
                                                                                    }
                                                                                    r="4"
                                                                                    fill="white"
                                                                                    stroke="#722ed1"
                                                                                    strokeWidth="2"
                                                                                    cursor={
                                                                                        shape.type ===
                                                                                        SHAPE_TYPES.LINE
                                                                                            ? "crosshair"
                                                                                            : "nwse-resize"
                                                                                    }
                                                                                    onMouseDown={(
                                                                                        e
                                                                                    ) =>
                                                                                        startResizing(
                                                                                            e,
                                                                                            "se",
                                                                                            shape
                                                                                        )
                                                                                    }
                                                                                />

                                                                                {/* Edge handles for rectangles only */}
                                                                                {shape.type ===
                                                                                    SHAPE_TYPES.RECTANGLE && (
                                                                                    <>
                                                                                        <circle
                                                                                            cx={
                                                                                                bounds.x +
                                                                                                bounds.width /
                                                                                                    2
                                                                                            }
                                                                                            cy={
                                                                                                bounds.y
                                                                                            }
                                                                                            r="3"
                                                                                            fill="white"
                                                                                            stroke="#722ed1"
                                                                                            strokeWidth="2"
                                                                                            cursor="ns-resize"
                                                                                            onMouseDown={(
                                                                                                e
                                                                                            ) =>
                                                                                                startResizing(
                                                                                                    e,
                                                                                                    "n",
                                                                                                    shape
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                        <circle
                                                                                            cx={
                                                                                                bounds.x +
                                                                                                bounds.width /
                                                                                                    2
                                                                                            }
                                                                                            cy={
                                                                                                bounds.y +
                                                                                                bounds.height
                                                                                            }
                                                                                            r="3"
                                                                                            fill="white"
                                                                                            stroke="#722ed1"
                                                                                            strokeWidth="2"
                                                                                            cursor="ns-resize"
                                                                                            onMouseDown={(
                                                                                                e
                                                                                            ) =>
                                                                                                startResizing(
                                                                                                    e,
                                                                                                    "s",
                                                                                                    shape
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                        <circle
                                                                                            cx={
                                                                                                bounds.x
                                                                                            }
                                                                                            cy={
                                                                                                bounds.y +
                                                                                                bounds.height /
                                                                                                    2
                                                                                            }
                                                                                            r="3"
                                                                                            fill="white"
                                                                                            stroke="#722ed1"
                                                                                            strokeWidth="2"
                                                                                            cursor="ew-resize"
                                                                                            onMouseDown={(
                                                                                                e
                                                                                            ) =>
                                                                                                startResizing(
                                                                                                    e,
                                                                                                    "w",
                                                                                                    shape
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                        <circle
                                                                                            cx={
                                                                                                bounds.x +
                                                                                                bounds.width
                                                                                            }
                                                                                            cy={
                                                                                                bounds.y +
                                                                                                bounds.height /
                                                                                                    2
                                                                                            }
                                                                                            r="3"
                                                                                            fill="white"
                                                                                            stroke="#722ed1"
                                                                                            strokeWidth="2"
                                                                                            cursor="ew-resize"
                                                                                            onMouseDown={(
                                                                                                e
                                                                                            ) =>
                                                                                                startResizing(
                                                                                                    e,
                                                                                                    "e",
                                                                                                    shape
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                    </>
                                                                                )}

                                                                                {/* Line endpoints - special handles for lines */}
                                                                                {shape.type ===
                                                                                    SHAPE_TYPES.LINE && (
                                                                                    <>
                                                                                        <circle
                                                                                            cx={
                                                                                                display.x1
                                                                                            }
                                                                                            cy={
                                                                                                display.y1
                                                                                            }
                                                                                            r="6"
                                                                                            fill="white"
                                                                                            stroke="#722ed1"
                                                                                            strokeWidth="2"
                                                                                            cursor="move"
                                                                                            onMouseDown={(
                                                                                                e
                                                                                            ) =>
                                                                                                startResizing(
                                                                                                    e,
                                                                                                    "start",
                                                                                                    shape
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                        <circle
                                                                                            cx={
                                                                                                display.x2
                                                                                            }
                                                                                            cy={
                                                                                                display.y2
                                                                                            }
                                                                                            r="6"
                                                                                            fill="white"
                                                                                            stroke="#722ed1"
                                                                                            strokeWidth="2"
                                                                                            cursor="move"
                                                                                            onMouseDown={(
                                                                                                e
                                                                                            ) =>
                                                                                                startResizing(
                                                                                                    e,
                                                                                                    "end",
                                                                                                    shape
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                    </>
                                                                                )}
                                                                            </>
                                                                        </g>
                                                                    );
                                                                }

                                                                return (
                                                                    <g
                                                                        key={
                                                                            shape.id
                                                                        }
                                                                    >
                                                                        {renderNoteIcon()}

                                                                        {
                                                                            shapeElement
                                                                        }
                                                                        {shapeCommentsCount >
                                                                            0 && (
                                                                            <circle
                                                                                cx={
                                                                                    shape.type ===
                                                                                    SHAPE_TYPES.LINE
                                                                                        ? display.x2
                                                                                        : shape.type ===
                                                                                          SHAPE_TYPES.CIRCLE
                                                                                        ? display.cx +
                                                                                          display.r
                                                                                        : display.x +
                                                                                          display.width
                                                                                }
                                                                                cy={
                                                                                    shape.type ===
                                                                                    SHAPE_TYPES.LINE
                                                                                        ? display.y2
                                                                                        : shape.type ===
                                                                                          SHAPE_TYPES.CIRCLE
                                                                                        ? display.cy
                                                                                        : display.y
                                                                                }
                                                                                r="6"
                                                                                fill="#1890ff"
                                                                                stroke="#fff"
                                                                                strokeWidth="2"
                                                                            />
                                                                        )}
                                                                    </g>
                                                                );
                                                            })}

                                                        {/* Drawing preview */}
                                                        {drawing &&
                                                            drawing.page ===
                                                                pageNum &&
                                                            isDrawing &&
                                                            (() => {
                                                                const currentScale =
                                                                    BASE_SCALE *
                                                                    zoom;
                                                                const display =
                                                                    {
                                                                        x1:
                                                                            drawing
                                                                                .normalized
                                                                                .x1 *
                                                                            currentScale,
                                                                        y1:
                                                                            drawing
                                                                                .normalized
                                                                                .y1 *
                                                                            currentScale,
                                                                        x2:
                                                                            drawing
                                                                                .normalized
                                                                                .x2 *
                                                                            currentScale,
                                                                        y2:
                                                                            drawing
                                                                                .normalized
                                                                                .y2 *
                                                                            currentScale,
                                                                    };

                                                                if (
                                                                    drawing.type ===
                                                                    SHAPE_TYPES.LINE
                                                                ) {
                                                                    return (
                                                                        <line
                                                                            x1={
                                                                                display.x1
                                                                            }
                                                                            y1={
                                                                                display.y1
                                                                            }
                                                                            x2={
                                                                                display.x2
                                                                            }
                                                                            y2={
                                                                                display.y2
                                                                            }
                                                                            stroke={
                                                                                drawing.stroke
                                                                            }
                                                                            strokeWidth={
                                                                                drawing.strokeWidth
                                                                            }
                                                                            strokeDasharray={
                                                                                drawing.strokeDasharray
                                                                            }
                                                                            style={{
                                                                                pointerEvents:
                                                                                    "none",
                                                                            }}
                                                                        />
                                                                    );
                                                                } else if (
                                                                    drawing.type ===
                                                                    SHAPE_TYPES.CIRCLE
                                                                ) {
                                                                    const cx =
                                                                        (display.x1 +
                                                                            display.x2) /
                                                                        2;
                                                                    const cy =
                                                                        (display.y1 +
                                                                            display.y2) /
                                                                        2;
                                                                    const r =
                                                                        Math.sqrt(
                                                                            Math.pow(
                                                                                display.x2 -
                                                                                    display.x1,
                                                                                2
                                                                            ) +
                                                                                Math.pow(
                                                                                    display.y2 -
                                                                                        display.y1,
                                                                                    2
                                                                                )
                                                                        ) / 2;
                                                                    return (
                                                                        <circle
                                                                            cx={
                                                                                cx
                                                                            }
                                                                            cy={
                                                                                cy
                                                                            }
                                                                            r={
                                                                                r
                                                                            }
                                                                            stroke={
                                                                                drawing.stroke
                                                                            }
                                                                            strokeWidth={
                                                                                drawing.strokeWidth
                                                                            }
                                                                            fill="none"
                                                                            style={{
                                                                                pointerEvents:
                                                                                    "none",
                                                                            }}
                                                                        />
                                                                    );
                                                                } else if (
                                                                    drawing.type ===
                                                                    SHAPE_TYPES.RECTANGLE
                                                                ) {
                                                                    return (
                                                                        <rect
                                                                            x={Math.min(
                                                                                display.x1,
                                                                                display.x2
                                                                            )}
                                                                            y={Math.min(
                                                                                display.y1,
                                                                                display.y2
                                                                            )}
                                                                            width={Math.abs(
                                                                                display.x2 -
                                                                                    display.x1
                                                                            )}
                                                                            height={Math.abs(
                                                                                display.y2 -
                                                                                    display.y1
                                                                            )}
                                                                            stroke={
                                                                                drawing.stroke
                                                                            }
                                                                            strokeWidth={
                                                                                drawing.strokeWidth
                                                                            }
                                                                            fill="none"
                                                                            style={{
                                                                                pointerEvents:
                                                                                    "none",
                                                                            }}
                                                                        />
                                                                    );
                                                                }
                                                                return null;
                                                            })()}
                                                    </svg>
                                                </div>

                                                <div className="pdf-viewer__page-header">
                                                    <Text
                                                        strong
                                                        style={{
                                                            color: "white",
                                                        }}
                                                    >
                                                        Page {pageNum}
                                                    </Text>

                                                    {pageStats[pageNum]
                                                        ?.shapes > 0 && (
                                                        <Badge
                                                            count={
                                                                pageStats[
                                                                    pageNum
                                                                ].shapes
                                                            }
                                                            size="small"
                                                        />
                                                    )}

                                                    {pageStats[pageNum]
                                                        ?.comments > 0 && (
                                                        <Badge
                                                            count={
                                                                pageStats[
                                                                    pageNum
                                                                ].comments
                                                            }
                                                            size="small"
                                                            color="blue"
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <NoteSidebar
                            currentPage={currentPage}
                            totalPages={numPages}
                            discussions={discussions}
                            shapes={shapes}
                            selectedItem={selectedItem}
                            selectedItemType={selectedItemType}
                            expandedDiscussions={expandedDiscussions}
                            discussionFilter={discussionFilter}
                            discussionSort={discussionSort}
                            onPageChange={(page) => setCurrentPage(page)}
                            onDiscussionSelect={handleDiscussionSelect}
                            onToggleDiscussionExpand={
                                handleToggleDiscussionExpand
                            }
                            onSetDiscussionFilter={setDiscussionFilter}
                            onSetDiscussionSort={setDiscussionSort}
                        />
                    </div>
                </div>
            </div>
            <ShapeManipulationToolbar
                selectedShapes={selectedShapeId}
                shapes={shapes}
                currentPage={currentPage}
                notes={notes}
                showNoteSidebar={showNoteSidebar}
                setShowNoteSidebar={setShowNoteSidebar}
                setSelectedShapes={setSelectedShapes}
                setSelectedItem={setSelectedItem}
                setSelectedItemType={setSelectedItemType}
                deleteSelectedShapes={deleteSelectedShapes}
                duplicateSelectedShapes={duplicateSelectedShapes}
                addNoteToShape={addNoteToShape}
                updateShapeNote={updateShapeNote}
                deleteNote={deleteNote}
                setShapes={setShapes}
                NoteColors={NoteColors}
                NoteTypes={NoteTypes}
                noteIcons={noteIcons}
                history={history}
            />
        </DndProvider>
    );
}
