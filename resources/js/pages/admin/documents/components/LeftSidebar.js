import React, { useState, useEffect, useRef, useMemo } from "react";
import {
    Button,
    Tooltip,
    Tag,
    Select,
    Spin,
    Badge,
    message,
    Typography,
    Switch,
    Empty,
} from "antd";
import {
    RightOutlined,
    LeftOutlined,
    RobotOutlined,
    FileImageOutlined,
    FilePdfOutlined,
    EditFilled,
    CloudUploadOutlined,
    SyncOutlined,
    CheckCircleOutlined,
    ExclamationCircleOutlined,
    CommentOutlined,
    QuestionCircleOutlined,
    HighlightOutlined,
    BulbOutlined,
    CheckCircleOutlined as TodoIcon,
    ExclamationCircleOutlined as ImportantIcon,
    BookOutlined,
    FileTextOutlined,
    BulbFilled,
    CalendarOutlined,
    UserOutlined,
    TeamOutlined,
    MenuOutlined,
    AppstoreOutlined,
    EyeOutlined,
    EyeInvisibleOutlined,
    SearchOutlined,
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
} from "@ant-design/icons";

const { Text } = Typography;

const LeftSidebar = ({
    currentPage,
    totalPages,
    onPageChange,
    pageThumbnails,
    pdfScale,
    shapes,
    notes,
    isVisible = true,
    onToggleVisibility,
}) => {
    const [collapsed, setCollapsed] = useState(false);
    const [everenData, setEverenData] = useState({});
    const [loadingEveren, setLoadingEveren] = useState(false);
    const [savingEveren, setSavingEveren] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState("idle");
    const [selectedFilter, setSelectedFilter] = useState("all");
    const [isAnimating, setIsAnimating] = useState(false);
    const [sidebarClass, setSidebarClass] = useState("");
    const [viewMode, setViewMode] = useState("preview");
    const [showAnnotations, setShowAnnotations] = useState(true);
    const [tocSearch, setTocSearch] = useState("");
    const [editingToc, setEditingToc] = useState(null);
    const [tempTocTitle, setTempTocTitle] = useState("");
    const sidebarRef = useRef(null);

    // Dynamic Table of Contents - initialized with sample data but can be extended
    const [tableOfContents, setTableOfContents] = useState([
        {
            page: 1,
            title: "Title Page",
            type: "title",
            icon: <FileTextOutlined />,
            color: "#1890ff",
            description: "Document Title & Author Information",
            sections: [
                "Document Title: 'Advanced PDF Annotation System'",
                "Author: PDF Annotator Pro Team",
                "Version: 2.0.1",
                "Date: 2024",
            ],
            isCustom: false,
        },
        {
            page: 2,
            title: "Abstract",
            type: "abstract",
            icon: <BulbFilled />,
            color: "#52c41a",
            description: "Executive Summary & Overview",
            sections: [
                "Purpose: Interactive PDF annotation tool",
                "Features: Multi-page annotation, AI analysis",
                "Technologies: React, PDF.js, Ant Design",
            ],
            isCustom: false,
        },
        {
            page: 3,
            title: "Introduction",
            type: "introduction",
            icon: <BookOutlined />,
            color: "#722ed1",
            description: "Background & Problem Statement",
            sections: [
                "Background: Digital document collaboration",
                "Problem: Lack of comprehensive annotation tools",
                "Solution: This annotation system",
            ],
            isCustom: false,
        },
        {
            page: 4,
            title: "Methodology",
            type: "methodology",
            icon: <CalendarOutlined />,
            color: "#fa8c16",
            description: "Approach & Implementation Details",
            sections: [
                "Approach: Component-based architecture",
                "Tools: React hooks, SVG rendering",
                "AI Integration: Everen AI analysis",
            ],
            isCustom: false,
        },
        {
            page: 5,
            title: "Results",
            type: "results",
            icon: <TeamOutlined />,
            color: "#f759ab",
            description: "Findings & Performance Metrics",
            sections: [
                "Performance: Real-time rendering",
                "Accuracy: 98% shape recognition",
                "User Experience: Intuitive interface",
            ],
            isCustom: false,
        },
        {
            page: 6,
            title: "Discussion",
            type: "discussion",
            icon: <CommentOutlined />,
            color: "#36cfc9",
            description: "Analysis & Interpretation",
            sections: [
                "Analysis: User feedback summary",
                "Limitations: Browser compatibility",
                "Future Work: Mobile app development",
            ],
            isCustom: false,
        },
    ]);

    // Get all pages that have TOC entries
    const tocPages = useMemo(() => {
        return tableOfContents.map((item) => item.page);
    }, [tableOfContents]);

    // Get TOC entry for current page
    const getCurrentPageTocEntry = useMemo(() => {
        return tableOfContents.find((toc) => toc.page === currentPage) || null;
    }, [currentPage, tableOfContents]);

    // Get previous TOC entry for jump
    const getPreviousTocEntry = useMemo(() => {
        const currentIndex = tableOfContents.findIndex(
            (toc) => toc.page === currentPage
        );
        if (currentIndex > 0) {
            return tableOfContents[currentIndex - 1];
        }
        return null;
    }, [currentPage, tableOfContents]);

    // Get next TOC entry for jump
    const getNextTocEntry = useMemo(() => {
        const currentIndex = tableOfContents.findIndex(
            (toc) => toc.page === currentPage
        );
        if (currentIndex >= 0 && currentIndex < tableOfContents.length - 1) {
            return tableOfContents[currentIndex + 1];
        }
        return null;
    }, [currentPage, tableOfContents]);

    // Filter TOC based on search
    const filteredToc = useMemo(() => {
        if (!tocSearch.trim()) return tableOfContents;

        const searchLower = tocSearch.toLowerCase();
        return tableOfContents.filter(
            (toc) =>
                toc.title.toLowerCase().includes(searchLower) ||
                toc.description.toLowerCase().includes(searchLower) ||
                toc.page.toString().includes(tocSearch)
        );
    }, [tableOfContents, tocSearch]);

    // Handle visibility animations
    useEffect(() => {
        if (!isVisible) {
            setSidebarClass("sidebar-exit");
            const timer = setTimeout(() => {
                setSidebarClass("sidebar-exit-active");
            }, 10);
            return () => clearTimeout(timer);
        } else {
            setSidebarClass("sidebar-enter");
            const timer = setTimeout(() => {
                setSidebarClass("sidebar-enter-active");
            }, 10);
            return () => clearTimeout(timer);
        }
    }, [isVisible]);

    // Handle collapse animation
    useEffect(() => {
        setIsAnimating(true);
        const timer = setTimeout(() => {
            setIsAnimating(false);
        }, 300);
        return () => clearTimeout(timer);
    }, [collapsed]);

    // Function to jump to TOC navigation
    const handleTocNavigation = (direction) => {
        if (direction === "prev" && getPreviousTocEntry) {
            onPageChange(getPreviousTocEntry.page);
        } else if (direction === "next" && getNextTocEntry) {
            onPageChange(getNextTocEntry.page);
        }
    };

    // Function to add custom TOC entry for current page
    const handleAddTocEntry = () => {
        // Check if current page already has a TOC entry
        const existingEntry = tableOfContents.find(
            (toc) => toc.page === currentPage
        );
        if (existingEntry) {
            message.warning("This page already has a Table of Contents entry!");
            return;
        }

        const newTocEntry = {
            page: currentPage,
            title: `Page ${currentPage}`,
            type: "custom",
            icon: <FileTextOutlined />,
            color: "#8c8c8c",
            description: "Custom section",
            sections: [`Content for page ${currentPage}`],
            isCustom: true,
        };

        setTableOfContents((prev) => {
            const newToc = [...prev, newTocEntry];
            // Sort by page number
            return newToc.sort((a, b) => a.page - b.page);
        });

        message.success(`Added TOC entry for page ${currentPage}`);
    };

    // Function to edit TOC entry
    const handleEditTocEntry = (page) => {
        const entry = tableOfContents.find((toc) => toc.page === page);
        if (entry) {
            setEditingToc(page);
            setTempTocTitle(entry.title);
        }
    };

    // Function to save edited TOC entry
    const handleSaveTocEdit = (page) => {
        if (!tempTocTitle.trim()) {
            message.error("Title cannot be empty");
            return;
        }

        setTableOfContents((prev) =>
            prev.map((toc) =>
                toc.page === page ? { ...toc, title: tempTocTitle.trim() } : toc
            )
        );
        setEditingToc(null);
        message.success("TOC entry updated");
    };

    // Function to delete custom TOC entry
    const handleDeleteTocEntry = (page) => {
        setTableOfContents((prev) =>
            prev.filter((toc) => !(toc.page === page && toc.isCustom))
        );
        message.success("Custom TOC entry removed");
    };

    // Calculate annotations for each page
    const getPageAnnotations = (pageNum) => {
        const pageShapes = shapes[pageNum] || [];
        const pageNotes = notes[pageNum] || [];

        const regularNotes = pageNotes.filter((note) => !note.shapeId);
        const shapeNotes = pageNotes.filter((note) => note.shapeId);

        const comments = regularNotes.filter((note) => note.type === "comment");
        const questions = regularNotes.filter(
            (note) => note.type === "question"
        );
        const highlights = regularNotes.filter(
            (note) => note.type === "highlight"
        );
        const ideas = regularNotes.filter((note) => note.type === "idea");
        const todos = regularNotes.filter((note) => note.type === "todo");
        const important = regularNotes.filter(
            (note) => note.type === "important"
        );

        return {
            total: pageShapes.length + pageNotes.length,
            shapes: pageShapes.length,
            notes: pageNotes.length,
            regularNotes: regularNotes.length,
            shapeNotes: shapeNotes.length,
            comments: comments.length,
            questions: questions.length,
            highlights: highlights.length,
            ideas: ideas.length,
            todos: todos.length,
            important: important.length,
        };
    };

    // Get total annotations across all pages
    const getAllAnnotations = () => {
        let totalShapes = 0;
        let totalNotes = 0;
        let totalRegularNotes = 0;
        let totalShapeNotes = 0;

        const noteTypeCounts = {
            comment: 0,
            question: 0,
            highlight: 0,
            idea: 0,
            todo: 0,
            important: 0,
        };

        Object.keys(shapes).forEach((pageNum) => {
            totalShapes += shapes[pageNum]?.length || 0;
        });

        Object.keys(notes).forEach((pageNum) => {
            const pageNotes = notes[pageNum] || [];
            totalNotes += pageNotes.length;

            pageNotes.forEach((note) => {
                if (!note.shapeId) totalRegularNotes++;
                else totalShapeNotes++;

                if (noteTypeCounts[note.type]) {
                    noteTypeCounts[note.type]++;
                }
            });
        });

        return {
            total: totalShapes + totalNotes,
            shapes: totalShapes,
            notes: totalNotes,
            regularNotes: totalRegularNotes,
            shapeNotes: totalShapeNotes,
            noteTypeCounts,
        };
    };

    // Get Everen AI analysis score color
    const getScoreColor = (score) => {
        if (score >= 80) return "#52c41a";
        if (score >= 60) return "#faad14";
        return "#ff4d4f";
    };

    // Get auto-save status indicator
    const getAutoSaveStatus = () => {
        switch (autoSaveStatus) {
            case "saving":
                return {
                    text: "Saving...",
                    color: "#faad14",
                    icon: <SyncOutlined spin />,
                };
            case "saved":
                return {
                    text: "Saved",
                    color: "#52c41a",
                    icon: <CheckCircleOutlined />,
                };
            case "error":
                return {
                    text: "Error",
                    color: "#ff4d4f",
                    icon: <ExclamationCircleOutlined />,
                };
            default:
                return {
                    text: "Auto-save enabled",
                    color: "#1890ff",
                    icon: <CloudUploadOutlined />,
                };
        }
    };

    const handleToggleCollapse = () => {
        if (isAnimating) return;
        setCollapsed(!collapsed);
    };

    // Get main sidebar class
    const getSidebarClassName = () => {
        let className = `left-sidebar ${sidebarClass}`;
        if (collapsed) className += " collapsed";
        if (isAnimating) className += " animating";
        return className;
    };

    const allAnnotations = getAllAnnotations();
    const aiPagesCount = Object.values(everenData).filter(
        (data) => data && data.hasEverenData
    ).length;
    const autoSaveInfo = getAutoSaveStatus();

    // Check if current page is in TOC
    const isCurrentPageInToc = tocPages.includes(currentPage);

    if (collapsed) {
        return (
            <div className={getSidebarClassName()} ref={sidebarRef}>
                <Tooltip title="Expand Sidebar" placement="right">
                    <Button
                        type="text"
                        icon={<RightOutlined />}
                        onClick={handleToggleCollapse}
                        className="sidebar-toggle-btn"
                        disabled={isAnimating}
                    />
                </Tooltip>

                <Tooltip title="Page Preview" placement="right">
                    <Button
                        type="text"
                        icon={<FileImageOutlined />}
                        className={`sidebar-icon-btn ${
                            viewMode === "preview" ? "active" : ""
                        }`}
                        onClick={() => setViewMode("preview")}
                    />
                </Tooltip>

                <Tooltip title="Table of Contents" placement="right">
                    <Button
                        type="text"
                        icon={<BookOutlined />}
                        className={`sidebar-icon-btn ${
                            viewMode === "toc" ? "active" : ""
                        }`}
                        onClick={() => setViewMode("toc")}
                    />
                </Tooltip>

                {isCurrentPageInToc && (
                    <Tooltip
                        title="Current page has TOC entry"
                        placement="right"
                    >
                        <Badge
                            dot
                            status="success"
                            className="toc-dot-indicator"
                        />
                    </Tooltip>
                )}

                <Tooltip title="Everen AI Analysis" placement="right">
                    <div className="ai-indicator-collapsed">
                        <RobotOutlined className="ai-icon" />
                        <Badge
                            count={aiPagesCount}
                            size="small"
                            className="ai-badge"
                        />
                    </div>
                </Tooltip>
            </div>
        );
    }

    return (
        <div className={getSidebarClassName()} ref={sidebarRef}>
            {/* Header */}
            <div className="sidebar-header">
                <div className="header-content">
                    <div className="header-left">
                        <FileImageOutlined className="header-icon" />
                        <div className="header-title">
                            {viewMode === "preview"
                                ? "Page Preview"
                                : "Table of Contents"}
                        </div>
                        <Badge
                            count={allAnnotations.total}
                            size="small"
                            className="total-annotations-badge"
                        />
                    </div>
                    <div className="header-actions">
                        <Tooltip title="Hide Annotations">
                            <Switch
                                size="small"
                                checked={showAnnotations}
                                onChange={setShowAnnotations}
                                checkedChildren={<EyeOutlined />}
                                unCheckedChildren={<EyeInvisibleOutlined />}
                                className="annotations-toggle"
                            />
                        </Tooltip>
                        <Tooltip title="Collapse Sidebar" placement="left">
                            <Button
                                type="text"
                                size="small"
                                icon={<LeftOutlined />}
                                onClick={handleToggleCollapse}
                                className="sidebar-toggle-btn"
                                disabled={isAnimating}
                            />
                        </Tooltip>
                    </div>
                </div>

                {/* View Mode Toggle */}
                <div className="view-mode-toggle">
                    <Button
                        type={viewMode === "preview" ? "primary" : "text"}
                        size="small"
                        icon={<AppstoreOutlined />}
                        onClick={() => setViewMode("preview")}
                        className="view-mode-btn"
                    >
                        Preview
                    </Button>
                    <Button
                        type={viewMode === "toc" ? "primary" : "text"}
                        size="small"
                        icon={<MenuOutlined />}
                        onClick={() => setViewMode("toc")}
                        className="view-mode-btn"
                    >
                        Contents
                    </Button>
                </div>

                {/* TOC Navigation Quick Actions */}
                {viewMode === "toc" && (
                    <div className="toc-quick-nav">
                        <div className="toc-search">
                            <SearchOutlined />
                            <input
                                type="text"
                                placeholder="Search TOC..."
                                value={tocSearch}
                                onChange={(e) => setTocSearch(e.target.value)}
                                className="toc-search-input"
                            />
                            {tocSearch && (
                                <Button
                                    type="text"
                                    size="small"
                                    onClick={() => setTocSearch("")}
                                    className="clear-search-btn"
                                >
                                    Clear
                                </Button>
                            )}
                        </div>

                        {!isCurrentPageInToc && (
                            <Tooltip title="Add current page to TOC">
                                <Button
                                    type="primary"
                                    size="small"
                                    icon={<PlusOutlined />}
                                    onClick={handleAddTocEntry}
                                    className="add-toc-btn"
                                >
                                    Add Current Page
                                </Button>
                            </Tooltip>
                        )}
                    </div>
                )}

                {/* Current Page TOC Navigation */}
                {getCurrentPageTocEntry && (
                    <div className="current-toc-nav">
                        <div className="current-toc-info">
                            <span
                                style={{ color: getCurrentPageTocEntry.color }}
                            >
                                {getCurrentPageTocEntry.icon}
                            </span>
                            <Text
                                strong
                                style={{ color: "#fff", fontSize: "13px" }}
                            >
                                {getCurrentPageTocEntry.title}
                            </Text>
                        </div>
                        <div className="toc-nav-buttons">
                            {getPreviousTocEntry && (
                                <Tooltip
                                    title={`Previous: ${getPreviousTocEntry.title}`}
                                >
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<LeftOutlined />}
                                        onClick={() =>
                                            handleTocNavigation("prev")
                                        }
                                        className="toc-nav-btn"
                                    />
                                </Tooltip>
                            )}
                            {getNextTocEntry && (
                                <Tooltip
                                    title={`Next: ${getNextTocEntry.title}`}
                                >
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<RightOutlined />}
                                        onClick={() =>
                                            handleTocNavigation("next")
                                        }
                                        className="toc-nav-btn"
                                    />
                                </Tooltip>
                            )}
                        </div>
                    </div>
                )}

                {/* Auto-save status */}
            </div>

            {/* Main Content Area */}
            <div className="sidebar-content">
                {viewMode === "toc" ? (
                    // Table of Contents View
                    <div className="toc-view">
                        <div className="toc-header">
                            <BookOutlined className="toc-icon" />
                            <span className="toc-title">Table of Contents</span>
                            <Tag color="blue" className="toc-count">
                                {filteredToc.length} sections
                            </Tag>
                        </div>

                        <div className="toc-list">
                            {filteredToc.length === 0 ? (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description={
                                        tocSearch
                                            ? "No matching sections found"
                                            : "No table of contents available"
                                    }
                                    className="toc-empty"
                                />
                            ) : (
                                filteredToc.map((toc) => {
                                    const pageAnnotations = getPageAnnotations(
                                        toc.page
                                    );
                                    const isCurrent = currentPage === toc.page;

                                    return (
                                        <div
                                            key={toc.page}
                                            className={`toc-item ${
                                                isCurrent ? "current" : ""
                                            } ${toc.isCustom ? "custom" : ""}`}
                                            onClick={() => {
                                                onPageChange(toc.page);
                                                setViewMode("preview");
                                            }}
                                        >
                                            <div className="toc-item-main">
                                                <div
                                                    className="toc-item-icon"
                                                    style={{
                                                        background: toc.color,
                                                        color: "#fff",
                                                    }}
                                                >
                                                    {toc.icon}
                                                </div>
                                                <div className="toc-item-content">
                                                    <div className="toc-item-header">
                                                        {editingToc ===
                                                        toc.page ? (
                                                            <div className="toc-edit-input">
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        tempTocTitle
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setTempTocTitle(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className="toc-edit-field"
                                                                    onKeyDown={(
                                                                        e
                                                                    ) => {
                                                                        if (
                                                                            e.key ===
                                                                            "Enter"
                                                                        ) {
                                                                            handleSaveTocEdit(
                                                                                toc.page
                                                                            );
                                                                        } else if (
                                                                            e.key ===
                                                                            "Escape"
                                                                        ) {
                                                                            setEditingToc(
                                                                                null
                                                                            );
                                                                        }
                                                                    }}
                                                                    autoFocus
                                                                />
                                                                <Button
                                                                    type="text"
                                                                    size="small"
                                                                    icon={
                                                                        <CheckCircleOutlined />
                                                                    }
                                                                    onClick={() =>
                                                                        handleSaveTocEdit(
                                                                            toc.page
                                                                        )
                                                                    }
                                                                    className="toc-save-btn"
                                                                />
                                                                <Button
                                                                    type="text"
                                                                    size="small"
                                                                    icon={
                                                                        <ExclamationCircleOutlined />
                                                                    }
                                                                    onClick={() =>
                                                                        setEditingToc(
                                                                            null
                                                                        )
                                                                    }
                                                                    className="toc-cancel-btn"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div className="toc-item-title">
                                                                    {toc.title}
                                                                    {toc.isCustom && (
                                                                        <Tag
                                                                            color="default"
                                                                            size="small"
                                                                            className="custom-tag"
                                                                        >
                                                                            Custom
                                                                        </Tag>
                                                                    )}
                                                                </div>
                                                                <div className="toc-item-meta">
                                                                    <span className="toc-page-number">
                                                                        Page{" "}
                                                                        {
                                                                            toc.page
                                                                        }
                                                                    </span>
                                                                    {pageAnnotations.total >
                                                                        0 && (
                                                                        <Badge
                                                                            count={
                                                                                pageAnnotations.total
                                                                            }
                                                                            size="small"
                                                                            className="toc-annotation-badge"
                                                                        />
                                                                    )}
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                    <div className="toc-item-description">
                                                        {toc.description}
                                                    </div>

                                                    {/* Quick stats */}
                                                    {pageAnnotations.total >
                                                        0 &&
                                                        showAnnotations && (
                                                            <div className="toc-quick-stats">
                                                                {pageAnnotations.questions >
                                                                    0 && (
                                                                    <Tag
                                                                        color="orange"
                                                                        size="small"
                                                                    >
                                                                        {
                                                                            pageAnnotations.questions
                                                                        }{" "}
                                                                        ?
                                                                    </Tag>
                                                                )}
                                                                {pageAnnotations.comments >
                                                                    0 && (
                                                                    <Tag
                                                                        color="blue"
                                                                        size="small"
                                                                    >
                                                                        {
                                                                            pageAnnotations.comments
                                                                        }{" "}
                                                                        💬
                                                                    </Tag>
                                                                )}
                                                                {pageAnnotations.important >
                                                                    0 && (
                                                                    <Tag
                                                                        color="red"
                                                                        size="small"
                                                                    >
                                                                        {
                                                                            pageAnnotations.important
                                                                        }{" "}
                                                                        ⚠️
                                                                    </Tag>
                                                                )}
                                                            </div>
                                                        )}
                                                </div>
                                            </div>

                                            {/* Action buttons for custom entries */}
                                            {toc.isCustom && !editingToc && (
                                                <div className="toc-actions">
                                                    <Tooltip title="Edit title">
                                                        <Button
                                                            type="text"
                                                            size="small"
                                                            icon={
                                                                <EditOutlined />
                                                            }
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleEditTocEntry(
                                                                    toc.page
                                                                );
                                                            }}
                                                            className="toc-action-btn"
                                                        />
                                                    </Tooltip>
                                                    <Tooltip title="Delete">
                                                        <Button
                                                            type="text"
                                                            size="small"
                                                            icon={
                                                                <DeleteOutlined />
                                                            }
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteTocEntry(
                                                                    toc.page
                                                                );
                                                            }}
                                                            className="toc-action-btn"
                                                        />
                                                    </Tooltip>
                                                </div>
                                            )}

                                            {/* Current page indicator */}
                                            {isCurrent && (
                                                <div className="current-page-indicator">
                                                    <div className="current-page-marker" />
                                                    <span className="current-page-text">
                                                        Current
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                ) : (
                    // Page Preview View
                    <div className="preview-view">
                        {loadingEveren ? (
                            <div className="loading-container">
                                <Spin size="large" />
                                <div className="loading-text">
                                    Analyzing content with AI...
                                </div>
                            </div>
                        ) : (
                            <div className="pages-grid">
                                {Array.from(
                                    { length: totalPages },
                                    (_, i) => i + 1
                                ).map((page) => {
                                    const pageAnnotations =
                                        getPageAnnotations(page);
                                    const isCurrent = page === currentPage;
                                    const tocInfo = tableOfContents.find(
                                        (toc) => toc.page === page
                                    );
                                    const isTocPage = tocInfo !== undefined;

                                    return (
                                        <div
                                            key={page}
                                            className={`page-item ${
                                                isCurrent ? "current" : ""
                                            } ${isTocPage ? "has-toc" : ""}`}
                                            onClick={() => onPageChange(page)}
                                        >
                                            {/* Page Preview */}
                                            <div className="page-preview">
                                                {pageThumbnails[page] ? (
                                                    <img
                                                        src={
                                                            pageThumbnails[page]
                                                        }
                                                        alt={`Page ${page}`}
                                                        className="page-thumbnail"
                                                    />
                                                ) : (
                                                    <div className="page-placeholder">
                                                        <FilePdfOutlined className="placeholder-icon" />
                                                        <div className="placeholder-text">
                                                            Page {page}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Page Number */}
                                                <div
                                                    className={`page-number-badge ${
                                                        isCurrent
                                                            ? "current"
                                                            : ""
                                                    }`}
                                                >
                                                    {page}
                                                </div>

                                                {/* TOC Indicator */}
                                                {isTocPage && (
                                                    <div
                                                        className="toc-indicator"
                                                        style={{
                                                            background:
                                                                tocInfo.color,
                                                        }}
                                                    >
                                                        <BookOutlined
                                                            style={{
                                                                fontSize: 10,
                                                                color: "#fff",
                                                            }}
                                                        />
                                                    </div>
                                                )}

                                                {/* Annotation count */}
                                                {showAnnotations &&
                                                    pageAnnotations.total >
                                                        0 && (
                                                        <div className="annotation-count-badge">
                                                            <EditFilled className="annotation-icon" />
                                                            {
                                                                pageAnnotations.total
                                                            }
                                                        </div>
                                                    )}
                                            </div>

                                            {/* Page Info */}
                                            {showAnnotations && (
                                                <div className="page-info">
                                                    {/* TOC Title */}
                                                    {tocInfo ? (
                                                        <div className="page-title">
                                                            <div
                                                                className="page-title-icon"
                                                                style={{
                                                                    color: tocInfo.color,
                                                                }}
                                                            >
                                                                {tocInfo.icon}
                                                            </div>
                                                            <div className="page-title-text"  >
                                                                <Text strong  className="page-tile">
                                                                    {
                                                                        tocInfo.title
                                                                    }
                                                                </Text>
                                                                <Text
                                                                    type="secondary"
                                                                    className="page-description"
                                                                >
                                                                    {
                                                                        tocInfo.description
                                                                    }
                                                                </Text>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="page-title">
                                                            <div className="page-title-icon">
                                                                <FileTextOutlined />
                                                            </div>
                                                            <div className="page-title-text">
                                                                <Text strong>
                                                                    Page {page}
                                                                </Text>
                                                                <Text
                                                                    type="secondary"
                                                                    className="page-description"
                                                                >
                                                                    No TOC entry
                                                                </Text>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Annotations Summary */}
                                                    {pageAnnotations.total >
                                                        0 && (
                                                        <div className="annotations-summary">
                                                            <div className="annotations-stats">
                                                                <Tag
                                                                    color="blue"
                                                                    size="small"
                                                                >
                                                                    {
                                                                        pageAnnotations.notes
                                                                    }{" "}
                                                                    notes
                                                                </Tag>
                                                                <Tag
                                                                    color="green"
                                                                    size="small"
                                                                >
                                                                    {
                                                                        pageAnnotations.shapes
                                                                    }{" "}
                                                                    shapes
                                                                </Tag>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Add to TOC button for pages without TOC */}
                                                    {!tocInfo && (
                                                        <Tooltip title="Add to Table of Contents">
                                                            <Button
                                                                type="text"
                                                                size="small"
                                                                icon={
                                                                    <PlusOutlined />
                                                                }
                                                                onClick={(
                                                                    e
                                                                ) => {
                                                                    e.stopPropagation();
                                                                    const newTocEntry =
                                                                        {
                                                                            page: page,
                                                                            title: `Page ${page}`,
                                                                            type: "custom",
                                                                            icon: (
                                                                                <FileTextOutlined />
                                                                            ),
                                                                            color: "#8c8c8c",
                                                                            description:
                                                                                "Custom section",
                                                                            sections:
                                                                                [
                                                                                    `Content for page ${page}`,
                                                                                ],
                                                                            isCustom: true,
                                                                        };
                                                                    setTableOfContents(
                                                                        (
                                                                            prev
                                                                        ) => {
                                                                            const newToc =
                                                                                [
                                                                                    ...prev,
                                                                                    newTocEntry,
                                                                                ];
                                                                            return newToc.sort(
                                                                                (
                                                                                    a,
                                                                                    b
                                                                                ) =>
                                                                                    a.page -
                                                                                    b.page
                                                                            );
                                                                        }
                                                                    );
                                                                    message.success(
                                                                        `Added TOC entry for page ${page}`
                                                                    );
                                                                }}
                                                                className="add-to-toc-btn"
                                                            />
                                                        </Tooltip>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="sidebar-footer">
                {/* Quick Stats */}
                {/* <div className="quick-stats-grid">
                    <div className="stat-item">
                        <div className="stat-icon" style={{ color: "#1890ff" }}>
                            <BookOutlined />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">
                                {tableOfContents.length}
                            </div>
                            <div className="stat-label">TOC</div>
                        </div>
                    </div>
                    <div className="stat-item">
                        <div className="stat-icon" style={{ color: "#52c41a" }}>
                            <EditFilled />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">
                                {allAnnotations.total}
                            </div>
                            <div className="stat-label">Notes</div>
                        </div>
                    </div>
                    <div className="stat-item">
                        <div className="stat-icon" style={{ color: "#722ed1" }}>
                            <RobotOutlined />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{aiPagesCount}</div>
                            <div className="stat-label">AI</div>
                        </div>
                    </div>
                </div> */}
                <div className="auto-save-status-container">
                    {/* Enhanced Auto-Save Status */}
                    <div className="auto-save-status">
                        {/* <div className="auto-save-header">
                            <CloudUploadOutlined className="auto-save-icon" />
                            <span className="auto-save-label">Auto Save</span>
                            <span className="auto-save-indicator">
                                <div
                                    className={`auto-save-dot ${autoSaveStatus}`}
                                    style={{
                                        backgroundColor: autoSaveInfo.color,
                                        boxShadow: `0 0 0 3px ${autoSaveInfo.color}20`,
                                    }}
                                />
                            </span>
                        </div> */}

                        <div className="compact-auto-save">
                            <div className="compact-status-container">
                                <div
                                    className="compact-status-dot"
                                    style={{
                                        backgroundColor: autoSaveInfo.color,
                                        boxShadow: `0 0 0 2px ${autoSaveInfo.color}30`,
                                    }}
                                />

                                <span className="compact-status-text">
                                    {autoSaveInfo.text}
                                </span>

                                <div
                                    className="compact-status-icon"
                                    style={{ color: autoSaveInfo.color }}
                                >
                                    {autoSaveInfo.icon}
                                </div>

                                {autoSaveStatus === "saving" && (
                                    <div className="compact-progress">
                                        <div
                                            className="compact-progress-bar"
                                            style={{
                                                backgroundColor:
                                                    autoSaveInfo.color,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* TOC Navigation Info */}
                {/* {getCurrentPageTocEntry && (
                    <div className="toc-nav-info">
                        <Text type="secondary" style={{ fontSize: "11px" }}>
                            Use ← → to navigate between sections
                        </Text>
                    </div>
                )} */}
            </div>
        </div>
    );
};

// Debounce utility function
const debounce = (func, wait) => {
    let timeout;
    const debounced = (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
    debounced.cancel = () => clearTimeout(timeout);
    return debounced;
};

export default LeftSidebar;
