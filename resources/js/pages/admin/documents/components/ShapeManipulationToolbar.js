import React, { useState, useEffect, useRef } from "react";
import {
    Button,
    Tooltip,
    Tag,
    Slider,
    Input,
    ColorPicker,
    Divider,
    message,
    Select,
    Avatar,
    Dropdown,
    Popover,
    Badge,
    List,
    Upload,
    Tabs,
} from "antd";
import {
    BorderOutlined,
    EllipsisOutlined,
    LineOutlined,
    ArrowRightOutlined,
    HighlightOutlined,
    EditFilled,
    CloseOutlined,
    UpOutlined,
    DownOutlined,
    DeleteOutlined,
    CopyOutlined,
    PaperClipOutlined,
    UserOutlined,
    LikeOutlined,
    MoreOutlined,
    SendOutlined,
    CommentOutlined,
    ShareAltOutlined,
    ClockCircleOutlined,
    CheckCircleOutlined,
    FileTextOutlined,
    SmileOutlined,
    LinkOutlined,
    TeamOutlined,
    MessageOutlined,
    BellOutlined,
    FilterOutlined,
    SortAscendingOutlined,
    SearchOutlined,
    ExportOutlined,
    SettingOutlined,
    PlusOutlined,
    PictureOutlined,
    VideoCameraOutlined,
    QuestionCircleOutlined,
    RocketOutlined,
    BugOutlined,
    FileAddOutlined,
    FileImageOutlined,
    FilePdfOutlined,
    FileWordOutlined,
    FileExcelOutlined,
    FileZipOutlined,
    DownloadOutlined,
    EyeOutlined,
    DashOutlined,
    DotChartOutlined,
    WarningOutlined,
    EditOutlined,
    BulbOutlined,
    ExclamationCircleOutlined,
    DragOutlined,
} from "@ant-design/icons";

import "../styles/shape-toolbar.scss"; // Import the SCSS file

const { TextArea } = Input;
const { Option } = Select;
const { TabPane } = Tabs;

// Default color palette for shape properties
const DEFAULT_SHAPE_COLORS = [
    { name: "Blue", value: "#1890ff" },
    { name: "Green", value: "#52c41a" },
    { name: "Red", value: "#ff4d4f" },
    { name: "Purple", value: "#722ed1" },
    { name: "Orange", value: "#fa8c16" },
    { name: "Yellow", value: "#fadb14" },
    { name: "Pink", value: "#eb2f96" },
    { name: "Cyan", value: "#13c2c2" },
    { name: "Gray", value: "#666666" },
    { name: "Black", value: "#000000" },
];

// Line type options
const LINE_TYPES = [
    { value: "solid", label: "Solid", icon: <LineOutlined /> },
    { value: "dashed", label: "Dashed", icon: <DashOutlined /> },
    { value: "dotted", label: "Dotted", icon: <DotChartOutlined /> },
];

// Capstone-specific user profiles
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

// Capstone-specific thread categories
const CAPSTONE_THREAD_TYPES = [
    {
        id: "note",
        label: "Note",
        color: "#1890ff",
        icon: <CommentOutlined />,
        description: "General discussion or comment",
    },
    {
        id: "comment",
        label: "Comment",
        color: "#52c41a",
        icon: <EditOutlined />,
        description: "Detailed feedback or comment",
    },
    {
        id: "highlight",
        label: "Highlight",
        color: "#faad14",
        icon: <HighlightOutlined />,
        description: "Important point to remember",
    },
    {
        id: "question",
        label: "Question",
        color: "#13c2c2",
        icon: <QuestionCircleOutlined />,
        description: "Question about the content",
    },
    {
        id: "idea",
        label: "Idea",
        color: "#722ed1",
        icon: <BulbOutlined />,
        description: "New idea or suggestion",
    },
    {
        id: "todo",
        label: "To-Do",
        color: "#fa8c16",
        icon: <CheckCircleOutlined />,
        description: "Action item that needs completion",
    },
    {
        id: "important",
        label: "Important",
        color: "#ff4d4f",
        icon: <ExclamationCircleOutlined />,
        description: "Critical information or warning",
    },
    {
        id: "feedback",
        label: "Feedback",
        color: "#389e0d",
        icon: <LikeOutlined />,
        description: "Positive or constructive feedback",
    },
    {
        id: "issue",
        label: "Issue",
        color: "#cf1322",
        icon: <WarningOutlined />,
        description: "Problem that needs fixing",
    },
    {
        id: "review",
        label: "Review",
        color: "#08979c",
        icon: <EyeOutlined />,
        description: "Request for review",
    },
];

// Capstone document types
const DOCUMENT_TYPES = [
    { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, color: "#ff4d4f" },
    {
        type: "doc",
        label: "Word",
        icon: <FileWordOutlined />,
        color: "#1890ff",
    },
    {
        type: "xls",
        label: "Excel",
        icon: <FileExcelOutlined />,
        color: "#52c41a",
    },
    {
        type: "image",
        label: "Image",
        icon: <FileImageOutlined />,
        color: "#eb2f96",
    },
    {
        type: "zip",
        label: "Archive",
        icon: <FileZipOutlined />,
        color: "#fa8c16",
    },
    {
        type: "other",
        label: "Other",
        icon: <FileAddOutlined />,
        color: "#666666",
    },
];

// Capstone priority levels
const CAPSTONE_PRIORITIES = [
    {
        id: "low",
        label: "Low",
        color: "#52c41a",
        description: "Cosmetic changes",
    },
    {
        id: "medium",
        label: "Medium",
        color: "#faad14",
        description: "Minor revisions",
    },
    {
        id: "high",
        label: "High",
        color: "#ff4d4f",
        description: "Major revisions",
    },
    {
        id: "critical",
        label: "Critical",
        color: "#f5222d",
        description: "Blocking issue",
    },
];

// Reaction emojis for academic context
const ACADEMIC_REACTIONS = [
    { emoji: "👍", label: "Agree" },
    { emoji: "👎", label: "Disagree" },
    { emoji: "❓", label: "Need clarification" },
    { emoji: "💡", label: "Good idea" },
    { emoji: "⚠️", label: "Concern" },
    { emoji: "✅", label: "Approved" },
    { emoji: "📌", label: "Important" },
    { emoji: "🔍", label: "Needs review" },
];

// Create new thread for Capstone documents
const createNewCapstoneThread = (
    content,
    type = "feedback",
    priority = "medium",
    mentions = [],
    attachments = []
) => ({
    id: `thread_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    author: CAPSTONE_USERS[0], // Current user (student)
    content: content,
    timestamp: new Date().toISOString(),
    replies: [],
    resolved: false,
    type: type,
    priority: priority,
    mentions: mentions,
    attachments: attachments,
    reactions: {},
    viewers: CAPSTONE_USERS.slice(0, 3).map((u) => u.id),
    lastActivity: new Date().toISOString(),
    section: "Abstract", // Default section
    pageNumber: 1, // Default page
});

// LocalStorage keys
const STORAGE_KEYS = {
    DISCUSSIONS: "capstone_discussions",
    TOOLBAR_STATE: "toolbar_state",
};

// Initial discussions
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
        type: "revision",
        priority: "high",
        mentions: [CAPSTONE_USERS[0]],
        attachments: [],
        reactions: { "🔍": [CAPSTONE_USERS[3].id] },
        viewers: [1, 2, 3],
        lastActivity: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        section: "Methodology",
        pageNumber: 12,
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
        ],
        resolved: false,
        type: "clarification",
        priority: "medium",
        mentions: [CAPSTONE_USERS[1], CAPSTONE_USERS[2]],
        attachments: [],
        reactions: { "❓": [CAPSTONE_USERS[4].id] },
        viewers: [1, 2, 3, 4, 5],
        lastActivity: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        section: "References",
        pageNumber: 45,
    },
];

const ShapeManipulationToolbar = ({
    selectedShapes,
    shapes,
    currentPage,
    notes,
    showNoteSidebar,
    setSelectedShapes,
    setSelectedItem,
    setSelectedItemType,
    deleteSelectedShapes,
    duplicateSelectedShapes,
    addNoteToShape,
    updateShapeNote,
    deleteNote,
    setShapes,
    NoteColors,
    NoteTypes,
    noteIcons,
    history,
    setShowNoteSidebar,
}) => {
    const [isExpanded, setIsExpanded] = useState(true);
    const [selectedTab, setSelectedTab] = useState("discussions");
    const [newThreadContent, setNewThreadContent] = useState("");
    const [replyText, setReplyText] = useState("");
    const [replyingTo, setReplyingTo] = useState(null);
    const [discussionFilter, setDiscussionFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("recent");
    const [showThreadForm, setShowThreadForm] = useState(false);
    const [newThreadType, setNewThreadType] = useState("feedback");
    const [newThreadPriority, setNewThreadPriority] = useState("medium");
    const [selectedMentions, setSelectedMentions] = useState([]);
    const [selectedAttachments, setSelectedAttachments] = useState([]);
    const [showMentionPicker, setShowMentionPicker] = useState(false);
    const [toolbarPosition, setToolbarPosition] = useState(() => {
        const defaultPosition = { x: 0, y: 90 };

        try {
            const saved = localStorage.getItem(STORAGE_KEYS.TOOLBAR_STATE);

            if (!saved) {
                console.log("No saved state, using default position");
                return defaultPosition;
            }

            const parsed = JSON.parse(saved);

            // Check if we have a valid position object
            if (
                parsed &&
                parsed.position &&
                typeof parsed.position === "object" &&
                "x" in parsed.position &&
                "y" in parsed.position &&
                !isNaN(parsed.position.x) &&
                !isNaN(parsed.position.y)
            ) {
                const loadedPosition = {
                    x: Number(parsed.position.x),
                    y: Number(parsed.position.y),
                };

                console.log("Successfully loaded position:", loadedPosition);
                return loadedPosition;
            } else {
                console.log("Invalid position format, using default");
                return defaultPosition;
            }
        } catch (error) {
            console.error("Error loading toolbar position:", error);
            return defaultPosition;
        }
    });
    const [isDraggingToolbar, setIsDraggingToolbar] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [dragOpacity, setDragOpacity] = useState(1);

    const newThreadTextAreaRef = useRef(null);
    const replyTextAreaRef = useRef(null);
    const discussionsContainerRef = useRef(null);
    const fileInputRef = useRef(null);
    const headerRef = useRef(null);

    const selectedShape = selectedShapes
        ? shapes.find((s) => s.id === selectedShapes)
        : null;

    // Sample Capstone discussions with localStorage
    const [discussions, setDiscussions] = useState(() => {
        const savedDiscussions = localStorage.getItem(STORAGE_KEYS.DISCUSSIONS);
        if (savedDiscussions) {
            try {
                const parsedDiscussions = JSON.parse(savedDiscussions);
                return parsedDiscussions.map((discussion) => ({
                    ...discussion,
                    timestamp: new Date(discussion.timestamp),
                    lastActivity: new Date(discussion.lastActivity),
                    replies: discussion.replies.map((reply) => ({
                        ...reply,
                        timestamp: new Date(reply.timestamp),
                    })),
                }));
            } catch (error) {
                console.error("Error loading discussions:", error);
                return initialDiscussions;
            }
        }
        return initialDiscussions;
    });

    // Save discussions to localStorage whenever they change
    useEffect(() => {
        // localStorage.setItem(
        //     STORAGE_KEYS.DISCUSSIONS,
        //     JSON.stringify(discussions)
        // );
    }, [discussions]);

    // Save toolbar state to localStorage
    useEffect(() => {
        const toolbarState = {
            position: toolbarPosition,
            isExpanded,
            selectedTab,
            selectedMentions,
            selectedAttachments,
        };

        // console.log("Saving toolbar state ----->", toolbarState);
        // console.log(' STORAGE_KEYS.TOOLBAR_STATE.  ---> ', STORAGE_KEYS.TOOLBAR_STATE);
        localStorage.setItem(
            STORAGE_KEYS.TOOLBAR_STATE,
            JSON.stringify(toolbarState)
        );
    }, [
        toolbarPosition,
        // isExpanded,
        // selectedTab,
        // selectedMentions,
        // selectedAttachments,
    ]);

    // Load toolbar state from localStorage on mount
    useEffect(() => {
        const savedToolbarState = localStorage.getItem(
            STORAGE_KEYS.TOOLBAR_STATE
        );
        console.log("savedToolbarState ----->", savedToolbarState);
        if (savedToolbarState) {
            try {
                const {
                    position,
                    isExpanded: savedIsExpanded,
                    selectedTab: savedSelectedTab,
                } = JSON.parse(savedToolbarState);
                //if (position) setToolbarPosition(position);

                if (savedIsExpanded !== undefined)
                    setIsExpanded(savedIsExpanded);
                if (savedSelectedTab) setSelectedTab(savedSelectedTab);
            } catch (error) {
                console.error("Error loading toolbar state:", error);
            }
        }
    }, []);

    // Focus handling for text areas
    useEffect(() => {
        if (showThreadForm && newThreadTextAreaRef.current) {
            setTimeout(() => newThreadTextAreaRef.current?.focus(), 100);
        }
        if (replyingTo && replyTextAreaRef.current) {
            setTimeout(() => replyTextAreaRef.current?.focus(), 100);
        }
    }, [showThreadForm, replyingTo]);

    // Drag handlers for toolbar header
    const handleHeaderMouseDown = (e) => {
        if (e.target.closest(".header-drag-area")) {
            setIsDraggingToolbar(true);
            setDragOpacity(0.9);
            const rect = headerRef.current.getBoundingClientRect();
            setDragOffset({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
            });
            e.preventDefault();
        }
    };

    const handleMouseMove = (e) => {
        if (isDraggingToolbar) {
            const newX = e.clientX - dragOffset.x;
            const newY = e.clientY - dragOffset.y;

            // Keep toolbar within viewport bounds
            const maxX = window.innerWidth - 450; // toolbar width
            const maxY = window.innerHeight - 100;

            const boundedX = Math.max(0, Math.min(newX, maxX));
            const boundedY = Math.max(90, Math.min(newY, maxY));

            setToolbarPosition({ x: boundedX, y: boundedY });
        }
    };

    const handleMouseUp = () => {
        setIsDraggingToolbar(false);
        setDragOpacity(1);
    };

    // Add event listeners for dragging
    useEffect(() => {
        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);

        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };
    }, [isDraggingToolbar, dragOffset]);

    // Handle creating new discussion
    const handleCreateDiscussion = () => {
        if (!newThreadContent.trim()) {
            message.warning("Please enter discussion content");
            return;
        }

        const newDiscussion = createNewCapstoneThread(
            newThreadContent,
            newThreadType,
            newThreadPriority,
            selectedMentions,
            selectedAttachments
        );
        newDiscussion.section = "Methodology"; // You can make this dynamic
        newDiscussion.pageNumber = currentPage + 1;

        setDiscussions([newDiscussion, ...discussions]);

        // Reset form
        setNewThreadContent("");
        setSelectedMentions([]);
        setSelectedAttachments([]);
        setShowThreadForm(false);
        setNewThreadType("feedback");
        setNewThreadPriority("medium");

        message.success("Discussion created successfully");

        // Scroll to top to see new discussion
        if (discussionsContainerRef.current) {
            discussionsContainerRef.current.scrollTop = 0;
        }
    };

    // Handle adding reply
    const handleAddReply = (discussionId) => {
        if (!replyText.trim()) {
            message.warning("Please enter reply text");
            return;
        }

        const newReply = {
            id: `reply_${Date.now()}_${Math.random()
                .toString(36)
                .substr(2, 9)}`,
            author: CAPSTONE_USERS[0],
            content: replyText,
            timestamp: new Date().toISOString(),
            attachments: [],
            reactions: {},
            mentions: [],
        };

        const updatedDiscussions = discussions.map((discussion) => {
            if (discussion.id === discussionId) {
                return {
                    ...discussion,
                    replies: [...discussion.replies, newReply],
                    lastActivity: new Date().toISOString(),
                };
            }
            return discussion;
        });

        setDiscussions(updatedDiscussions);
        setReplyText("");
        setReplyingTo(null);
        message.success("Reply added");
    };

    // Handle adding reaction
    const handleAddReaction = (discussionId, replyId, emoji) => {
        const updatedDiscussions = discussions.map((discussion) => {
            if (discussion.id === discussionId) {
                if (replyId) {
                    // Reaction to reply
                    const updatedReplies = discussion.replies.map((reply) => {
                        if (reply.id === replyId) {
                            const currentReactions = reply.reactions || {};
                            const currentUsers = currentReactions[emoji] || [];
                            const userId = CAPSTONE_USERS[0].id;

                            if (currentUsers.includes(userId)) {
                                // Remove reaction
                                const filteredUsers = currentUsers.filter(
                                    (id) => id !== userId
                                );
                                if (filteredUsers.length === 0) {
                                    const { [emoji]: _, ...rest } =
                                        currentReactions;
                                    return { ...reply, reactions: rest };
                                }
                                return {
                                    ...reply,
                                    reactions: {
                                        ...currentReactions,
                                        [emoji]: filteredUsers,
                                    },
                                };
                            }
                            // Add reaction
                            return {
                                ...reply,
                                reactions: {
                                    ...currentReactions,
                                    [emoji]: [...currentUsers, userId],
                                },
                            };
                        }
                        return reply;
                    });
                    return { ...discussion, replies: updatedReplies };
                } else {
                    // Reaction to discussion
                    const currentReactions = discussion.reactions || {};
                    const currentUsers = currentReactions[emoji] || [];
                    const userId = CAPSTONE_USERS[0].id;

                    if (currentUsers.includes(userId)) {
                        const filteredUsers = currentUsers.filter(
                            (id) => id !== userId
                        );
                        if (filteredUsers.length === 0) {
                            const { [emoji]: _, ...rest } = currentReactions;
                            return { ...discussion, reactions: rest };
                        }
                        return {
                            ...discussion,
                            reactions: {
                                ...currentReactions,
                                [emoji]: filteredUsers,
                            },
                        };
                    }
                    return {
                        ...discussion,
                        reactions: {
                            ...currentReactions,
                            [emoji]: [...currentUsers, userId],
                        },
                    };
                }
            }
            return discussion;
        });

        setDiscussions(updatedDiscussions);
    };

    // Handle toggle resolve
    const handleToggleResolve = (discussionId) => {
        const updatedDiscussions = discussions.map((discussion) => {
            if (discussion.id === discussionId) {
                return {
                    ...discussion,
                    resolved: !discussion.resolved,
                };
            }
            return discussion;
        });

        setDiscussions(updatedDiscussions);
        message.success(
            `Discussion ${
                updatedDiscussions.find((d) => d.id === discussionId).resolved
                    ? "resolved"
                    : "reopened"
            }`
        );
    };

    // Handle delete discussion
    const handleDeleteDiscussion = (discussionId) => {
        setDiscussions(
            discussions.filter((discussion) => discussion.id !== discussionId)
        );
        message.success("Discussion deleted");
    };

    // Handle mention selection
    const handleSelectMention = (user) => {
        if (!selectedMentions.some((m) => m.id === user.id)) {
            setSelectedMentions([...selectedMentions, user]);
        }
        setShowMentionPicker(false);

        // Add mention to text
        const mentionText = `@${user.name} `;
        setNewThreadContent((prev) => prev + mentionText);
    };

    // Handle remove mention
    const handleRemoveMention = (userId) => {
        setSelectedMentions(
            selectedMentions.filter((user) => user.id !== userId)
        );
    };

    // Handle file upload
    const handleFileUpload = (event) => {
        const files = Array.from(event.target.files);
        if (files.length === 0) return;

        const newAttachments = files.map((file) => ({
            id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: file.name,
            type: file.type.split("/")[1] || "other",
            size: formatFileSize(file.size),
            uploadedBy: CAPSTONE_USERS[0].name,
            uploadDate: new Date().toISOString(),
            file: file,
        }));

        setSelectedAttachments([...selectedAttachments, ...newAttachments]);
        message.success(`${files.length} file(s) added`);

        // Clear file input
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // Handle remove attachment
    const handleRemoveAttachment = (attachmentId) => {
        setSelectedAttachments(
            selectedAttachments.filter((att) => att.id !== attachmentId)
        );
    };

    // Format file size
    const formatFileSize = (bytes) => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    };

    // Format time ago
    const formatTimeAgo = (timestamp) => {
        const now = new Date();
        const past = new Date(timestamp);
        const diff = now - past;

        const minutes = Math.floor(diff / 60000);
        if (minutes < 1) return "Just now";
        if (minutes < 60) return `${minutes}m ago`;

        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;

        const days = Math.floor(hours / 24);
        if (days < 7) return `${days}d ago`;

        return past.toLocaleDateString();
    };

    // Get status dot
    const getStatusDot = (status) => {
        const colors = {
            online: "#52c41a",
            away: "#faad14",
            offline: "#d9d9d9",
            busy: "#ff4d4f",
        };
        return (
            <div
                style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: colors[status],
                    border: "2px solid white",
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                }}
            />
        );
    };

    // Render reaction bar
    const renderReactionBar = (reactions, discussionId, replyId = null) => {
        const reactionCounts = Object.entries(reactions || {})
            .map(([emoji, users]) => ({
                emoji,
                count: users.length,
                users: users
                    .map((id) => CAPSTONE_USERS.find((u) => u.id === id)?.name)
                    .join(", "),
            }))
            .filter((r) => r.count > 0);

        return (
            <div
                style={{
                    display: "flex",
                    gap: 4,
                    marginTop: 8,
                    flexWrap: "wrap",
                    alignItems: "center",
                }}
            >
                {reactionCounts.map(({ emoji, count, users }) => (
                    <Tooltip
                        key={emoji}
                        title={`${users} reacted with ${emoji}`}
                    >
                        <div
                            onClick={() =>
                                handleAddReaction(discussionId, replyId, emoji)
                            }
                            style={{
                                padding: "2px 8px",
                                borderRadius: 12,
                                background: "rgba(0, 0, 0, 0.04)",
                                border: "1px solid rgba(0, 0, 0, 0.08)",
                                fontSize: 12,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                transition: "all 0.2s",
                                ":hover": {
                                    background: "rgba(0, 0, 0, 0.08)",
                                    transform: "scale(1.05)",
                                },
                            }}
                        >
                            <span style={{ fontSize: 14 }}>{emoji}</span>
                            <span style={{ color: "#666", fontWeight: 500 }}>
                                {count}
                            </span>
                        </div>
                    </Tooltip>
                ))}

                <Popover
                    content={
                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: 8,
                                maxWidth: 200,
                            }}
                        >
                            {ACADEMIC_REACTIONS.map(({ emoji, label }) => (
                                <Tooltip key={emoji} title={label}>
                                    <div
                                        onClick={() =>
                                            handleAddReaction(
                                                discussionId,
                                                replyId,
                                                emoji
                                            )
                                        }
                                        style={{
                                            fontSize: 20,
                                            cursor: "pointer",
                                            padding: 4,
                                            borderRadius: 6,
                                            transition: "all 0.2s",
                                            ":hover": {
                                                background:
                                                    "rgba(0, 0, 0, 0.06)",
                                                transform: "scale(1.2)",
                                            },
                                        }}
                                    >
                                        {emoji}
                                    </div>
                                </Tooltip>
                            ))}
                        </div>
                    }
                    trigger="click"
                    placement="top"
                >
                    <div
                        style={{
                            padding: "2px 8px",
                            borderRadius: 12,
                            background: "rgba(102, 126, 234, 0.1)",
                            border: "1px solid rgba(102, 126, 234, 0.2)",
                            fontSize: 12,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            color: "#667eea",
                            ":hover": {
                                background: "rgba(102, 126, 234, 0.2)",
                            },
                        }}
                    >
                        <SmileOutlined style={{ fontSize: 12 }} />
                        <span>React</span>
                    </div>
                </Popover>
            </div>
        );
    };

    // Render attachments section
    const renderAttachments = (attachments, isEditable = false) => {
        if (attachments.length === 0) return null;

        return (
            <div style={{ marginBottom: 12 }}>
                <div
                    style={{
                        fontSize: 12,
                        color: "#666",
                        marginBottom: 8,
                        fontWeight: 500,
                    }}
                >
                    Attachments ({attachments.length})
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {attachments.map((file) => {
                        const docType =
                            DOCUMENT_TYPES.find(
                                (dt) => dt.type === file.type
                            ) ||
                            DOCUMENT_TYPES.find((dt) => dt.type === "other");
                        return (
                            <div
                                key={file.id}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    padding: "8px 12px",
                                    background: "rgba(102, 126, 234, 0.1)",
                                    borderRadius: 8,
                                    fontSize: 12,
                                    border: "1px solid rgba(102, 126, 234, 0.2)",
                                    cursor: "pointer",
                                    transition: "all 0.2s",
                                    ":hover": {
                                        background: "rgba(102, 126, 234, 0.2)",
                                        transform: "translateY(-1px)",
                                    },
                                    maxWidth: 200,
                                }}
                            >
                                <div
                                    style={{
                                        color: docType.color,
                                        fontSize: 16,
                                        display: "flex",
                                        alignItems: "center",
                                    }}
                                >
                                    {docType.icon}
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                        style={{
                                            fontWeight: 500,
                                            fontSize: 11,
                                            whiteSpace: "nowrap",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                        }}
                                    >
                                        {file.name}
                                    </div>
                                    <div
                                        style={{
                                            fontSize: 10,
                                            color: "#999",
                                            display: "flex",
                                            justifyContent: "space-between",
                                        }}
                                    >
                                        <span>{file.size}</span>
                                        {file.uploadedBy && (
                                            <span>by {file.uploadedBy}</span>
                                        )}
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: 4 }}>
                                    <Tooltip title="Preview">
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<EyeOutlined />}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                message.info(
                                                    "Preview would open here"
                                                );
                                            }}
                                            style={{
                                                fontSize: 12,
                                                padding: 0,
                                                width: 20,
                                                height: 20,
                                            }}
                                        />
                                    </Tooltip>
                                    <Tooltip title="Download">
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<DownloadOutlined />}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                message.info(
                                                    "Download would start here"
                                                );
                                            }}
                                            style={{
                                                fontSize: 12,
                                                padding: 0,
                                                width: 20,
                                                height: 20,
                                            }}
                                        />
                                    </Tooltip>
                                    {isEditable && (
                                        <Tooltip title="Remove">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<CloseOutlined />}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleRemoveAttachment(
                                                        file.id
                                                    );
                                                }}
                                                style={{
                                                    fontSize: 12,
                                                    padding: 0,
                                                    width: 20,
                                                    height: 20,
                                                }}
                                            />
                                        </Tooltip>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    // Render mentions section
    const renderMentions = (mentions, isEditable = false) => {
        if (mentions.length === 0) return null;

        return (
            <div style={{ marginBottom: 12 }}>
                <div
                    style={{
                        fontSize: 12,
                        color: "#666",
                        marginBottom: 8,
                        fontWeight: 500,
                    }}
                >
                    Mentioned ({mentions.length})
                </div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {mentions.map((user) => (
                        <div
                            key={user.id}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "4px 8px",
                                background: "rgba(0, 0, 0, 0.04)",
                                borderRadius: 6,
                                fontSize: 11,
                                border: "1px solid rgba(0, 0, 0, 0.06)",
                            }}
                        >
                            <Avatar
                                size={16}
                                style={{
                                    background: user.color,
                                    fontSize: 8,
                                }}
                            >
                                {user.avatar}
                            </Avatar>
                            <span style={{ fontWeight: 500 }}>{user.name}</span>
                            {isEditable && (
                                <CloseOutlined
                                    style={{
                                        fontSize: 10,
                                        color: "#999",
                                        cursor: "pointer",
                                        marginLeft: 4,
                                    }}
                                    onClick={() => handleRemoveMention(user.id)}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // Render discussion item
    const renderDiscussionItem = (discussion) => {
        const threadType = CAPSTONE_THREAD_TYPES.find(
            (t) => t.id === discussion.type
        );
        const priority = CAPSTONE_PRIORITIES.find(
            (p) => p.id === discussion.priority
        );

        return (
            <div
                key={discussion.id}
                style={{
                    background: discussion.resolved
                        ? "rgba(82, 196, 26, 0.05)"
                        : "rgba(255, 255, 255, 0.9)",
                    border: `1px solid ${
                        discussion.resolved ? "#52c41a" : "rgba(0, 0, 0, 0.08)"
                    }`,
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 16,
                    position: "relative",
                    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
                    transition: "all 0.2s",
                    ":hover": {
                        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                        transform: "translateY(-1px)",
                    },
                }}
            >
                {/* Discussion header */}
                <div
                    style={{
                        display: "flex",
                        alignItems: "flex-start",
                        marginBottom: 12,
                    }}
                >
                    {/* Author info */}
                    <div style={{ position: "relative", marginRight: 12 }}>
                        <Avatar
                            size={40}
                            style={{
                                background: discussion.author.color,
                                fontWeight: 600,
                            }}
                        >
                            {discussion.author.avatar}
                        </Avatar>
                        {getStatusDot(discussion.author.status)}
                    </div>

                    <div style={{ flex: 1 }}>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                marginBottom: 4,
                            }}
                        >
                            <span
                                style={{
                                    fontWeight: 600,
                                    fontSize: 14,
                                    color: "#202124",
                                }}
                            >
                                {discussion.author.name}
                            </span>
                            <span
                                style={{
                                    fontSize: 11,
                                    color: "#666",
                                    background: "rgba(0, 0, 0, 0.04)",
                                    padding: "2px 6px",
                                    borderRadius: 4,
                                }}
                            >
                                {discussion.author.role}
                            </span>
                            <span style={{ fontSize: 12, color: "#999" }}>
                                {formatTimeAgo(discussion.timestamp)}
                            </span>

                            {/* Location badge */}
                            <div
                                style={{
                                    marginLeft: "auto",
                                    fontSize: 10,
                                    color: "#666",
                                    background: "rgba(0, 0, 0, 0.04)",
                                    padding: "2px 8px",
                                    borderRadius: 4,
                                }}
                            >
                                {discussion.section} • Page{" "}
                                {discussion.pageNumber}
                            </div>
                        </div>

                        {/* Type and priority badges */}
                        <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                            {threadType && (
                                <Tag
                                    color={threadType.color}
                                    style={{
                                        fontSize: 10,
                                        padding: "2px 6px",
                                        borderRadius: 4,
                                        border: "none",
                                        margin: 0,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 4,
                                    }}
                                >
                                    {threadType.icon}
                                    {threadType.label}
                                </Tag>
                            )}
                            {priority && (
                                <Tag
                                    color={priority.color}
                                    style={{
                                        fontSize: 10,
                                        padding: "2px 6px",
                                        borderRadius: 4,
                                        border: "none",
                                        margin: 0,
                                    }}
                                >
                                    {priority.label}
                                </Tag>
                            )}
                        </div>
                    </div>

                    {/* Discussion actions */}
                    <div style={{ display: "flex", gap: 4 }}>
                        <Tooltip
                            title={
                                discussion.resolved
                                    ? "Reopen discussion"
                                    : "Mark as resolved"
                            }
                        >
                            <Button
                                type="text"
                                size="small"
                                icon={
                                    discussion.resolved ? (
                                        <CheckCircleOutlined />
                                    ) : (
                                        <ClockCircleOutlined />
                                    )
                                }
                                onClick={() =>
                                    handleToggleResolve(discussion.id)
                                }
                                style={{
                                    color: discussion.resolved
                                        ? "#52c41a"
                                        : "#999",
                                    width: 28,
                                    height: 28,
                                }}
                            />
                        </Tooltip>
                        <Dropdown
                            menu={{
                                items: [
                                    {
                                        key: "copy",
                                        label: "Copy Link",
                                        icon: <LinkOutlined />,
                                    },
                                    {
                                        key: "export",
                                        label: "Export as PDF",
                                        icon: <ExportOutlined />,
                                    },
                                    {
                                        key: "delete",
                                        label: "Delete Discussion",
                                        icon: <DeleteOutlined />,
                                        danger: true,
                                        onClick: () =>
                                            handleDeleteDiscussion(
                                                discussion.id
                                            ),
                                    },
                                ],
                            }}
                            trigger={["click"]}
                        >
                            <Button
                                type="text"
                                size="small"
                                icon={<MoreOutlined />}
                                style={{ width: 28, height: 28 }}
                            />
                        </Dropdown>
                    </div>
                </div>

                {/* Discussion content */}
                <div
                    style={{
                        fontSize: 14,
                        lineHeight: 1.6,
                        color: "#202124",
                        marginBottom: 12,
                        paddingLeft: 52,
                    }}
                >
                    {discussion.content}
                </div>

                {/* Mentions */}
                {renderMentions(discussion.mentions)}

                {/* Attachments */}
                {renderAttachments(discussion.attachments)}

                {/* Reactions */}
                {renderReactionBar(discussion.reactions, discussion.id)}

                {/* Replies section */}
                {discussion.replies.length > 0 && (
                    <div style={{ marginTop: 16, paddingLeft: 52 }}>
                        <div
                            style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: "#666",
                                marginBottom: 12,
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                            }}
                        >
                            <CommentOutlined />
                            {discussion.replies.length}{" "}
                            {discussion.replies.length === 1
                                ? "reply"
                                : "replies"}
                        </div>

                        {discussion.replies.map((reply) => (
                            <div
                                key={reply.id}
                                style={{
                                    padding: 12,
                                    background: "rgba(0, 0, 0, 0.02)",
                                    borderRadius: 8,
                                    marginBottom: 8,
                                    border: "1px solid rgba(0, 0, 0, 0.04)",
                                    position: "relative",
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        marginBottom: 8,
                                    }}
                                >
                                    <div
                                        style={{
                                            position: "relative",
                                            marginRight: 8,
                                        }}
                                    >
                                        <Avatar
                                            size={24}
                                            style={{
                                                background: reply.author.color,
                                                fontSize: 10,
                                            }}
                                        >
                                            {reply.author.avatar}
                                        </Avatar>
                                        {getStatusDot(reply.author.status)}
                                    </div>
                                    <span
                                        style={{
                                            fontWeight: 600,
                                            fontSize: 13,
                                            color: "#202124",
                                        }}
                                    >
                                        {reply.author.name}
                                    </span>
                                    <span
                                        style={{
                                            marginLeft: 8,
                                            fontSize: 11,
                                            color: "#999",
                                        }}
                                    >
                                        {formatTimeAgo(reply.timestamp)}
                                    </span>
                                </div>

                                <div
                                    style={{
                                        fontSize: 13,
                                        lineHeight: 1.5,
                                        color: "#202124",
                                        marginBottom: 8,
                                    }}
                                >
                                    {reply.content}
                                </div>

                                {/* Reply attachments */}
                                {renderAttachments(reply.attachments)}

                                {/* Reply reactions */}
                                {renderReactionBar(
                                    reply.reactions,
                                    discussion.id,
                                    reply.id
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Reply input */}
                {replyingTo === discussion.id && (
                    <div style={{ marginTop: 16, paddingLeft: 52 }}>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                marginBottom: 8,
                            }}
                        >
                            <Avatar
                                size={24}
                                style={{
                                    background: CAPSTONE_USERS[0].color,
                                    marginRight: 8,
                                }}
                            >
                                {CAPSTONE_USERS[0].avatar}
                            </Avatar>
                            <span style={{ fontWeight: 500, fontSize: 13 }}>
                                {CAPSTONE_USERS[0].name}
                            </span>
                        </div>
                        <TextArea
                            ref={replyTextAreaRef}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to ${discussion.author.name}...`}
                            autoSize={{ minRows: 2, maxRows: 4 }}
                            style={{
                                background: "rgba(255, 255, 255, 0.9)",
                                border: "1px solid rgba(102, 126, 234, 0.3)",
                                borderRadius: 8,
                                fontSize: 13,
                            }}
                        />
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginTop: 8,
                            }}
                        >
                            <div style={{ display: "flex", gap: 4 }}>
                                <Tooltip title="Attach file">
                                    <Button
                                        size="small"
                                        icon={<PaperClipOutlined />}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                    />
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        style={{ display: "none" }}
                                        multiple
                                        onChange={handleFileUpload}
                                    />
                                </Tooltip>
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                                <Button
                                    size="small"
                                    onClick={() => {
                                        setReplyingTo(null);
                                        setReplyText("");
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="primary"
                                    size="small"
                                    icon={<SendOutlined />}
                                    onClick={() =>
                                        handleAddReply(discussion.id)
                                    }
                                    style={{
                                        background:
                                            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                        border: "none",
                                    }}
                                >
                                    Send
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Reply button */}
                {!replyingTo && (
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            marginTop: 12,
                            paddingLeft: 52,
                        }}
                    >
                        <Button
                            type="text"
                            size="small"
                            icon={<CommentOutlined />}
                            onClick={() => {
                                setReplyingTo(discussion.id);
                                setReplyText("");
                            }}
                            style={{ fontSize: 12 }}
                        >
                            Reply
                        </Button>
                    </div>
                )}
            </div>
        );
    };

    // Filtered and sorted discussions
    const filteredDiscussions = discussions
        .filter((discussion) => {
            if (discussionFilter === "unresolved" && discussion.resolved)
                return false;
            if (discussionFilter === "resolved" && !discussion.resolved)
                return false;
            if (
                discussionFilter === "my" &&
                discussion.author.id !== CAPSTONE_USERS[0].id
            )
                return false;
            if (discussionFilter === "mentions") {
                return (
                    discussion.mentions?.some(
                        (m) => m.id === CAPSTONE_USERS[0].id
                    ) ||
                    discussion.replies.some((reply) =>
                        reply.mentions?.some(
                            (m) => m.id === CAPSTONE_USERS[0].id
                        )
                    )
                );
            }

            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                return (
                    discussion.content.toLowerCase().includes(query) ||
                    discussion.author.name.toLowerCase().includes(query) ||
                    discussion.replies.some((reply) =>
                        reply.content.toLowerCase().includes(query)
                    ) ||
                    discussion.section.toLowerCase().includes(query)
                );
            }

            return true;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case "recent":
                    return new Date(b.lastActivity) - new Date(a.lastActivity);
                case "oldest":
                    return new Date(a.lastActivity) - new Date(b.lastActivity);
                case "priority":
                    const priorityOrder = {
                        critical: 0,
                        high: 1,
                        medium: 2,
                        low: 3,
                    };
                    return (
                        priorityOrder[a.priority] - priorityOrder[b.priority]
                    );
                case "resolved":
                    return a.resolved === b.resolved ? 0 : a.resolved ? 1 : -1;
                default:
                    return new Date(b.lastActivity) - new Date(a.lastActivity);
            }
        });

    // Shape property functions
    const handleShapeColorChange = (color) => {
        if (!selectedShape) return;

        const hexColor =
            typeof color === "string" ? color : color.toHexString();
        const newShapes = shapes.map((s) =>
            selectedShapes.includes(s.id) ? { ...s, stroke: hexColor } : s
        );
        setShapes(newShapes);
    };

    const handleStrokeWidthChange = (value) => {
        if (!selectedShape) return;

        const newShapes = shapes.map((s) =>
            selectedShapes.includes(s.id) ? { ...s, strokeWidth: value } : s
        );
        setShapes(newShapes);
    };

    const handleLineTypeChange = (value) => {
        if (!selectedShape) return;

        let strokeDasharray;
        switch (value) {
            case "dashed":
                strokeDasharray = "5,5";
                break;
            case "dotted":
                strokeDasharray = "2,2";
                break;
            case "double":
                strokeDasharray = "0";
                break;
            case "solid":
            default:
                strokeDasharray = "0";
                break;
        }

        const newShapes = shapes.map((s) =>
            selectedShapes.includes(s.id)
                ? { ...s, strokeDasharray, lineType: value }
                : s
        );
        setShapes(newShapes);
    };

    const handleFillColorChange = (color) => {
        if (!selectedShape) return;

        const hexColor =
            typeof color === "string" ? color : color.toHexString();
        const newShapes = shapes.map((s) =>
            selectedShapes.includes(s.id) ? { ...s, fill: hexColor } : s
        );
        setShapes(newShapes);
    };

    const handleOpacityChange = (value) => {
        if (!selectedShape) return;

        const newShapes = shapes.map((s) =>
            selectedShapes.includes(s.id)
                ? { ...s, fillOpacity: value / 100 }
                : s
        );
        setShapes(newShapes);
    };

    const getShapePosition = (shape) => {
        if (!shape) return { x: 0, y: 0, width: 0, height: 0 };

        if (shape.rect) {
            return {
                x: Math.round(shape.rect.x),
                y: Math.round(shape.rect.y),
                width: Math.round(shape.rect.width),
                height: Math.round(shape.rect.height),
            };
        }

        return {
            x: Math.round(Math.min(shape.x1, shape.x2)),
            y: Math.round(Math.min(shape.y1, shape.y2)),
            width: Math.round(Math.abs(shape.x2 - shape.x1)),
            height: Math.round(Math.abs(shape.y2 - shape.y1)),
        };
    };

    const getShapeIcon = (shapeType, shapeColor) => {
        if (!shapeType)
            return (
                <EditFilled style={{ fontSize: 18, color: { shapeColor } }} />
            );

        switch (shapeType.toLowerCase()) {
            case "rectangle":
                return (
                    <BorderOutlined
                        style={{ fontSize: 18, color: shapeColor }}
                    />
                );
            case "circle":
                return (
                    <EllipsisOutlined
                        style={{ fontSize: 18, color: shapeColor }}
                    />
                );
            case "line":
                return (
                    <LineOutlined style={{ fontSize: 18, color: shapeColor }} />
                );
            case "arrow":
                return (
                    <ArrowRightOutlined
                        style={{ fontSize: 18, color: shapeColor }}
                    />
                );
            case "highlight":
                return (
                    <HighlightOutlined
                        style={{ fontSize: 18, color: "#fff" }}
                    />
                );
            default:
                return <EditFilled style={{ fontSize: 18, color: "#fff" }} />;
        }
    };

    if (!selectedShapes) return null;

    return (
        <div
            className={`shape-toolbar`}
            style={{
                top: toolbarPosition.y,
                left: toolbarPosition.x,
                // opacity: dragOpacity,
            }}
        >
            {/* Header */}
            <div
                ref={headerRef}
                className={` toolbar-header ${
                    isDraggingToolbar ? "" : "" //draggable
                }`}
                // style={{
                //         backgroundColor: selectedShape?.stroke
                //             ? `${selectedShape.stroke}10`
                //             : "#f8f9fa",
                //         boxShadow: selectedShape?.stroke
                //             ? `0 0 0 1px ${selectedShape.stroke}20, 0 0 12px ${selectedShape.stroke}30, 0 2px 6px rgba(0, 0, 0, 0.08)`
                //             : "0 2px 6px rgba(0, 0, 0, 0.08)",
                //     }}
                // onMouseDown={handleHeaderMouseDown}
            >
                {/* Drag indicator icon (always visible) */}
                <div
                    className={`header-drag-area header-drag-handle ${
                        isDraggingToolbar ? "dragging" : ""
                    }`}
                    
                    onMouseDown={handleHeaderMouseDown}
                />

                <div className="header-content">
                    <div className="flex items-center gap-3">
                        <div
                            className="shape-icon"
                            style={{
                                borderColor: selectedShape?.stroke || "#667eea",
                                backgroundColor: selectedShape?.stroke
                                    ? `${selectedShape.stroke}05`
                                    : "#f8f9fa",
                                boxShadow: selectedShape?.stroke
                                    ? `0 0 0 1px ${selectedShape.stroke}20, 0 0 12px ${selectedShape.stroke}30, 0 2px 6px rgba(0, 0, 0, 0.08)`
                                    : "0 2px 6px rgba(0, 0, 0, 0.08)",
                            }}
                        >
                            {selectedShape &&
                                getShapeIcon(
                                    selectedShape.type,
                                    selectedShape.stroke
                                )}
                        </div>
                        <div className="shape-info">
                            <h3>
                                {selectedShape?.type?.charAt(0).toUpperCase() +
                                    selectedShape?.type?.slice(1) ||
                                    "Annotation"}
                            </h3>
                            <div className="shape-stats">
                                <TeamOutlined className="text-xs" />
                                <span>{discussions.length} discussions</span>
                                <Badge
                                    count={
                                        discussions.filter((d) => !d.resolved)
                                            .length
                                    }
                                    style={{
                                        background: "#ff4d4f",
                                        fontSize: 10,
                                        padding: "0 4px",
                                        minWidth: 16,
                                        height: 16,
                                        lineHeight: "16px",
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="header-actions">
                        <Tooltip title={isExpanded ? "Collapse" : "Expand"}>
                            <Button
                                type="text"
                                size="small"
                                icon={
                                    isExpanded ? (
                                        <UpOutlined />
                                    ) : (
                                        <DownOutlined />
                                    )
                                }
                                onClick={() => setIsExpanded(!isExpanded)}
                                className="border border-gray-200"
                            />
                        </Tooltip>
                        <Tooltip title="Close">
                            <Button
                                type="text"
                                size="small"
                                icon={<CloseOutlined />}
                                onClick={() => {
                                    setSelectedShapes(null);
                                    setSelectedItem(null);
                                    setSelectedItemType(null);
                                }}
                                className="border border-gray-200"
                            />
                        </Tooltip>
                    </div>
                </div>
            </div>

            {isExpanded && (
                <>
                    {/* Tabs */}
                    <div className="toolbar-tabs">
                        <Tabs
                            activeKey={selectedTab}
                            onChange={setSelectedTab}
                            size="small"
                        >
                            <TabPane
                                tab={
                                    <span>
                                        <MessageOutlined /> Discussions
                                    </span>
                                }
                                key="discussions"
                            />
                            <TabPane
                                tab={
                                    <span>
                                        <SettingOutlined /> Properties
                                    </span>
                                }
                                key="properties"
                            />
                        </Tabs>
                    </div>

                    {/* Content Area */}
                    <div className="toolbar-content">
                        {selectedTab === "discussions" ? (
                            <>
                                {/* Controls Bar */}
                                <div className="controls-bar">
                                    <div className="controls-row">
                                        <div className="controls-group">
                                            <Select
                                                size="small"
                                                value={discussionFilter}
                                                onChange={setDiscussionFilter}
                                                style={{ width: 120 }}
                                                suffixIcon={<FilterOutlined />}
                                            >
                                                <Option value="all">
                                                    All Discussions
                                                </Option>
                                                <Option value="unresolved">
                                                    Unresolved
                                                </Option>
                                                <Option value="resolved">
                                                    Resolved
                                                </Option>
                                                <Option value="my">
                                                    My Discussions
                                                </Option>
                                                <Option value="mentions">
                                                    Mentions
                                                </Option>
                                            </Select>

                                            <Select
                                                size="small"
                                                value={sortBy}
                                                onChange={setSortBy}
                                                style={{ width: 100 }}
                                                suffixIcon={
                                                    <SortAscendingOutlined />
                                                }
                                            >
                                                <Option value="recent">
                                                    Recent
                                                </Option>
                                                <Option value="oldest">
                                                    Oldest
                                                </Option>
                                                <Option value="priority">
                                                    Priority
                                                </Option>
                                                <Option value="resolved">
                                                    Status
                                                </Option>
                                            </Select>
                                        </div>

                                        <div className="controls-group">
                                            <Input
                                                placeholder="Search discussions..."
                                                size="small"
                                                prefix={<SearchOutlined />}
                                                value={searchQuery}
                                                onChange={(e) =>
                                                    setSearchQuery(
                                                        e.target.value
                                                    )
                                                }
                                                style={{ width: 150 }}
                                            />
                                            <Tooltip title="New Discussion">
                                                <Button
                                                    type="primary"
                                                    size="small"
                                                    icon={<PlusOutlined />}
                                                    onClick={() => {
                                                        setShowThreadForm(true);
                                                        setNewThreadContent("");
                                                    }}
                                                />
                                            </Tooltip>
                                        </div>
                                    </div>

                                    {/* Stats */}
                                    <div className="stats-bar">
                                        <span>Total: {discussions.length}</span>
                                        <span>
                                            Unresolved:{" "}
                                            {
                                                discussions.filter(
                                                    (d) => !d.resolved
                                                ).length
                                            }
                                        </span>
                                        <span>
                                            Participants:{" "}
                                            {
                                                new Set(
                                                    discussions.flatMap((d) => [
                                                        d.author.id,
                                                        ...d.replies.map(
                                                            (r) => r.author.id
                                                        ),
                                                    ])
                                                ).size
                                            }
                                        </span>
                                    </div>
                                </div>

                                {/* Discussions Container */}
                                <div
                                    ref={discussionsContainerRef}
                                    className="discussions-container"
                                >
                                    {/* New Discussion Form */}
                                    {showThreadForm && (
                                        <div className="new-discussion-form">
                                            <div className="form-header">
                                                <h4>Start New Discussion</h4>
                                                <Button
                                                    type="text"
                                                    size="small"
                                                    icon={<CloseOutlined />}
                                                    onClick={() => {
                                                        setShowThreadForm(
                                                            false
                                                        );
                                                        setNewThreadContent("");
                                                        setSelectedMentions([]);
                                                        setSelectedAttachments(
                                                            []
                                                        );
                                                    }}
                                                />
                                            </div>

                                            {/* Discussion Type and Priority */}
                                            <div className="form-controls">
                                                <div className="controls-row">
                                                    <Select
                                                        value={newThreadType}
                                                        onChange={
                                                            setNewThreadType
                                                        }
                                                        style={{ flex: 1 }}
                                                        size="small"
                                                    >
                                                        {CAPSTONE_THREAD_TYPES.map(
                                                            (type) => (
                                                                <Option
                                                                    key={
                                                                        type.id
                                                                    }
                                                                    value={
                                                                        type.id
                                                                    }
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        {
                                                                            type.icon
                                                                        }
                                                                        {
                                                                            type.label
                                                                        }
                                                                    </div>
                                                                </Option>
                                                            )
                                                        )}
                                                    </Select>

                                                    <Select
                                                        value={
                                                            newThreadPriority
                                                        }
                                                        onChange={
                                                            setNewThreadPriority
                                                        }
                                                        style={{ width: 100 }}
                                                        size="small"
                                                    >
                                                        {CAPSTONE_PRIORITIES.map(
                                                            (pri) => (
                                                                <Option
                                                                    key={pri.id}
                                                                    value={
                                                                        pri.id
                                                                    }
                                                                >
                                                                    <Tag
                                                                        color={
                                                                            pri.color
                                                                        }
                                                                        className="border-none"
                                                                    >
                                                                        {
                                                                            pri.label
                                                                        }
                                                                    </Tag>
                                                                </Option>
                                                            )
                                                        )}
                                                    </Select>
                                                </div>
                                            </div>

                                            {/* Content Input */}
                                            <TextArea
                                                ref={newThreadTextAreaRef}
                                                value={newThreadContent}
                                                onChange={(e) =>
                                                    setNewThreadContent(
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="What would you like to discuss about this annotation?"
                                                autoSize={{
                                                    minRows: 3,
                                                    maxRows: 6,
                                                }}
                                                style={{
                                                    background: "transparent",
                                                    border: "1px solid rgba(0, 0, 0, 0.1)",
                                                    borderRadius: 8,
                                                    fontSize: 13,
                                                    marginBottom: 12,
                                                }}
                                            />

                                            {/* Action Buttons */}
                                            <div className="form-actions">
                                                <div className="action-buttons">
                                                    <Tooltip title="Attach file">
                                                        <Button
                                                            size="small"
                                                            icon={
                                                                <PaperClipOutlined />
                                                            }
                                                            onClick={() =>
                                                                fileInputRef.current?.click()
                                                            }
                                                        />
                                                        <input
                                                            type="file"
                                                            ref={fileInputRef}
                                                            style={{
                                                                display: "none",
                                                            }}
                                                            multiple
                                                            onChange={
                                                                handleFileUpload
                                                            }
                                                        />
                                                    </Tooltip>
                                                </div>

                                                <div className="submit-buttons">
                                                    <Button
                                                        size="small"
                                                        onClick={() => {
                                                            setShowThreadForm(
                                                                false
                                                            );
                                                            setNewThreadContent(
                                                                ""
                                                            );
                                                            setSelectedMentions(
                                                                []
                                                            );
                                                            setSelectedAttachments(
                                                                []
                                                            );
                                                        }}
                                                    >
                                                        Cancel
                                                    </Button>
                                                    <Button
                                                        type="primary"
                                                        size="small"
                                                        onClick={
                                                            handleCreateDiscussion
                                                        }
                                                    >
                                                        Start Discussion
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Quick Discussion Input */}
                                    {!showThreadForm && (
                                        <div
                                            className="quick-input"
                                            onClick={() =>
                                                setShowThreadForm(true)
                                            }
                                        >
                                            <div className="flex items-center mb-3">
                                                <Avatar
                                                    size={32}
                                                    style={{
                                                        background:
                                                            CAPSTONE_USERS[0]
                                                                .color,
                                                        fontWeight: 600,
                                                        marginRight: 12,
                                                    }}
                                                >
                                                    {CAPSTONE_USERS[0].avatar}
                                                </Avatar>
                                                <div style={{ flex: 1 }}>
                                                    <div className="font-semibold text-sm">
                                                        {CAPSTONE_USERS[0].name}
                                                    </div>
                                                    <div className="text-xs text-tertiary">
                                                        Start a discussion about
                                                        this annotation...
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="input-placeholder">
                                                <div className="placeholder-icon">
                                                    <PlusOutlined />
                                                </div>
                                                <span className="placeholder-text">
                                                    Click to start a new
                                                    discussion about this
                                                    annotation
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Discussions List */}
                                    {filteredDiscussions.length === 0 ? (
                                        <div className="empty-state">
                                            <MessageOutlined className="empty-icon" />
                                            <div className="empty-title">
                                                No discussions yet
                                            </div>
                                            <div className="empty-description">
                                                {searchQuery
                                                    ? "Try a different search term"
                                                    : "Start the first discussion about this annotation"}
                                            </div>
                                            <Button
                                                type="primary"
                                                size="small"
                                                onClick={() =>
                                                    setShowThreadForm(true)
                                                }
                                                className="mt-2"
                                            >
                                                Start First Discussion
                                            </Button>
                                        </div>
                                    ) : (
                                        <div>
                                            {filteredDiscussions.map(
                                                renderDiscussionItem
                                            )}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="properties-panel">
                                <div className="properties-content">
                                    {/* Shape Color */}
                                    <div className="section">
                                        <div className="section-title">
                                            Shape Color
                                        </div>

                                        <div className="mb-3">
                                            <div className="property-label">
                                                Border Color
                                            </div>
                                            <div className="color-palette">
                                                {DEFAULT_SHAPE_COLORS.map(
                                                    (color, index) => (
                                                        <Tooltip
                                                            key={index}
                                                            title={color.name}
                                                        >
                                                            <div
                                                                className={`color-item ${
                                                                    selectedShape?.stroke ===
                                                                    color.value
                                                                        ? "selected"
                                                                        : ""
                                                                }`}
                                                                onClick={() =>
                                                                    handleShapeColorChange(
                                                                        color.value
                                                                    )
                                                                }
                                                                style={{
                                                                    background:
                                                                        color.value,
                                                                }}
                                                            />
                                                        </Tooltip>
                                                    )
                                                )}
                                            </div>
                                            <ColorPicker
                                                value={
                                                    selectedShape?.stroke ||
                                                    "#1890ff"
                                                }
                                                onChange={
                                                    handleShapeColorChange
                                                }
                                                size="small"
                                                style={{ width: "100%" }}
                                                showText={(color) =>
                                                    color.toHexString()
                                                }
                                            />
                                        </div>

                                        {/* Fill Color */}
                                        {selectedShape?.type !== "line" &&
                                            selectedShape?.type !== "arrow" && (
                                                <div>
                                                    <div className="property-label">
                                                        Fill Color
                                                    </div>
                                                    <div className="color-palette">
                                                        {DEFAULT_SHAPE_COLORS.map(
                                                            (color, index) => (
                                                                <Tooltip
                                                                    key={index}
                                                                    title={
                                                                        color.name
                                                                    }
                                                                >
                                                                    <div
                                                                        className={`color-item ${
                                                                            selectedShape?.fill ===
                                                                            color.value
                                                                                ? "selected"
                                                                                : ""
                                                                        }`}
                                                                        onClick={() =>
                                                                            handleFillColorChange(
                                                                                color.value
                                                                            )
                                                                        }
                                                                        style={{
                                                                            background:
                                                                                color.value,
                                                                        }}
                                                                    />
                                                                </Tooltip>
                                                            )
                                                        )}
                                                    </div>
                                                    <ColorPicker
                                                        value={
                                                            selectedShape?.fill ||
                                                            "transparent"
                                                        }
                                                        onChange={
                                                            handleFillColorChange
                                                        }
                                                        size="small"
                                                        style={{
                                                            width: "100%",
                                                        }}
                                                        showText={(color) =>
                                                            color.toHexString() ===
                                                            "#000000"
                                                                ? "Transparent"
                                                                : color.toHexString()
                                                        }
                                                    />
                                                </div>
                                            )}
                                    </div>

                                    {/* Line Properties */}
                                    <div className="section">
                                        <div className="section-title">
                                            Line Properties
                                        </div>

                                        <div className="properties-grid">
                                            <div>
                                                <div className="property-label">
                                                    Stroke Width
                                                </div>
                                                <Slider
                                                    value={
                                                        selectedShape?.strokeWidth ||
                                                        2
                                                    }
                                                    onChange={
                                                        handleStrokeWidthChange
                                                    }
                                                    min={1}
                                                    max={20}
                                                    style={{ margin: 0 }}
                                                />
                                            </div>

                                            {(selectedShape?.type === "line" ||
                                                selectedShape?.type ===
                                                    "arrow") && (
                                                <div>
                                                    <div className="property-label">
                                                        Line Type
                                                    </div>
                                                    <Select
                                                        value={
                                                            selectedShape?.lineType ||
                                                            "solid"
                                                        }
                                                        onChange={
                                                            handleLineTypeChange
                                                        }
                                                        size="small"
                                                        style={{
                                                            width: "100%",
                                                        }}
                                                    >
                                                        {LINE_TYPES.map(
                                                            (type) => (
                                                                <Option
                                                                    key={
                                                                        type.value
                                                                    }
                                                                    value={
                                                                        type.value
                                                                    }
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        {
                                                                            type.icon
                                                                        }
                                                                        {
                                                                            type.label
                                                                        }
                                                                    </div>
                                                                </Option>
                                                            )
                                                        )}
                                                    </Select>
                                                </div>
                                            )}
                                        </div>

                                        {/* Opacity */}
                                        {selectedShape?.type !== "line" &&
                                            selectedShape?.type !== "arrow" && (
                                                <div className="mt-3">
                                                    <div className="property-label">
                                                        Fill Opacity
                                                    </div>
                                                    <Slider
                                                        value={
                                                            (selectedShape?.fillOpacity ||
                                                                0.5) * 100
                                                        }
                                                        onChange={
                                                            handleOpacityChange
                                                        }
                                                        min={0}
                                                        max={100}
                                                        style={{ margin: 0 }}
                                                    />
                                                </div>
                                            )}
                                    </div>

                                    {/* Quick Actions */}
                                    <div className="section">
                                        <div className="section-title">
                                            Actions
                                        </div>

                                        <div className="action-buttons">
                                            <Button
                                                type="primary"
                                                danger
                                                size="small"
                                                icon={<DeleteOutlined />}
                                                onClick={deleteSelectedShapes}
                                                className="action-button danger"
                                            >
                                                Delete
                                            </Button>

                                            <Button
                                                type="primary"
                                                size="small"
                                                icon={<CopyOutlined />}
                                                onClick={
                                                    duplicateSelectedShapes
                                                }
                                                className="action-button success"
                                            >
                                                Duplicate
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Position Info */}
                                    {selectedShape && (
                                        <div className="section">
                                            <div className="section-title">
                                                Position
                                            </div>

                                            <div className="position-info">
                                                <div className="position-grid">
                                                    <div className="position-item">
                                                        <div className="label">
                                                            X
                                                        </div>
                                                        <div className="value">
                                                            {
                                                                getShapePosition(
                                                                    selectedShape
                                                                ).x
                                                            }
                                                            px
                                                        </div>
                                                    </div>
                                                    <div className="position-item">
                                                        <div className="label">
                                                            Y
                                                        </div>
                                                        <div className="value">
                                                            {
                                                                getShapePosition(
                                                                    selectedShape
                                                                ).y
                                                            }
                                                            px
                                                        </div>
                                                    </div>
                                                    <div className="position-item">
                                                        <div className="label">
                                                            Width
                                                        </div>
                                                        <div className="value">
                                                            {
                                                                getShapePosition(
                                                                    selectedShape
                                                                ).width
                                                            }
                                                            px
                                                        </div>
                                                    </div>
                                                    <div className="position-item">
                                                        <div className="label">
                                                            Height
                                                        </div>
                                                        <div className="value">
                                                            {
                                                                getShapePosition(
                                                                    selectedShape
                                                                ).height
                                                            }
                                                            px
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default ShapeManipulationToolbar;
