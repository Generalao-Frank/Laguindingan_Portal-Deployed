import React, {
    useEffect,
    useRef,
    useState,
    useCallback,
    useMemo,
} from "react";
import * as pdfjsLib from "pdfjs-dist";
import "pdfjs-dist/web/pdf_viewer.css";
import {
    Button,
    Space,
    Input,
    Tooltip,
    Card,
    List,
    Slider,
    Row,
    Col,
    FloatButton,
    Modal,
    Select,
    ColorPicker,
    Tabs,
    Tag,
    Alert,
    Divider,
    Badge,
    Spin,
    Empty,
    Typography,
    Progress,
    Affix,
    InputNumber,
    Checkbox,
    Collapse,
} from "antd";
import "antd/dist/reset.css";
import {
    LineOutlined,
    InfoCircleOutlined,
    DownloadOutlined,
    CommentOutlined,
    ZoomInOutlined,
    ZoomOutOutlined,
    CloseOutlined,
    DeleteOutlined,
    PlusOutlined,
    MinusOutlined,
    ExpandOutlined,
    SettingOutlined,
    RedoOutlined,
    UndoOutlined,
    EyeOutlined,
    EyeInvisibleOutlined,
    SelectOutlined,
    AppstoreOutlined,
    FileTextOutlined,
    HistoryOutlined,
    LoadingOutlined,
    VerticalAlignTopOutlined,
    ArrowsAltOutlined,
    EditOutlined,
    CopyOutlined,
    ScissorOutlined,
    LockOutlined,
    UnlockOutlined,
    RotateRightOutlined,
    BorderOuterOutlined,
    BorderInnerOutlined,
    ControlOutlined,
} from "@ant-design/icons";


const OpacityOutlined = () => (
  <svg 
    width="16" 
    height="16" 
    viewBox="0 0 24 24" 
    fill="currentColor"
    style={{ marginRight: 4 }}
  >
    <path d="M12 6c3.79 0 7.17 2.13 8.82 5.5-.59 1.22-1.42 2.27-2.41 3.12l1.41 1.41c1.39-1.23 2.49-2.77 3.18-4.53C21.27 7.11 17 4 12 4c-1.27 0-2.49.2-3.64.57l1.65 1.65C10.66 6.09 11.32 6 12 6zm-2.07 1.14L13 9.21c.57.25 1.03.71 1.28 1.28l2.07 2.07c.08-.34.14-.7.14-1.07C16.5 9.01 14.48 7 12 7c-.37 0-.72.05-1.07.14zM2.01 3.87l2.68 2.68C3.06 7.83 1.77 9.53 1 11.5 2.73 15.89 7 19 12 19c1.52 0 2.98-.29 4.32-.82l3.42 3.42 1.41-1.41L3.42 2.45 2.01 3.87zm7.5 7.5l2.61 2.61c-.04.01-.08.02-.12.02-1.38 0-2.5-1.12-2.5-2.5 0-.05.01-.08.01-.13zm-3.4-3.4l1.75 1.75c-.23.55-.36 1.15-.36 1.78 0 2.48 2.02 4.5 4.5 4.5.63 0 1.23-.13 1.77-.36l.98.98c-.88.24-1.8.38-2.75.38-3.79 0-7.17-2.13-8.82-5.5.7-1.43 1.72-2.61 2.93-3.53z"/>
  </svg>
);

const { TextArea } = Input;
const { Option } = Select;
const { TabPane } = Tabs;
const { Text, Title } = Typography;
const { Panel } = Collapse;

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
    fill: "#1890ff20", // Default fill color with opacity
    active: "#722ed1",
};

const LINE_STYLES = [
    { label: "Solid", value: "solid", dasharray: "none" },
    { label: "Dashed", value: "dashed", dasharray: "5,5" },
    { label: "Dotted", value: "dotted", dasharray: "2,2" },
    { label: "Dash Dot", value: "dashdot", dasharray: "10,5,2,5" },
];

const BASE_SCALE = 1.5;

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;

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

export default function App() {
    // Refs
    const canvasRefs = useRef({});
    const svgRefs = useRef({});
    const containerRefs = useRef({});
    const pagesContainerRef = useRef(null);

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
    const [zoom, setZoom] = useState(1.0);
    const [showSettings, setShowSettings] = useState(false);
    const [visibleShapes, setVisibleShapes] = useState(true);
    const [isDrawing, setIsDrawing] = useState(false);
    const [showPageNavigator, setShowPageNavigator] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [resizeHandle, setResizeHandle] = useState(null);
    const [activeTransform, setActiveTransform] = useState({
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rotation: 0,
    });

    // Default shape properties state
    const [defaultShapeProperties, setDefaultShapeProperties] = useState({
        opacity: 100,
        fillColor: DEFAULT_COLORS.fill,
        fillOpacity: 20,
        showBoundingBox: true,
        lockAspectRatio: false,
        rotation: 0,
        strokeDasharray: "none",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        shadow: false,
        shadowColor: "#00000040",
        shadowBlur: 3,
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

    // History
    const history = useHistory({ shapes: [], comments: [] });

    // Generate ID
    const generateId = useCallback(
        () => `shape_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
        []
    );

    // Load PDF
    useEffect(() => {
        loadPdf(
            "http://127.0.0.1:8000/uploads/classwork/2025-2026/syllabus/syllabus-1767502754-HlF3xLYy9I.pdf"
        );
    }, []);

    const loadPdf = useCallback(
        async (url) => {
            setIsLoading(true);
            setLoadingProgress(0);
            try {
                const loadingTask = pdfjsLib.getDocument(url);
                const pdfDoc = await loadingTask.promise;
                setPdf(pdfDoc);
                setNumPages(pdfDoc.numPages);

                // Render all pages sequentially
                for (let i = 1; i <= pdfDoc.numPages; i++) {
                    try {
                        const page = await pdfDoc.getPage(i);
                        await renderPage(page, i, BASE_SCALE * zoom);

                        // Update progress
                        const progress = Math.round(
                            (i / pdfDoc.numPages) * 100
                        );
                        setLoadingProgress(progress);
                    } catch (error) {
                        console.error(`Error loading page ${i}:`, error);
                    }
                }
            } catch (error) {
                console.error("Error loading PDF:", error);
            } finally {
                setIsLoading(false);
                setLoadingProgress(100);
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

    // Re-render PDF when zoom changes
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

    // Drawing functions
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

    // Update selected shape properties
    const updateSelectedShapeProperties = useCallback((newProperties) => {
        if (!selectedShapeId) return;
        
        setShapes(prevShapes => 
            prevShapes.map(shape => {
                if (shape.id === selectedShapeId) {
                    return { 
                        ...shape, 
                        properties: { 
                            ...(shape.properties || defaultShapeProperties), 
                            ...newProperties 
                        } 
                    };
                }
                return shape;
            })
        );
    }, [selectedShapeId, defaultShapeProperties]);

    // Update all shapes with new default properties
    const updateAllShapesProperties = useCallback((newProperties) => {
        setShapes(prevShapes => 
            prevShapes.map(shape => ({
                ...shape,
                properties: { 
                    ...(shape.properties || defaultShapeProperties), 
                    ...newProperties 
                }
            }))
        );
    }, [defaultShapeProperties]);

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
                // Add properties to new shape
                properties: { ...defaultShapeProperties },
            };

            setDrawing(newDrawing);
            setSelectedShapeId(null);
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
            defaultShapeProperties,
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
            setSelectedShapeId(newShape.id);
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

    // Handle shape selection with click
    const handleShapeClick = useCallback((shapeId, e) => {
        e.stopPropagation();
        setSelectedShapeId(shapeId);
    }, []);

    // Handle click on background to deselect
    const handleBackgroundClick = useCallback(() => {
        setSelectedShapeId(null);
    }, []);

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

            // Handle aspect ratio locking
            if (shape.properties?.lockAspectRatio && shape.type !== SHAPE_TYPES.LINE) {
                const originalRatio = width / height;
                
                switch (resizeHandle) {
                    case "nw":
                    case "se":
                        // Maintain aspect ratio for opposite corners
                        const dx = normalizedPoint.x - newNormalized.x1;
                        const dy = normalizedPoint.y - newNormalized.y1;
                        if (Math.abs(dx) > Math.abs(dy * originalRatio)) {
                            newNormalized.x2 = newNormalized.x1 + dx;
                            newNormalized.y2 = newNormalized.y1 + dx / originalRatio;
                        } else {
                            newNormalized.y2 = newNormalized.y1 + dy;
                            newNormalized.x2 = newNormalized.x1 + dy * originalRatio;
                        }
                        break;
                    case "ne":
                    case "sw":
                        const dx2 = normalizedPoint.x - newNormalized.x1;
                        const dy2 = normalizedPoint.y - newNormalized.y1;
                        if (Math.abs(dx2) > Math.abs(dy2 * originalRatio)) {
                            newNormalized.x2 = newNormalized.x1 + dx2;
                            newNormalized.y1 = newNormalized.y2 - dx2 / originalRatio;
                        } else {
                            newNormalized.y1 = newNormalized.y2 - dy2;
                            newNormalized.x2 = newNormalized.x1 + dy2 * originalRatio;
                        }
                        break;
                    default:
                        break;
                }
            } else {
                // Normal resizing without aspect ratio lock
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
            }

            const updatedShapes = shapes.map((s) =>
                s.id === selectedShapeId
                    ? { ...s, normalized: newNormalized }
                    : s
            );
            setShapes(updatedShapes);
        },
        [isResizing, selectedShapeId, shapes, activeTransform, resizeHandle, getNormalizedPoint]
    );

    const finishResizing = useCallback(() => {
        if (isResizing) {
            setIsResizing(false);
            setResizeHandle(null);
            history.push({ shapes, comments });
        }
    }, [isResizing, shapes, comments, history]);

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

    const addComment = useCallback(() => {
        if (!selectedShapeId || !commentText.trim()) return;

        const newComment = {
            id: generateId(),
            shapeId: selectedShapeId,
            text: commentText,
            createdAt: new Date().toISOString(),
        };

        const newComments = [...comments, newComment];
        setComments(newComments);
        setCommentText("");

        history.push({ shapes, comments: newComments });
    }, [selectedShapeId, commentText, shapes, comments, history, generateId]);

    const undo = useCallback(() => {
        const previous = history.undo();
        if (previous) {
            setShapes(previous.shapes);
            setComments(previous.comments);
        }
    }, [history]);

    const redo = useCallback(() => {
        const next = history.redo();
        if (next) {
            setShapes(next.shapes);
            setComments(next.comments);
        }
    }, [history]);

    // Memoized calculations
    const getShapeDisplayProps = useCallback(
        (shape) => {
            const currentScale = BASE_SCALE * zoom;
            const properties = shape.properties || defaultShapeProperties;

            if (shape.type === SHAPE_TYPES.LINE) {
                const { x1, y1, x2, y2 } = shape.normalized;
                return {
                    x1: x1 * currentScale,
                    y1: y1 * currentScale,
                    x2: x2 * currentScale,
                    y2: y2 * currentScale,
                    strokeWidth: shape.strokeWidth,
                    opacity: properties.opacity / 100,
                    strokeDasharray: properties.strokeDasharray || shape.strokeDasharray,
                    strokeLinecap: properties.strokeLinecap,
                    strokeLinejoin: properties.strokeLinejoin,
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
                    opacity: properties.opacity / 100,
                    fill: properties.fillColor,
                    fillOpacity: properties.fillOpacity / 100,
                    strokeDasharray: properties.strokeDasharray || shape.strokeDasharray,
                    strokeLinecap: properties.strokeLinecap,
                    strokeLinejoin: properties.strokeLinejoin,
                };
            } else if (shape.type === SHAPE_TYPES.RECTANGLE) {
                const { x1, y1, x2, y2 } = shape.normalized;
                return {
                    x: Math.min(x1, x2) * currentScale,
                    y: Math.min(y1, y2) * currentScale,
                    width: Math.abs(x2 - x1) * currentScale,
                    height: Math.abs(y2 - y1) * currentScale,
                    strokeWidth: shape.strokeWidth,
                    opacity: properties.opacity / 100,
                    fill: properties.fillColor,
                    fillOpacity: properties.fillOpacity / 100,
                    strokeDasharray: properties.strokeDasharray || shape.strokeDasharray,
                    strokeLinecap: properties.strokeLinecap,
                    strokeLinejoin: properties.strokeLinejoin,
                    rx: 2, // Rounded corners
                    ry: 2,
                };
            }

            return {};
        },
        [zoom, defaultShapeProperties]
    );

    const selectedShape = useMemo(
        () => shapes.find((shape) => shape.id === selectedShapeId),
        [shapes, selectedShapeId]
    );

    const shapeComments = useMemo(
        () => comments.filter((comment) => comment.shapeId === selectedShapeId),
        [comments, selectedShapeId]
    );

    const exportData = useCallback(() => {
        const data = {
            shapes,
            comments,
            defaultShapeProperties,
            settings: {
                lineColor,
                circleColor,
                rectangleColor,
                strokeWidth,
                lineStyle,
            },
            metadata: {
                baseScale: BASE_SCALE,
                exportedAt: new Date().toISOString(),
                version: "1.0.0",
            },
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `pdf-annotations-${
            new Date().toISOString().split("T")[0]
        }.json`;
        a.click();
        URL.revokeObjectURL(url);
    }, [shapes, comments, defaultShapeProperties, lineColor, circleColor, rectangleColor, strokeWidth, lineStyle]);

    const totalShapes = useMemo(() => shapes.length, [shapes]);
    const totalComments = useMemo(() => comments.length, [comments]);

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
                case "l":
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        updateSelectedShapeProperties({ 
                            lockAspectRatio: !selectedShape?.properties?.lockAspectRatio 
                        });
                    }
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedShapeId, selectedShape, deleteSelectedShape, duplicateSelectedShape, undo, redo, updateSelectedShapeProperties]);

    // Handle global mouse up for resizing
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (isResizing) {
                finishResizing();
            }
        };

        window.addEventListener("mouseup", handleGlobalMouseUp);
        return () => window.removeEventListener("mouseup", handleGlobalMouseUp);
    }, [isResizing, finishResizing]);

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

    // Active shape bounding box and handles
    const getActiveShapeBounds = useCallback((shape) => {
        const display = getShapeDisplayProps(shape);
        
        if (shape.type === SHAPE_TYPES.LINE) {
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
    }, [getShapeDisplayProps]);

    // Render shape with properties
    const renderShape = useCallback((shape, display, isSelected) => {
        const properties = shape.properties || defaultShapeProperties;
        
        // Apply shadow filter
        const filter = properties.shadow ? 
            `drop-shadow(${properties.shadowBlur}px ${properties.shadowBlur}px ${properties.shadowBlur}px ${properties.shadowColor})` : 
            'none';

        if (shape.type === SHAPE_TYPES.LINE) {
            return (
                <line
                    x1={display.x1}
                    y1={display.y1}
                    x2={display.x2}
                    y2={display.y2}
                    stroke={shape.stroke}
                    strokeWidth={display.strokeWidth}
                    strokeDasharray={display.strokeDasharray}
                    strokeLinecap={display.strokeLinecap}
                    strokeLinejoin={display.strokeLinejoin}
                    opacity={display.opacity}
                    filter={filter}
                    onClick={(e) => handleShapeClick(shape.id, e)}
                    style={{ cursor: "pointer" }}
                />
            );
        } else if (shape.type === SHAPE_TYPES.CIRCLE) {
            return (
                <>
                    {/* Fill */}
                    <circle
                        cx={display.cx}
                        cy={display.cy}
                        r={display.r}
                        fill={display.fill}
                        fillOpacity={display.fillOpacity}
                        opacity={display.opacity}
                        filter={filter}
                        onClick={(e) => handleShapeClick(shape.id, e)}
                        style={{ cursor: "pointer" }}
                    />
                    {/* Stroke */}
                    <circle
                        cx={display.cx}
                        cy={display.cy}
                        r={display.r}
                        stroke={shape.stroke}
                        strokeWidth={display.strokeWidth}
                        strokeDasharray={display.strokeDasharray}
                        strokeLinecap={display.strokeLinecap}
                        strokeLinejoin={display.strokeLinejoin}
                        fill="none"
                        opacity={display.opacity}
                        filter={filter}
                        onClick={(e) => handleShapeClick(shape.id, e)}
                        style={{ cursor: "pointer" }}
                    />
                </>
            );
        } else if (shape.type === SHAPE_TYPES.RECTANGLE) {
            return (
                <>
                    {/* Fill */}
                    <rect
                        x={display.x}
                        y={display.y}
                        width={display.width}
                        height={display.height}
                        rx={display.rx}
                        ry={display.ry}
                        fill={display.fill}
                        fillOpacity={display.fillOpacity}
                        opacity={display.opacity}
                        filter={filter}
                        onClick={(e) => handleShapeClick(shape.id, e)}
                        style={{ cursor: "pointer" }}
                    />
                    {/* Stroke */}
                    <rect
                        x={display.x}
                        y={display.y}
                        width={display.width}
                        height={display.height}
                        rx={display.rx}
                        ry={display.ry}
                        stroke={shape.stroke}
                        strokeWidth={display.strokeWidth}
                        strokeDasharray={display.strokeDasharray}
                        strokeLinecap={display.strokeLinecap}
                        strokeLinejoin={display.strokeLinejoin}
                        fill="none"
                        opacity={display.opacity}
                        filter={filter}
                        onClick={(e) => handleShapeClick(shape.id, e)}
                        style={{ cursor: "pointer" }}
                    />
                </>
            );
        }
        return null;
    }, [handleShapeClick, defaultShapeProperties]);

    if (isLoading) {
        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100vh",
                    flexDirection: "column",
                    gap: 16,
                }}
            >
                <Spin size="large" indicator={<LoadingOutlined spin />} />
                <Text type="secondary">Loading PDF document...</Text>
                <Progress
                    percent={loadingProgress}
                    size="small"
                    style={{ width: 300 }}
                    strokeColor={{
                        "0%": "#108ee9",
                        "100%": "#87d068",
                    }}
                />
            </div>
        );
    }

    return (
        <div style={{ minHeight: "100vh", backgroundColor: "#f5f5f5" }}>
            {/* Header */}
            <Card
                size="small"
                style={{
                    marginBottom: 16,
                    borderRadius: 8,
                    background:
                        "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                }}
                bodyStyle={{ padding: "12px 24px" }}
            >
                <Row justify="space-between" align="middle">
                    <Col>
                        <Space>
                            <FileTextOutlined
                                style={{ color: "white", fontSize: 24 }}
                            />
                            <Title
                                level={4}
                                style={{ color: "white", margin: 0 }}
                            >
                                PDF Annotator
                            </Title>
                            <Tag color="white" style={{ color: "#764ba2" }}>
                                {totalShapes} Shapes • {totalComments} Comments
                                • {numPages} Pages
                            </Tag>
                            {selectedShapeId && (
                                <Tag color="purple" style={{ margin: 0 }}>
                                    <EditOutlined /> Active Shape
                                </Tag>
                            )}
                        </Space>
                    </Col>

                    <Col>
                        <Space>
                            <Button
                                icon={<UndoOutlined />}
                                onClick={undo}
                                disabled={!history.canUndo}
                                style={{
                                    color: "white",
                                    borderColor: "rgba(255,255,255,0.3)",
                                }}
                                ghost
                            />
                            <Button
                                icon={<RedoOutlined />}
                                onClick={redo}
                                disabled={!history.canRedo}
                                style={{
                                    color: "white",
                                    borderColor: "rgba(255,255,255,0.3)",
                                }}
                                ghost
                            />
                            <Button
                                icon={<DownloadOutlined />}
                                onClick={exportData}
                                style={{
                                    color: "white",
                                    borderColor: "rgba(255,255,255,0.3)",
                                }}
                                ghost
                            >
                                Export
                            </Button>
                        </Space>
                    </Col>
                </Row>
            </Card>

            <div style={{ padding: "0 24px" }}>
                <Row gutter={24}>
                    {/* Left Sidebar - Tools */}
                    <Col xs={24} md={6} lg={4}>
                        <Card
                            title="Tools"
                            size="small"
                            style={{ marginBottom: 16, borderRadius: 8 }}
                            bodyStyle={{ padding: 16 }}
                        >
                            <Space
                                direction="vertical"
                                style={{ width: "100%" }}
                            >
                                <Tooltip title="Select Tool (Esc)">
                                    <Button
                                        type={
                                            tool === SHAPE_TYPES.SELECT
                                                ? "primary"
                                                : "default"
                                        }
                                        onClick={() =>
                                            setTool(SHAPE_TYPES.SELECT)
                                        }
                                        icon={<SelectOutlined />}
                                        block
                                    >
                                        Select
                                    </Button>
                                </Tooltip>

                                <Tooltip title="Draw Line (L)">
                                    <Button
                                        type={
                                            tool === SHAPE_TYPES.LINE
                                                ? "primary"
                                                : "default"
                                        }
                                        onClick={() =>
                                            setTool(SHAPE_TYPES.LINE)
                                        }
                                        icon={<LineOutlined />}
                                        block
                                        style={{ borderColor: lineColor }}
                                    >
                                        Line
                                    </Button>
                                </Tooltip>

                                <Tooltip title="Draw Circle (C)">
                                    <Button
                                        type={
                                            tool === SHAPE_TYPES.CIRCLE
                                                ? "primary"
                                                : "default"
                                        }
                                        onClick={() =>
                                            setTool(SHAPE_TYPES.CIRCLE)
                                        }
                                        icon={<InfoCircleOutlined />}
                                        block
                                        style={{ borderColor: circleColor }}
                                    >
                                        Circle
                                    </Button>
                                </Tooltip>

                                <Tooltip title="Draw Rectangle (R)">
                                    <Button
                                        type={
                                            tool === SHAPE_TYPES.RECTANGLE
                                                ? "primary"
                                                : "default"
                                        }
                                        onClick={() =>
                                            setTool(SHAPE_TYPES.RECTANGLE)
                                        }
                                        icon={<AppstoreOutlined />}
                                        block
                                        style={{ borderColor: rectangleColor }}
                                    >
                                        Rectangle
                                    </Button>
                                </Tooltip>

                                <Divider style={{ margin: "12px 0" }} />

                                {selectedShapeId && (
                                    <>
                                        <Alert
                                            message="Active Shape"
                                            description={
                                                <Space
                                                    direction="vertical"
                                                    size={0}
                                                >
                                                    <Text type="secondary">
                                                        Type:{" "}
                                                        {selectedShape?.type}
                                                    </Text>
                                                    <Text type="secondary">
                                                        Page:{" "}
                                                        {selectedShape?.page}
                                                    </Text>
                                                    <Text type="secondary">
                                                        Comments:{" "}
                                                        {shapeComments.length}
                                                    </Text>
                                                </Space>
                                            }
                                            type="info"
                                            showIcon
                                        />
                                        <Space
                                            direction="vertical"
                                            style={{ width: "100%" }}
                                        >
                                            <Button
                                                icon={<CopyOutlined />}
                                                onClick={duplicateSelectedShape}
                                                block
                                            >
                                                Duplicate (Ctrl+D)
                                            </Button>
                                            <Button
                                                danger
                                                icon={<DeleteOutlined />}
                                                onClick={deleteSelectedShape}
                                                block
                                            >
                                                Delete (Del)
                                            </Button>
                                        </Space>
                                        <Divider style={{ margin: "12px 0" }} />
                                    </>
                                )}

                                <Tooltip title="Toggle Shapes Visibility">
                                    <Button
                                        icon={
                                            visibleShapes ? (
                                                <EyeOutlined />
                                            ) : (
                                                <EyeInvisibleOutlined />
                                            )
                                        }
                                        onClick={() =>
                                            setVisibleShapes(!visibleShapes)
                                        }
                                        block
                                    >
                                        {visibleShapes
                                            ? "Hide Shapes"
                                            : "Show Shapes"}
                                    </Button>
                                </Tooltip>

                                <Tooltip title="Show Page Navigator">
                                    <Button
                                        icon={<HistoryOutlined />}
                                        onClick={() =>
                                            setShowPageNavigator(
                                                !showPageNavigator
                                            )
                                        }
                                        block
                                    >
                                        Page Navigator
                                    </Button>
                                </Tooltip>
                            </Space>
                        </Card>

                        {/* Page Navigator */}
                        {showPageNavigator && (
                            <Card
                                title="Page Navigator"
                                size="small"
                                style={{
                                    marginBottom: 16,
                                    borderRadius: 8,
                                    maxHeight: 400,
                                    overflowY: "auto",
                                }}
                                bodyStyle={{ padding: 16 }}
                            >
                                <List
                                    size="small"
                                    dataSource={Array.from(
                                        { length: numPages },
                                        (_, i) => i + 1
                                    )}
                                    renderItem={(pageNum) => (
                                        <List.Item
                                            style={{
                                                cursor: "pointer",
                                                padding: "8px 12px",
                                                margin: "4px 0",
                                                borderRadius: 4,
                                                backgroundColor:
                                                    pageStats[pageNum]?.shapes >
                                                    0
                                                        ? "#f6ffed"
                                                        : "transparent",
                                                border:
                                                    pageStats[pageNum]?.shapes >
                                                    0
                                                        ? "1px solid #b7eb8f"
                                                        : "1px solid #f0f0f0",
                                            }}
                                            onClick={() =>
                                                scrollToPage(pageNum)
                                            }
                                            extra={
                                                <Space>
                                                    <Badge
                                                        count={
                                                            pageStats[pageNum]
                                                                ?.shapes || 0
                                                        }
                                                        size="small"
                                                    />
                                                    <Badge
                                                        count={
                                                            pageStats[pageNum]
                                                                ?.comments || 0
                                                        }
                                                        size="small"
                                                        color="blue"
                                                    />
                                                </Space>
                                            }
                                        >
                                            <Text>Page {pageNum}</Text>
                                        </List.Item>
                                    )}
                                />
                            </Card>
                        )}

                        {/* Zoom Controls */}
                        <Card
                            title="Zoom Controls"
                            size="small"
                            style={{ borderRadius: 8 }}
                            bodyStyle={{ padding: 16 }}
                        >
                            <Space
                                direction="vertical"
                                style={{ width: "100%" }}
                            >
                                <Row gutter={8} align="middle">
                                    <Col flex="none">
                                        <Button
                                            icon={<MinusOutlined />}
                                            onClick={zoomOut}
                                            size="small"
                                        />
                                    </Col>
                                    <Col flex="auto">
                                        <Slider
                                            min={50}
                                            max={500}
                                            value={zoom * 100}
                                            onChange={(value) =>
                                                handleZoom(value / 100)
                                            }
                                            tooltip={{
                                                formatter: (value) =>
                                                    `${value}%`,
                                            }}
                                        />
                                    </Col>
                                    <Col flex="none">
                                        <Button
                                            icon={<PlusOutlined />}
                                            onClick={zoomIn}
                                            size="small"
                                        />
                                    </Col>
                                </Row>

                                <Space.Compact block>
                                    <Button
                                        onClick={zoomTo100}
                                        size="small"
                                        block
                                    >
                                        100%
                                    </Button>
                                    <Button
                                        icon={<ExpandOutlined />}
                                        onClick={zoomToFit}
                                        size="small"
                                    />
                                    <Button
                                        icon={<SettingOutlined />}
                                        onClick={() => setShowSettings(true)}
                                        size="small"
                                    />
                                </Space.Compact>

                                <div style={{ textAlign: "center" }}>
                                    <Text strong style={{ fontSize: 16 }}>
                                        {Math.round(zoom * 100)}%
                                    </Text>
                                </div>
                            </Space>
                        </Card>
                    </Col>

                    {/* Main Content - PDF Viewer */}
                    <Col xs={24} md={12} lg={14}>
                        <Card
                            title={
                                <Space>
                                    <span>Document Viewer</span>
                                    <Badge
                                        count={totalShapes}
                                        style={{ backgroundColor: "#52c41a" }}
                                    />
                                    <Badge
                                        count={totalComments}
                                        style={{ backgroundColor: "#1890ff" }}
                                    />
                                    {selectedShapeId && (
                                        <Badge
                                            count="Active"
                                            style={{ backgroundColor: "#722ed1" }}
                                        />
                                    )}
                                </Space>
                            }
                            style={{
                                marginBottom: 16,
                                borderRadius: 8,
                                maxHeight: "calc(100vh - 200px)",
                                overflowY: "auto",
                            }}
                            bodyStyle={{ padding: 16 }}
                            ref={pagesContainerRef}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    gap: 32,
                                }}
                            >
                                {Array.from(
                                    { length: numPages },
                                    (_, i) => i + 1
                                ).map((pageNum) => (
                                    <div
                                        key={pageNum}
                                        ref={(el) => {
                                            if (el) {
                                                containerRefs.current[pageNum] =
                                                    el;
                                            }
                                        }}
                                        style={{
                                            position: "relative",
                                            boxShadow:
                                                "0 4px 20px rgba(0,0,0,0.08)",
                                            borderRadius: 8,
                                            overflow: "hidden",
                                            backgroundColor: "white",
                                            transition: "all 0.3s",
                                            width: "100%",
                                            display: "flex",
                                            justifyContent: "center",
                                        }}
                                    >
                                        <div style={{ position: "relative" }}>
                                            <canvas
                                                ref={(el) => {
                                                    if (el) {
                                                        canvasRefs.current[
                                                            pageNum
                                                        ] = el;
                                                    }
                                                }}
                                                style={{ display: "block" }}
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
                                                    position: "absolute",
                                                    top: 0,
                                                    left: 0,
                                                    cursor: isResizing ? "grabbing" : isDrawing
                                                        ? "crosshair"
                                                        : tool ===
                                                          SHAPE_TYPES.SELECT
                                                        ? "default"
                                                        : "crosshair",
                                                    pointerEvents: "auto",
                                                    opacity: visibleShapes
                                                        ? 1
                                                        : 0,
                                                }}
                                                onClick={handleBackgroundClick}
                                                onMouseDown={(e) =>
                                                    tool === SHAPE_TYPES.SELECT
                                                        ? null
                                                        : startDrawing(
                                                              e,
                                                              pageNum
                                                          )
                                                }
                                                onMouseMove={(e) => {
                                                    if (isResizing) {
                                                        handleResize(e, pageNum);
                                                    } else if (isDrawing) {
                                                        draw(e, pageNum);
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
                                                        const properties = shape.properties || defaultShapeProperties;

                                                        return (
                                                            <g key={shape.id}>
                                                                {/* Render the shape with properties */}
                                                                {renderShape(shape, display, isSelected)}
                                                                
                                                                {/* Render active shape overlay if selected */}
                                                                {isSelected && (
                                                                    <>
                                                                        {/* Bounding box */}
                                                                        <rect
                                                                            x={bounds.x}
                                                                            y={bounds.y}
                                                                            width={bounds.width}
                                                                            height={bounds.height}
                                                                            stroke="#722ed1"
                                                                            strokeWidth="1"
                                                                            strokeDasharray="4,2"
                                                                            fill="transparent"
                                                                        />
                                                                        
                                                                        {/* Resize handles */}
                                                                        <>
                                                                            {/* Corner handles for all shapes */}
                                                                            <circle
                                                                                cx={bounds.x}
                                                                                cy={bounds.y}
                                                                                r="4"
                                                                                fill="white"
                                                                                stroke="#722ed1"
                                                                                strokeWidth="2"
                                                                                cursor={shape.type === SHAPE_TYPES.LINE ? "crosshair" : "nwse-resize"}
                                                                                onMouseDown={(e) =>
                                                                                    startResizing(e, "nw", shape)
                                                                                }
                                                                            />
                                                                            <circle
                                                                                cx={bounds.x + bounds.width}
                                                                                cy={bounds.y}
                                                                                r="4"
                                                                                fill="white"
                                                                                stroke="#722ed1"
                                                                                strokeWidth="2"
                                                                                cursor={shape.type === SHAPE_TYPES.LINE ? "crosshair" : "nesw-resize"}
                                                                                onMouseDown={(e) =>
                                                                                    startResizing(e, "ne", shape)
                                                                                }
                                                                            />
                                                                            <circle
                                                                                cx={bounds.x}
                                                                                cy={bounds.y + bounds.height}
                                                                                r="4"
                                                                                fill="white"
                                                                                stroke="#722ed1"
                                                                                strokeWidth="2"
                                                                                cursor={shape.type === SHAPE_TYPES.LINE ? "crosshair" : "nesw-resize"}
                                                                                onMouseDown={(e) =>
                                                                                    startResizing(e, "sw", shape)
                                                                                }
                                                                            />
                                                                            <circle
                                                                                cx={bounds.x + bounds.width}
                                                                                cy={bounds.y + bounds.height}
                                                                                r="4"
                                                                                fill="white"
                                                                                stroke="#722ed1"
                                                                                strokeWidth="2"
                                                                                cursor={shape.type === SHAPE_TYPES.LINE ? "crosshair" : "nwse-resize"}
                                                                                onMouseDown={(e) =>
                                                                                    startResizing(e, "se", shape)
                                                                                }
                                                                            />
                                                                            
                                                                            {/* Edge handles for rectangles only */}
                                                                            {shape.type === SHAPE_TYPES.RECTANGLE && (
                                                                                <>
                                                                                    <circle
                                                                                        cx={bounds.x + bounds.width / 2}
                                                                                        cy={bounds.y}
                                                                                        r="3"
                                                                                        fill="white"
                                                                                        stroke="#722ed1"
                                                                                        strokeWidth="2"
                                                                                        cursor="ns-resize"
                                                                                        onMouseDown={(e) =>
                                                                                            startResizing(e, "n", shape)
                                                                                        }
                                                                                    />
                                                                                    <circle
                                                                                        cx={bounds.x + bounds.width / 2}
                                                                                        cy={bounds.y + bounds.height}
                                                                                        r="3"
                                                                                        fill="white"
                                                                                        stroke="#722ed1"
                                                                                        strokeWidth="2"
                                                                                        cursor="ns-resize"
                                                                                        onMouseDown={(e) =>
                                                                                            startResizing(e, "s", shape)
                                                                                        }
                                                                                    />
                                                                                    <circle
                                                                                        cx={bounds.x}
                                                                                        cy={bounds.y + bounds.height / 2}
                                                                                        r="3"
                                                                                        fill="white"
                                                                                        stroke="#722ed1"
                                                                                        strokeWidth="2"
                                                                                        cursor="ew-resize"
                                                                                        onMouseDown={(e) =>
                                                                                            startResizing(e, "w", shape)
                                                                                        }
                                                                                    />
                                                                                    <circle
                                                                                        cx={bounds.x + bounds.width}
                                                                                        cy={bounds.y + bounds.height / 2}
                                                                                        r="3"
                                                                                        fill="white"
                                                                                        stroke="#722ed1"
                                                                                        strokeWidth="2"
                                                                                        cursor="ew-resize"
                                                                                        onMouseDown={(e) =>
                                                                                            startResizing(e, "e", shape)
                                                                                        }
                                                                                    />
                                                                                </>
                                                                            )}
                                                                            
                                                                            {/* Line endpoints - special handles for lines */}
                                                                            {shape.type === SHAPE_TYPES.LINE && (
                                                                                <>
                                                                                    <circle
                                                                                        cx={display.x1}
                                                                                        cy={display.y1}
                                                                                        r="6"
                                                                                        fill="white"
                                                                                        stroke="#722ed1"
                                                                                        strokeWidth="2"
                                                                                        cursor="move"
                                                                                        onMouseDown={(e) =>
                                                                                            startResizing(e, "start", shape)
                                                                                        }
                                                                                    />
                                                                                    <circle
                                                                                        cx={display.x2}
                                                                                        cy={display.y2}
                                                                                        r="6"
                                                                                        fill="white"
                                                                                        stroke="#722ed1"
                                                                                        strokeWidth="2"
                                                                                        cursor="move"
                                                                                        onMouseDown={(e) =>
                                                                                            startResizing(e, "end", shape)
                                                                                        }
                                                                                    />
                                                                                </>
                                                                            )}
                                                                            
                                                                            {/* Aspect ratio lock indicator */}
                                                                            {properties.lockAspectRatio && shape.type !== SHAPE_TYPES.LINE && (
                                                                                <text
                                                                                    x={bounds.x + bounds.width / 2}
                                                                                    y={bounds.y - 10}
                                                                                    textAnchor="middle"
                                                                                    fill="#722ed1"
                                                                                    fontSize="12"
                                                                                    fontWeight="bold"
                                                                                >
                                                                                    <tspan dy="0">🔒</tspan>
                                                                                </text>
                                                                            )}
                                                                        </>
                                                                    </>
                                                                )}
                                                                
                                                                {/* Comment indicator */}
                                                                {shapeCommentsCount > 0 && (
                                                                    <circle
                                                                        cx={
                                                                            shape.type === SHAPE_TYPES.LINE
                                                                                ? display.x2
                                                                                : shape.type === SHAPE_TYPES.CIRCLE
                                                                                ? display.cx + display.r
                                                                                : display.x + display.width
                                                                        }
                                                                        cy={
                                                                            shape.type === SHAPE_TYPES.LINE
                                                                                ? display.y2
                                                                                : shape.type === SHAPE_TYPES.CIRCLE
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
                                                    drawing.page === pageNum &&
                                                    isDrawing &&
                                                    (() => {
                                                        const currentScale =
                                                            BASE_SCALE * zoom;
                                                        const display = {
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
                                                                    cx={cx}
                                                                    cy={cy}
                                                                    r={r}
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

                                        {/* Page header with stats */}
                                        <div
                                            style={{
                                                position: "absolute",
                                                top: 12,
                                                left: 12,
                                                background: "rgba(0,0,0,0.8)",
                                                color: "white",
                                                padding: "8px 16px",
                                                borderRadius: 20,
                                                fontSize: 14,
                                                fontWeight: 500,
                                                pointerEvents: "none",
                                                backdropFilter: "blur(4px)",
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 8,
                                            }}
                                        >
                                            <Text
                                                strong
                                                style={{ color: "white" }}
                                            >
                                                Page {pageNum}
                                            </Text>
                                            {pageStats[pageNum]?.shapes > 0 && (
                                                <Badge
                                                    count={
                                                        pageStats[pageNum]
                                                            ?.shapes
                                                    }
                                                    size="small"
                                                />
                                            )}
                                            {pageStats[pageNum]?.comments >
                                                0 && (
                                                <Badge
                                                    count={
                                                        pageStats[pageNum]
                                                            ?.comments
                                                    }
                                                    size="small"
                                                    color="blue"
                                                />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </Col>

                    {/* Right Sidebar - Comments, Properties & Details */}
                    <Col xs={24} md={6} lg={6}>
                        <Tabs
                            defaultActiveKey="properties"
                            style={{ marginBottom: 16 }}
                        >
                            <TabPane tab="Properties" key="properties">
                                <Card
                                    size="small"
                                    style={{ borderRadius: 8 }}
                                    bodyStyle={{ padding: 0 }}
                                >
                                    {selectedShapeId ? (
                                        <div style={{ padding: 16 }}>
                                            <div style={{ marginBottom: 16 }}>
                                                <Text strong>
                                                    Active Shape:{" "}
                                                    {selectedShape?.type}
                                                </Text>
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: 8,
                                                        marginTop: 8,
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            width: 20,
                                                            height: 20,
                                                            backgroundColor:
                                                                selectedShape.stroke,
                                                            border: "2px solid #722ed1",
                                                            borderRadius: 4,
                                                        }}
                                                    />
                                                    <Text>
                                                        Stroke:{" "}
                                                        {selectedShape.stroke}
                                                    </Text>
                                                </div>
                                            </div>

                                            <Collapse 
                                                defaultActiveKey={['general', 'fill', 'appearance']}
                                                size="small"
                                            >
                                                <Panel header="General Properties" key="general">
                                                    <Space direction="vertical" style={{ width: "100%" }}>
                                                        <div>
                                                            <Text type="secondary">Opacity</Text>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                <OpacityOutlined />
                                                                <Slider
                                                                    min={0}
                                                                    max={100}
                                                                    value={selectedShape.properties?.opacity || defaultShapeProperties.opacity}
                                                                    onChange={(value) => updateSelectedShapeProperties({ opacity: value })}
                                                                    style={{ flex: 1 }}
                                                                />
                                                                <InputNumber
                                                                    min={0}
                                                                    max={100}
                                                                    value={selectedShape.properties?.opacity || defaultShapeProperties.opacity}
                                                                    onChange={(value) => updateSelectedShapeProperties({ opacity: value })}
                                                                    style={{ width: 60 }}
                                                                    formatter={value => `${value}%`}
                                                                />
                                                            </div>
                                                        </div>
                                                        
                                                        <div>
                                                            <Text type="secondary">Stroke Width</Text>
                                                            <Slider
                                                                min={1}
                                                                max={20}
                                                                value={selectedShape.strokeWidth}
                                                                onChange={(value) => {
                                                                    const updatedShapes = shapes.map(s => 
                                                                        s.id === selectedShapeId ? { ...s, strokeWidth: value } : s
                                                                    );
                                                                    setShapes(updatedShapes);
                                                                }}
                                                            />
                                                        </div>
                                                        
                                                        <div>
                                                            <Text type="secondary">Line Style</Text>
                                                            <Select
                                                                value={selectedShape.properties?.strokeDasharray || selectedShape.strokeDasharray || "none"}
                                                                onChange={(value) => updateSelectedShapeProperties({ strokeDasharray: value })}
                                                                style={{ width: "100%" }}
                                                            >
                                                                {LINE_STYLES.map((style) => (
                                                                    <Option key={style.value} value={style.dasharray}>
                                                                        {style.label}
                                                                    </Option>
                                                                ))}
                                                            </Select>
                                                        </div>
                                                    </Space>
                                                </Panel>
                                                
                                                {selectedShape.type !== SHAPE_TYPES.LINE && (
                                                    <Panel header="Fill Properties" key="fill">
                                                        <Space direction="vertical" style={{ width: "100%" }}>
                                                            <div>
                                                                <Text type="secondary">Fill Color</Text>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                    <ColorPicker
                                                                        value={selectedShape.properties?.fillColor || defaultShapeProperties.fillColor}
                                                                        onChange={(color) => updateSelectedShapeProperties({ 
                                                                            fillColor: color.toHexString() 
                                                                        })}
                                                                        size="small"
                                                                    />
                                                                    <Input
                                                                        value={selectedShape.properties?.fillColor || defaultShapeProperties.fillColor}
                                                                        onChange={(e) => updateSelectedShapeProperties({ 
                                                                            fillColor: e.target.value 
                                                                        })}
                                                                        size="small"
                                                                        style={{ flex: 1 }}
                                                                    />
                                                                </div>
                                                            </div>
                                                            
                                                            <div>
                                                                <Text type="secondary">Fill Opacity</Text>
                                                                <Slider
                                                                    min={0}
                                                                    max={100}
                                                                    value={selectedShape.properties?.fillOpacity || defaultShapeProperties.fillOpacity}
                                                                    onChange={(value) => updateSelectedShapeProperties({ fillOpacity: value })}
                                                                />
                                                            </div>
                                                        </Space>
                                                    </Panel>
                                                )}
                                                
                                                <Panel header="Appearance" key="appearance">
                                                    <Space direction="vertical" style={{ width: "100%" }}>
                                                        <Checkbox
                                                            checked={selectedShape.properties?.lockAspectRatio || false}
                                                            onChange={(e) => updateSelectedShapeProperties({ 
                                                                lockAspectRatio: e.target.checked 
                                                            })}
                                                        >
                                                            <Space>
                                                                {selectedShape.properties?.lockAspectRatio ? (
                                                                    <LockOutlined />
                                                                ) : (
                                                                    <UnlockOutlined />
                                                                )}
                                                                <Text>Lock Aspect Ratio (Ctrl+L)</Text>
                                                            </Space>
                                                        </Checkbox>
                                                        
                                                        <Checkbox
                                                            checked={selectedShape.properties?.showBoundingBox !== false}
                                                            onChange={(e) => updateSelectedShapeProperties({ 
                                                                showBoundingBox: e.target.checked 
                                                            })}
                                                        >
                                                            <Space>
                                                                <BorderOuterOutlined />
                                                                <Text>Show Bounding Box</Text>
                                                            </Space>
                                                        </Checkbox>
                                                        
                                                        <Checkbox
                                                            checked={selectedShape.properties?.shadow || false}
                                                            onChange={(e) => updateSelectedShapeProperties({ 
                                                                shadow: e.target.checked 
                                                            })}
                                                        >
                                                            <Space>
                                                                <ControlOutlined />
                                                                <Text>Shadow Effect</Text>
                                                            </Space>
                                                        </Checkbox>
                                                        
                                                        {selectedShape.properties?.shadow && (
                                                            <div>
                                                                <Text type="secondary">Shadow Blur</Text>
                                                                <Slider
                                                                    min={0}
                                                                    max={20}
                                                                    value={selectedShape.properties?.shadowBlur || defaultShapeProperties.shadowBlur}
                                                                    onChange={(value) => updateSelectedShapeProperties({ 
                                                                        shadowBlur: value 
                                                                    })}
                                                                />
                                                            </div>
                                                        )}
                                                        
                                                        <div>
                                                            <Text type="secondary">Rotation</Text>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                <RotateRightOutlined />
                                                                <Slider
                                                                    min={0}
                                                                    max={360}
                                                                    value={selectedShape.properties?.rotation || 0}
                                                                    onChange={(value) => updateSelectedShapeProperties({ 
                                                                        rotation: value 
                                                                    })}
                                                                    style={{ flex: 1 }}
                                                                />
                                                                <InputNumber
                                                                    min={0}
                                                                    max={360}
                                                                    value={selectedShape.properties?.rotation || 0}
                                                                    onChange={(value) => updateSelectedShapeProperties({ 
                                                                        rotation: value 
                                                                    })}
                                                                    style={{ width: 60 }}
                                                                    formatter={value => `${value}°`}
                                                                />
                                                            </div>
                                                        </div>
                                                    </Space>
                                                </Panel>
                                            </Collapse>

                                            <Divider style={{ margin: "12px 0" }} />
                                            
                                            <TextArea
                                                placeholder="Type your comment here..."
                                                value={commentText}
                                                onChange={(e) =>
                                                    setCommentText(
                                                        e.target.value
                                                    )
                                                }
                                                rows={2}
                                                style={{ marginBottom: 12 }}
                                                autoSize={{
                                                    minRows: 2,
                                                    maxRows: 4,
                                                }}
                                            />
                                            <Button
                                                type="primary"
                                                onClick={addComment}
                                                icon={<CommentOutlined />}
                                                block
                                            >
                                                Add Comment
                                            </Button>
                                        </div>
                                    ) : (
                                        <Empty
                                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                                            description={
                                                <div>
                                                    <Text type="secondary">
                                                        Select a shape to edit its properties
                                                    </Text>
                                                    <div style={{ marginTop: 8 }}>
                                                        <Tag color="purple">Click on any shape</Tag>
                                                        <Tag color="blue">Adjust properties here</Tag>
                                                    </div>
                                                </div>
                                            }
                                            style={{ padding: 40 }}
                                        />
                                    )}
                                </Card>
                            </TabPane>

                            <TabPane tab="Comments" key="comments">
                                <Card
                                    size="small"
                                    style={{ borderRadius: 8 }}
                                    bodyStyle={{ padding: 0 }}
                                >
                                    {selectedShapeId ? (
                                        <div style={{ padding: 16 }}>
                                            {shapeComments.length > 0 ? (
                                                <>
                                                    <Text strong style={{ marginBottom: 8, display: 'block' }}>
                                                        Comments ({shapeComments.length})
                                                    </Text>
                                                    <List
                                                        size="small"
                                                        dataSource={shapeComments}
                                                        renderItem={(comment) => (
                                                            <List.Item
                                                                style={{
                                                                    padding: "8px 0",
                                                                    borderBottom: "1px solid #f0f0f0",
                                                                }}
                                                                actions={[
                                                                    <Button
                                                                        type="text"
                                                                        danger
                                                                        size="small"
                                                                        icon={<DeleteOutlined />}
                                                                        onClick={() => {
                                                                            setComments(
                                                                                (prev) =>
                                                                                    prev.filter(
                                                                                        (c) =>
                                                                                            c.id !== comment.id
                                                                                    )
                                                                            );
                                                                        }}
                                                                    />,
                                                                ]}
                                                            >
                                                                <div style={{ width: "100%" }}>
                                                                    <Text
                                                                        style={{
                                                                            fontSize: 12,
                                                                            color: "#666",
                                                                        }}
                                                                    >
                                                                        {new Date(
                                                                            comment.createdAt
                                                                        ).toLocaleString()}
                                                                    </Text>
                                                                    <Text
                                                                        style={{
                                                                            display: "block",
                                                                            marginTop: 4,
                                                                        }}
                                                                    >
                                                                        {comment.text}
                                                                    </Text>
                                                                </div>
                                                            </List.Item>
                                                        )}
                                                    />
                                                    <Divider style={{ margin: "12px 0" }} />
                                                </>
                                            ) : (
                                                <Empty
                                                    description="No comments yet"
                                                    style={{ padding: "20px 0" }}
                                                />
                                            )}
                                            
                                            <TextArea
                                                placeholder="Type your comment here..."
                                                value={commentText}
                                                onChange={(e) => setCommentText(e.target.value)}
                                                rows={3}
                                                style={{ marginTop: 8 }}
                                                autoSize={{ minRows: 3, maxRows: 6 }}
                                            />
                                            <Button
                                                type="primary"
                                                onClick={addComment}
                                                icon={<CommentOutlined />}
                                                block
                                                style={{ marginTop: 12 }}
                                            >
                                                Add Comment
                                            </Button>
                                        </div>
                                    ) : (
                                        <Empty
                                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                                            description="Select a shape to view comments"
                                            style={{ padding: 40 }}
                                        />
                                    )}
                                </Card>
                            </TabPane>

                            <TabPane tab="History" key="history">
                                <Card size="small" style={{ borderRadius: 8 }}>
                                    <Space direction="vertical" style={{ width: "100%" }}>
                                        <Alert
                                            message="Undo/Redo History"
                                            description={`${history.current.shapes.length} shapes • ${history.current.comments.length} comments`}
                                            type="info"
                                            showIcon
                                        />
                                        <Button
                                            icon={<HistoryOutlined />}
                                            onClick={() => {
                                                setShapes(history.current.shapes);
                                                setComments(history.current.comments);
                                            }}
                                            block
                                        >
                                            Restore Current State
                                        </Button>
                                    </Space>
                                </Card>
                            </TabPane>

                            <TabPane tab="All Shapes" key="shapes">
                                <Card
                                    size="small"
                                    style={{
                                        borderRadius: 8,
                                        maxHeight: 400,
                                        overflowY: "auto",
                                    }}
                                >
                                    {shapes.length === 0 ? (
                                        <Empty description="No shapes yet" />
                                    ) : (
                                        <List
                                            size="small"
                                            dataSource={shapes}
                                            renderItem={(shape) => {
                                                const shapeCommentsCount = comments.filter(
                                                    (c) => c.shapeId === shape.id
                                                ).length;
                                                const isActive = shape.id === selectedShapeId;
                                                const properties = shape.properties || defaultShapeProperties;
                                                
                                                return (
                                                    <List.Item
                                                        style={{
                                                            cursor: "pointer",
                                                            backgroundColor: isActive
                                                                ? "#f9f0ff"
                                                                : "transparent",
                                                            border: isActive
                                                                ? "1px solid #722ed1"
                                                                : "1px solid #f0f0f0",
                                                            padding: "8px 12px",
                                                            margin: "4px 0",
                                                            borderRadius: 4,
                                                        }}
                                                        onClick={() => {
                                                            setSelectedShapeId(shape.id);
                                                            scrollToPage(shape.page);
                                                        }}
                                                    >
                                                        <Space direction="vertical" size={0} style={{ width: "100%" }}>
                                                            <Space>
                                                                <div
                                                                    style={{
                                                                        width: 12,
                                                                        height: 12,
                                                                        backgroundColor: shape.stroke,
                                                                        border: isActive ? "2px solid #722ed1" : "none",
                                                                        borderRadius: "50%",
                                                                    }}
                                                                />
                                                                <Text strong style={{ textTransform: 'capitalize' }}>
                                                                    {shape.type}
                                                                </Text>
                                                                {properties.lockAspectRatio && shape.type !== SHAPE_TYPES.LINE && (
                                                                    <LockOutlined style={{ fontSize: 10, color: '#722ed1' }} />
                                                                )}
                                                            </Space>
                                                            <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>
                                                                Page {shape.page} • {shapeCommentsCount} comments
                                                                {properties.opacity < 100 && (
                                                                    <span> • {properties.opacity}% opacity</span>
                                                                )}
                                                                {properties.fillColor !== 'transparent' && shape.type !== SHAPE_TYPES.LINE && (
                                                                    <span> • Fill: {properties.fillColor}</span>
                                                                )}
                                                                {isActive && (
                                                                    <Tag
                                                                        color="purple"
                                                                        style={{
                                                                            marginLeft: 4,
                                                                            fontSize: 10,
                                                                        }}
                                                                    >
                                                                        Active
                                                                    </Tag>
                                                                )}
                                                            </div>
                                                        </Space>
                                                    </List.Item>
                                                );
                                            }}
                                        />
                                    )}
                                </Card>
                            </TabPane>

                            <TabPane tab="Page Stats" key="stats">
                                <Card size="small" style={{ borderRadius: 8 }}>
                                    <List
                                        size="small"
                                        dataSource={Array.from(
                                            { length: numPages },
                                            (_, i) => i + 1
                                        )}
                                        renderItem={(pageNum) => (
                                            <List.Item
                                                extra={
                                                    <Space>
                                                        <Tag color="green">
                                                            {pageStats[pageNum]?.shapes || 0} shapes
                                                        </Tag>
                                                        <Tag color="blue">
                                                            {pageStats[pageNum]?.comments || 0} comments
                                                        </Tag>
                                                    </Space>
                                                }
                                            >
                                                <Text strong>Page {pageNum}</Text>
                                            </List.Item>
                                        )}
                                    />
                                </Card>
                            </TabPane>
                        </Tabs>
                    </Col>
                </Row>
            </div>

            {/* Settings Modal - Enhanced with Default Properties */}
            <Modal
                title="Settings"
                open={showSettings}
                onCancel={() => setShowSettings(false)}
                footer={[
                    <Button key="cancel" onClick={() => setShowSettings(false)}>
                        Close
                    </Button>,
                    <Button
                        key="reset"
                        onClick={() => {
                            setLineColor(DEFAULT_COLORS.line);
                            setCircleColor(DEFAULT_COLORS.circle);
                            setRectangleColor(DEFAULT_COLORS.rectangle);
                            setStrokeWidth(2);
                            setLineStyle("solid");
                            setDefaultShapeProperties({
                                opacity: 100,
                                fillColor: DEFAULT_COLORS.fill,
                                fillOpacity: 20,
                                showBoundingBox: true,
                                lockAspectRatio: false,
                                rotation: 0,
                                strokeDasharray: "none",
                                strokeLinecap: "round",
                                strokeLinejoin: "round",
                                shadow: false,
                                shadowColor: "#00000040",
                                shadowBlur: 3,
                            });
                        }}
                    >
                        Reset All
                    </Button>,
                ]}
                width={500}
            >
                <Tabs defaultActiveKey="drawing">
                    <TabPane tab="Drawing Tools" key="drawing">
                        <Space direction="vertical" style={{ width: "100%" }}>
                            <div>
                                <Text strong>Line Color:</Text>
                                <ColorPicker
                                    value={lineColor}
                                    onChange={(color) => setLineColor(color.toHexString())}
                                    style={{ marginLeft: 8 }}
                                />
                            </div>

                            <div>
                                <Text strong>Circle Color:</Text>
                                <ColorPicker
                                    value={circleColor}
                                    onChange={(color) => setCircleColor(color.toHexString())}
                                    style={{ marginLeft: 8 }}
                                />
                            </div>

                            <div>
                                <Text strong>Rectangle Color:</Text>
                                <ColorPicker
                                    value={rectangleColor}
                                    onChange={(color) => setRectangleColor(color.toHexString())}
                                    style={{ marginLeft: 8 }}
                                />
                            </div>

                            <div>
                                <Text strong>Default Stroke Width: {strokeWidth}px</Text>
                                <Slider
                                    min={1}
                                    max={10}
                                    value={strokeWidth}
                                    onChange={setStrokeWidth}
                                />
                            </div>

                            <div>
                                <Text strong>Default Line Style:</Text>
                                <Select
                                    value={lineStyle}
                                    onChange={setLineStyle}
                                    style={{ width: "100%", marginTop: 8 }}
                                >
                                    {LINE_STYLES.map((style) => (
                                        <Option key={style.value} value={style.value}>
                                            {style.label}
                                        </Option>
                                    ))}
                                </Select>
                            </div>
                        </Space>
                    </TabPane>
                    
                    <TabPane tab="Default Properties" key="properties">
                        <Space direction="vertical" style={{ width: "100%" }}>
                            <div>
                                <Text strong>Default Opacity: {defaultShapeProperties.opacity}%</Text>
                                <Slider
                                    min={0}
                                    max={100}
                                    value={defaultShapeProperties.opacity}
                                    onChange={(value) => setDefaultShapeProperties(prev => ({ ...prev, opacity: value }))}
                                />
                            </div>
                            
                            <div>
                                <Text strong>Default Fill Color:</Text>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                                    <ColorPicker
                                        value={defaultShapeProperties.fillColor}
                                        onChange={(color) => setDefaultShapeProperties(prev => ({ ...prev, fillColor: color.toHexString() }))}
                                    />
                                    <Input
                                        value={defaultShapeProperties.fillColor}
                                        onChange={(e) => setDefaultShapeProperties(prev => ({ ...prev, fillColor: e.target.value }))}
                                        style={{ flex: 1 }}
                                    />
                                </div>
                            </div>
                            
                            <div>
                                <Text strong>Default Fill Opacity: {defaultShapeProperties.fillOpacity}%</Text>
                                <Slider
                                    min={0}
                                    max={100}
                                    value={defaultShapeProperties.fillOpacity}
                                    onChange={(value) => setDefaultShapeProperties(prev => ({ ...prev, fillOpacity: value }))}
                                />
                            </div>
                            
                            <div>
                                <Checkbox
                                    checked={defaultShapeProperties.showBoundingBox}
                                    onChange={(e) => setDefaultShapeProperties(prev => ({ ...prev, showBoundingBox: e.target.checked }))}
                                >
                                    Show Bounding Box by Default
                                </Checkbox>
                            </div>
                            
                            <div>
                                <Checkbox
                                    checked={defaultShapeProperties.lockAspectRatio}
                                    onChange={(e) => setDefaultShapeProperties(prev => ({ ...prev, lockAspectRatio: e.target.checked }))}
                                >
                                    Lock Aspect Ratio by Default
                                </Checkbox>
                            </div>
                            
                            <Button
                                type="primary"
                                onClick={() => updateAllShapesProperties(defaultShapeProperties)}
                                block
                                style={{ marginTop: 16 }}
                            >
                                Apply to All Existing Shapes
                            </Button>
                        </Space>
                    </TabPane>
                </Tabs>
            </Modal>

            {/* Floating Action Buttons */}
            <FloatButton.Group shape="circle" style={{ right: 24, bottom: 24 }}>
                <FloatButton
                    icon={<SettingOutlined />}
                    tooltip="Settings"
                    onClick={() => setShowSettings(true)}
                />
                <FloatButton
                    icon={visibleShapes ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                    tooltip={visibleShapes ? "Hide Shapes" : "Show Shapes"}
                    onClick={() => setVisibleShapes(!visibleShapes)}
                />
                <FloatButton
                    icon={<DownloadOutlined />}
                    tooltip="Export"
                    onClick={exportData}
                />
                {selectedShapeId && selectedShape?.properties?.lockAspectRatio && (
                    <FloatButton
                        icon={<LockOutlined />}
                        tooltip="Aspect Ratio Locked"
                        type="primary"
                        badge={{ count: "🔒", color: 'purple' }}
                    />
                )}
                {selectedShapeId && (
                    <FloatButton
                        icon={<CopyOutlined />}
                        tooltip="Duplicate Shape (Ctrl+D)"
                        onClick={duplicateSelectedShape}
                    />
                )}
                <FloatButton
                    icon={<VerticalAlignTopOutlined />}
                    tooltip="Scroll to Top"
                    onClick={() => scrollToPage(1)}
                />
                <FloatButton.BackTop visibilityHeight={100} />
            </FloatButton.Group>

            {/* Status Bar */}
            <Affix offsetBottom={0}>
                <div
                    style={{
                        background: "rgba(0,0,0,0.9)",
                        color: "white",
                        padding: "8px 24px",
                        fontSize: 12,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        backdropFilter: "blur(10px)",
                        zIndex: 1000,
                        borderTop: "1px solid rgba(255,255,255,0.1)",
                    }}
                >
                    <Space>
                        <Text type="secondary" style={{ color: "rgba(255,255,255,0.7)" }}>
                            Tool: <Text style={{ color: "white" }}>{tool}</Text>
                        </Text>
                        <Text type="secondary" style={{ color: "rgba(255,255,255,0.7)" }}>
                            Pages: <Text style={{ color: "white" }}>{numPages}</Text>
                        </Text>
                        <Text type="secondary" style={{ color: "rgba(255,255,255,0.7)" }}>
                            Zoom: <Text style={{ color: "white" }}>{Math.round(zoom * 100)}%</Text>
                        </Text>
                        {selectedShapeId && selectedShape?.properties?.opacity !== 100 && (
                            <Text type="secondary" style={{ color: "rgba(255,255,255,0.7)" }}>
                                Opacity: <Text style={{ color: "white" }}>{selectedShape?.properties?.opacity}%</Text>
                            </Text>
                        )}
                    </Space>
                    <Space>
                        <Text type="secondary" style={{ color: "rgba(255,255,255,0.7)" }}>
                            Shapes: <Text style={{ color: "white" }}>{totalShapes}</Text>
                        </Text>
                        <Text type="secondary" style={{ color: "rgba(255,255,255,0.7)" }}>
                            Comments: <Text style={{ color: "white" }}>{totalComments}</Text>
                        </Text>
                        {selectedShapeId ? (
                            <Space>
                                <Tag color="purple" style={{ margin: 0 }}>
                                    <EditOutlined /> Active Shape
                                </Tag>
                                {selectedShape?.properties?.lockAspectRatio && (
                                    <Tag color="purple" style={{ margin: 0 }}>
                                        <LockOutlined /> Locked
                                    </Tag>
                                )}
                                <Button
                                    size="small"
                                    type="primary"
                                    ghost
                                    icon={<ArrowsAltOutlined />}
                                    onClick={() => {
                                        const shape = shapes.find(s => s.id === selectedShapeId);
                                        if (shape) scrollToPage(shape.page);
                                    }}
                                >
                                    View
                                </Button>
                                <Button
                                    size="small"
                                    type="primary"
                                    ghost
                                    icon={<CopyOutlined />}
                                    onClick={duplicateSelectedShape}
                                >
                                    Duplicate
                                </Button>
                            </Space>
                        ) : (
                            <Tag color="default" style={{ margin: 0 }}>
                                No Selection
                            </Tag>
                        )}
                        <Button
                            size="small"
                            type="primary"
                            ghost
                            onClick={() => scrollToPage(1)}
                        >
                            First Page
                        </Button>
                    </Space>
                </div>
            </Affix>
        </div>
    );
}