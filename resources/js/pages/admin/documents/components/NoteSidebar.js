// components/NoteSidebar.js
import React, { useState } from "react";
import {
    Button,
    Tooltip,
    Divider,
    message,
    Radio,
    Space,
    Avatar,
    Badge,
    Tag,
    Popover,
    Dropdown,
} from "antd";
import {
    CommentOutlined,
    FileTextOutlined,
    SettingOutlined,
    ClockCircleOutlined,
    HistoryOutlined,
    StarOutlined,
    StarFilled,
    AppstoreOutlined,
    ExpandOutlined,
    CompressOutlined,
    CopyOutlined,
    ClearOutlined,
    BorderOutlined,
    DownOutlined,
    UpOutlined,
    LeftOutlined,
    RightOutlined,
    MessageOutlined,
    EyeOutlined,
    TeamOutlined,
    CheckCircleOutlined,
    LikeOutlined,
    QuestionCircleOutlined,
    BulbOutlined,
    ExclamationCircleOutlined,
    WarningOutlined,
    FilterOutlined,
    SortAscendingOutlined,
    UserOutlined,
    CheckOutlined,
    RocketOutlined,
    MoreOutlined,
    FilterFilled,
    SortDescendingOutlined,
    FireOutlined,
    AlertOutlined,
    TagOutlined,
    FolderOpenOutlined,
} from "@ant-design/icons";

// Discussion Summary Card Component
const DiscussionSummaryCard = ({
    discussion,
    index,
    isSelected,
    isExpanded,
    onSelect,
    onToggleExpand,
    shape,
}) => {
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

    const getDiscussionIcon = (type, color) => {
        const icons = {
            note: <CommentOutlined style={{ color }} />,
            comment: <CommentOutlined style={{ color }} />,
            highlight: <FileTextOutlined style={{ color }} />,
            question: <QuestionCircleOutlined style={{ color }} />,
            idea: <BulbOutlined style={{ color }} />,
            todo: <CheckCircleOutlined style={{ color }} />,
            important: <ExclamationCircleOutlined style={{ color }} />,
            feedback: <LikeOutlined style={{ color }} />,
            issue: <WarningOutlined style={{ color }} />,
            review: <EyeOutlined style={{ color }} />,
        };
        return icons[type] || <MessageOutlined style={{ color }} />;
    };
    const getDiscussionColor = (type) => {
        const colors = {
            note: "#1890ff",
            comment: "#52c41a",
            highlight: "#faad14",
            question: "#13c2c2",
            idea: "#722ed1",
            todo: "#fa8c16",
            important: "#ff4d4f",
            feedback: "#389e0d",
            issue: "#cf1322",
            review: "#08979c",
        };
        return colors[type] || "#1890ff";
    };

    const getPriorityColor = (priority) => {
        const colors = {
            low: "#52c41a",
            medium: "#faad14",
            high: "#ff4d4f",
            critical: "#f5222d",
        };
        return colors[priority] || "#666666";
    };

    const discussionColor = getDiscussionColor(discussion.type);
    const priorityColor = getPriorityColor(discussion.priority);
    const replyCount = discussion.replies?.length || 0;
    const reactionCount = Object.values(discussion.reactions || {}).reduce(
        (sum, users) => sum + (users?.length || 0),
        0
    );

    return (
        <div
            className={`discussion-summary-card ${
                isSelected ? "selected" : ""
            }`}
            style={{
                animationDelay: `${index * 50}ms`,
                borderLeft: `4px solid ${discussionColor}`,
            }}
            onClick={onSelect}
        >
            <div className="discussion-summary-header">
                <div className="discussion-icon-type">
                    <div
                        className="discussion-icon-wrapper"
                        style={{
                            background: `${discussionColor}15`,
                            borderColor: `${discussionColor}30`,
                        }}
                    >
                        {getDiscussionIcon(discussion.type, discussionColor)}
                    </div>
                    <div className="discussion-type-badge">
                        <Tag
                            color={discussionColor}
                            style={{ margin: 0, fontSize: 10 }}
                        >
                            {discussion.type.toUpperCase()}
                        </Tag>
                        {discussion.resolved && (
                            <Tag
                                color="success"
                                style={{ margin: 0, fontSize: 10 }}
                            >
                                RESOLVED
                            </Tag>
                        )}
                    </div>
                </div>

                <div className="discussion-priority">
                    <div
                        className="priority-dot"
                        style={{ background: priorityColor }}
                    />
                    <span className="priority-text">{discussion.priority}</span>
                </div>
            </div>

            <div className="discussion-summary-content">
                <div className="discussion-author-info">
                    <Avatar
                        size={20}
                        style={{
                            background: discussion.author?.color || "#667eea",
                            fontSize: 10,
                        }}
                    >
                        {discussion.author?.avatar || "U"}
                    </Avatar>
                    <span className="author-name">
                        {discussion.author?.name || "Unknown"}
                    </span>
                    <span className="discussion-time">
                        {formatTimeAgo(discussion.timestamp)}
                    </span>
                </div>

                <div className="discussion-preview">
                    {isExpanded ? (
                        <div className="discussion-text-expanded">
                            {discussion.content}
                        </div>
                    ) : (
                        <div className="discussion-text-collapsed">
                            {discussion.content.length > 120
                                ? `${discussion.content.substring(0, 120)}...`
                                : discussion.content}
                        </div>
                    )}
                </div>

                {discussion.content.length > 120 && (
                    <Button
                        type="text"
                        size="small"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleExpand();
                        }}
                        className="expand-toggle-btn"
                    >
                        {isExpanded ? "Show Less" : "Read More"}
                    </Button>
                )}
            </div>

            <div className="discussion-summary-footer">
                <div className="discussion-stats">
                    <Tooltip title={`${replyCount} replies`}>
                        <div className="stat-item">
                            <MessageOutlined style={{ fontSize: 12 }} />
                            <span>{replyCount}</span>
                        </div>
                    </Tooltip>
                    <Tooltip title={`${reactionCount} reactions`}>
                        <div className="stat-item">
                            <LikeOutlined style={{ fontSize: 12 }} />
                            <span>{reactionCount}</span>
                        </div>
                    </Tooltip>
                    <Tooltip
                        title={`${discussion.mentions?.length || 0} mentions`}
                    >
                        <div className="stat-item">
                            <TeamOutlined style={{ fontSize: 12 }} />
                            <span>{discussion.mentions?.length || 0}</span>
                        </div>
                    </Tooltip>
                    {discussion.attachments?.length > 0 && (
                        <Tooltip
                            title={`${discussion.attachments.length} attachments`}
                        >
                            <div className="stat-item">
                                <FileTextOutlined style={{ fontSize: 12 }} />
                                <span>{discussion.attachments.length}</span>
                            </div>
                        </Tooltip>
                    )}
                </div>

                <div className="discussion-location">
                    {discussion.section && (
                        <span className="section-badge">
                            {discussion.section}
                        </span>
                    )}
                    {discussion.pageNumber && (
                        <span className="page-badge">
                            Page {discussion.pageNumber}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

const NoteSidebar = ({
    currentPage,
    totalPages,
    discussions,
    shapes,
    selectedItem,
    selectedItemType,
    expandedDiscussions,
    discussionFilter,
    discussionSort,
    onPageChange,
    onDiscussionSelect,
    onToggleDiscussionExpand,
    onSetDiscussionFilter,
    onSetDiscussionSort,
}) => {
    const [filtersCollapsed, setFiltersCollapsed] = useState(true);

    // Get statistics for current page
    const getDiscussionStats = () => {
        const currentDiscussions = discussions.filter(
            (d) => d.pageNumber === currentPage
        );
        return {
            total: currentDiscussions.length,
            unresolved: currentDiscussions.filter((d) => !d.resolved).length,
            resolved: currentDiscussions.filter((d) => d.resolved).length,
            myDiscussions: currentDiscussions.filter(
                (d) => d.author?.isCurrentUser
            ).length,
            mentions: currentDiscussions.filter((d) =>
                d.mentions?.some((m) => m.isCurrentUser)
            ).length,
        };
    };

    const getFilteredDiscussions = () => {
        //let filtered = discussions.filter(d => d.pageNumber === currentPage);
        let filtered = discussions;

        // Apply filters
        if (discussionFilter !== "all") {
            if (discussionFilter === "unresolved") {
                filtered = filtered.filter((d) => !d.resolved);
            } else if (discussionFilter === "resolved") {
                filtered = filtered.filter((d) => d.resolved);
            } else if (discussionFilter === "my") {
                filtered = filtered.filter((d) => d.author?.isCurrentUser);
            } else if (discussionFilter === "mentions") {
                filtered = filtered.filter((d) =>
                    d.mentions?.some((m) => m.isCurrentUser)
                );
            } else {
                filtered = filtered.filter((d) => d.type === discussionFilter);
            }
        }

        // Apply sorting
        filtered = [...filtered].sort((a, b) => {
            switch (discussionSort) {
                case "recent":
                    return (
                        new Date(b.lastActivity || b.timestamp) -
                        new Date(a.lastActivity || a.timestamp)
                    );
                case "oldest":
                    return (
                        new Date(a.lastActivity || a.timestamp) -
                        new Date(b.lastActivity || b.timestamp)
                    );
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
                    return (a.resolved ? 1 : 0) - (b.resolved ? 1 : 0);
                case "replies":
                    return (b.replies?.length || 0) - (a.replies?.length || 0);
                case "popular":
                    const reactionsA = Object.values(a.reactions || {}).reduce(
                        (sum, users) => sum + users.length,
                        0
                    );
                    const reactionsB = Object.values(b.reactions || {}).reduce(
                        (sum, users) => sum + users.length,
                        0
                    );
                    return reactionsB - reactionsA;
                default:
                    return (
                        new Date(b.lastActivity || b.timestamp) -
                        new Date(a.lastActivity || a.timestamp)
                    );
            }
        });

        return filtered;
    };

    const stats = getDiscussionStats();
    const filteredDiscussions = getFilteredDiscussions();

    const toggleDiscussionExpanded = (discussionId) => {
        const currentExpanded = expandedDiscussions[currentPage] || [];
        const isExpanded = currentExpanded.includes(discussionId);

        const newExpanded = isExpanded
            ? currentExpanded.filter((id) => id !== discussionId)
            : [...currentExpanded, discussionId];

        onToggleDiscussionExpand(currentPage, newExpanded);
    };

    const handleExpandAll = () => {
        const allDiscussionIds = discussions
            .filter((d) => d.pageNumber === currentPage)
            .map((d) => d.id);
        onToggleDiscussionExpand(currentPage, allDiscussionIds);
        message.success("All discussions expanded");
    };

    const handleCollapseAll = () => {
        onToggleDiscussionExpand(currentPage, []);
        message.success("All discussions collapsed");
    };

    const handleCopyAll = () => {
        if (filteredDiscussions.length > 0) {
            const summaryText = filteredDiscussions
                .map(
                    (d) =>
                        `[${d.type.toUpperCase()}] ${d.author?.name}: ${
                            d.content
                        }`
                )
                .join("\n\n");
            navigator.clipboard.writeText(summaryText);
            message.success("Discussions copied to clipboard!");
        } else {
            message.warning("No discussions to copy");
        }
    };

    const handleClearFilters = () => {
        onSetDiscussionFilter("all");
        onSetDiscussionSort("recent");
        message.success("Filters cleared");
    };

    const calculatePageProgress = () => {
        return totalPages > 0 ? (currentPage / totalPages) * 100 : 0;
    };

    // Filter options
    const filterOptions = [
        {
            key: "all",
            label: "All Discussions",
            icon: <MessageOutlined />,
            color: "#1890ff",
        },
        {
            key: "unresolved",
            label: "Unresolved",
            icon: <ClockCircleOutlined />,
            color: "#ff4d4f",
        },
        {
            key: "resolved",
            label: "Resolved",
            icon: <CheckCircleOutlined />,
            color: "#52c41a",
        },
        {
            key: "my",
            label: "My Posts",
            icon: <UserOutlined />,
            color: "#722ed1",
        },
        {
            key: "mentions",
            label: "Mentions",
            icon: <TeamOutlined />,
            color: "#fa8c16",
        },
        {
            key: "feedback",
            label: "Feedback",
            icon: <LikeOutlined />,
            color: "#389e0d",
        },
        {
            key: "question",
            label: "Questions",
            icon: <QuestionCircleOutlined />,
            color: "#13c2c2",
        },
        {
            key: "idea",
            label: "Ideas",
            icon: <BulbOutlined />,
            color: "#722ed1",
        },
        {
            key: "todo",
            label: "To-Do",
            icon: <CheckCircleOutlined />,
            color: "#fa8c16",
        },
        {
            key: "important",
            label: "Important",
            icon: <ExclamationCircleOutlined />,
            color: "#ff4d4f",
        },
    ];

    // Sort options
    const sortOptions = [
        { key: "recent", label: "Most Recent", icon: <ClockCircleOutlined /> },
        { key: "oldest", label: "Oldest First", icon: <HistoryOutlined /> },
        {
            key: "priority",
            label: "By Priority",
            icon: <ExclamationCircleOutlined />,
        },
        {
            key: "resolved",
            label: "Resolved First",
            icon: <CheckCircleOutlined />,
        },
        { key: "popular", label: "Most Popular", icon: <FireOutlined /> },
        { key: "replies", label: "Most Replies", icon: <MessageOutlined /> },
    ];

    // Check if any filters are active
    const isFilterActive =
        discussionFilter !== "all" || discussionSort !== "recent";

    return (
        <div className="note-sidebar">
            {/* Header */}
            <div className="sidebar-header">
                <div className="header-gradient-border" />
                <div className="header-content">
                    <div className="header-title">
                        <div className="header-icon">
                            <MessageOutlined />
                        </div>
                        <div>
                            <div className="header-main-title">
                                Discussion Summary
                            </div>
                            {/* <div className="header-subtitle">
                                <span>Page</span>
                                <div className="page-badge">{currentPage}</div>
                            </div> */}
                        </div>
                    </div>

                    {/* Right side controls - Filters and Sort buttons */}
                    <div className="header-controls">
                        {/* Filter Button with Badge */}
                        <Popover
                            title={
                                <div className="popover-title">
                                    <FilterFilled
                                        style={{
                                            marginRight: 8,
                                            color: "#1890ff",
                                        }}
                                    />
                                    <span>Filter Discussions</span>
                                    {discussionFilter !== "all" && (
                                        <Badge
                                            count="1"
                                            size="small"
                                            style={{
                                                marginLeft: 8,
                                                backgroundColor: "#ff4d4f",
                                            }}
                                        />
                                    )}
                                </div>
                            }
                            content={
                                <div className="filters-popover-content">
                                    <div className="filter-section">
                                        <div className="section-title">
                                            Quick Filters
                                        </div>
                                        <div className="filter-options">
                                            {filterOptions
                                                .slice(0, 5)
                                                .map((filter) => (
                                                    <div
                                                        key={filter.key}
                                                        className={`filter-option ${
                                                            discussionFilter ===
                                                            filter.key
                                                                ? "active"
                                                                : ""
                                                        }`}
                                                        onClick={() =>
                                                            onSetDiscussionFilter(
                                                                filter.key
                                                            )
                                                        }
                                                    >
                                                        <div
                                                            className="filter-option-icon"
                                                            style={{
                                                                background: `${filter.color}15`,
                                                                color: filter.color,
                                                            }}
                                                        >
                                                            {filter.icon}
                                                        </div>
                                                        <span className="filter-option-label">
                                                            {filter.label}
                                                        </span>
                                                        {discussionFilter ===
                                                            filter.key && (
                                                            <CheckOutlined className="filter-checkmark" />
                                                        )}
                                                    </div>
                                                ))}
                                        </div>

                                        <div
                                            className="section-title"
                                            style={{ marginTop: 16 }}
                                        >
                                            By Type
                                        </div>
                                        <div className="type-filters">
                                            {filterOptions
                                                .slice(5)
                                                .map((filter) => (
                                                    <div
                                                        key={filter.key}
                                                        className={`type-filter-option ${
                                                            discussionFilter ===
                                                            filter.key
                                                                ? "active"
                                                                : ""
                                                        }`}
                                                        onClick={() =>
                                                            onSetDiscussionFilter(
                                                                filter.key
                                                            )
                                                        }
                                                        style={{
                                                            background:
                                                                discussionFilter ===
                                                                filter.key
                                                                    ? `${filter.color}10`
                                                                    : "white",
                                                            borderColor:
                                                                discussionFilter ===
                                                                filter.key
                                                                    ? filter.color
                                                                    : "rgba(0,0,0,0.08)",
                                                        }}
                                                    >
                                                        <div
                                                            className="type-filter-icon"
                                                            style={{
                                                                color: filter.color,
                                                            }}
                                                        >
                                                            {filter.icon}
                                                        </div>
                                                        <span className="type-filter-label">
                                                            {filter.label}
                                                        </span>
                                                    </div>
                                                ))}
                                        </div>

                                        <div className="filter-actions">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<ClearOutlined />}
                                                onClick={handleClearFilters}
                                                disabled={!isFilterActive}
                                                className="clear-filters-btn"
                                            >
                                                Clear Filters
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            }
                            trigger="click"
                            placement="bottomRight"
                            overlayClassName="filters-popover"
                        >
                            <Tooltip title="Filter Discussions">
                                <div className="filter-trigger">
                                    <FilterOutlined />
                                    {discussionFilter !== "all" && (
                                        <Badge
                                            dot
                                            style={{
                                                position: "absolute",
                                                top: 2,
                                                right: 2,
                                                backgroundColor: "#ff4d4f",
                                            }}
                                        />
                                    )}
                                </div>
                            </Tooltip>
                        </Popover>

                        {/* Sort Button */}
                        <Popover
                            title={
                                <div className="popover-title">
                                    <SortDescendingOutlined
                                        style={{
                                            marginRight: 8,
                                            color: "#1890ff",
                                        }}
                                    />
                                    <span>Sort Discussions</span>
                                </div>
                            }
                            content={
                                <div className="sort-popover-content">
                                    <div className="sort-options">
                                        {sortOptions.map((sort) => (
                                            <div
                                                key={sort.key}
                                                className={`sort-option ${
                                                    discussionSort === sort.key
                                                        ? "active"
                                                        : ""
                                                }`}
                                                data-sort={sort.key}
                                                onClick={() =>
                                                    onSetDiscussionSort(
                                                        sort.key
                                                    )
                                                }
                                            >
                                                <div className="sort-option-icon">
                                                    {sort.icon}
                                                </div>
                                                <span className="sort-option-label">
                                                    {sort.label}
                                                </span>
                                                {discussionSort ===
                                                    sort.key && (
                                                    <CheckOutlined className="sort-checkmark" />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            }
                            trigger="click"
                            placement="bottomRight"
                            overlayClassName="sort-popover"
                        >
                            <Tooltip title="Sort Discussions">
                                <div className="sort-trigger">
                                    <SortAscendingOutlined />
                                </div>
                            </Tooltip>
                        </Popover>

                        {/* Quick Actions Dropdown */}
                        <Dropdown
                            menu={{
                                items: [
                                    {
                                        key: "expand",
                                        label: "Expand All",
                                        icon: <ExpandOutlined />,
                                        onClick: handleExpandAll,
                                    },
                                    {
                                        key: "collapse",
                                        label: "Collapse All",
                                        icon: <CompressOutlined />,
                                        onClick: handleCollapseAll,
                                    },
                                    {
                                        key: "copy",
                                        label: "Copy Summaries",
                                        icon: <CopyOutlined />,
                                        onClick: handleCopyAll,
                                        disabled:
                                            filteredDiscussions.length === 0,
                                    },
                                    {
                                        type: "divider",
                                    },
                                    {
                                        key: "clear",
                                        label: "Clear All Filters",
                                        icon: <ClearOutlined />,
                                        danger: true,
                                        onClick: handleClearFilters,
                                        disabled: !isFilterActive,
                                    },
                                ],
                            }}
                            trigger={["click"]}
                            placement="bottomRight"
                        >
                            <Tooltip title="More Actions">
                                <div className="actions-trigger">
                                    <MoreOutlined />
                                </div>
                            </Tooltip>
                        </Dropdown>
                    </div>
                </div>

                {/* Stats section */}
                <div style={{ display: "none" }} className="header-stats">
                    <div className="stats-grid">
                        <Tooltip title="Total Discussions">
                            <div className="stat-item">
                                <div
                                    className="stat-icon"
                                    style={{ background: "#1890ff" }}
                                >
                                    <MessageOutlined />
                                </div>
                                <div className="stat-count">{stats.total}</div>
                                <div className="stat-label">Total</div>
                            </div>
                        </Tooltip>

                        <Tooltip title="Unresolved">
                            <div className="stat-item">
                                <div
                                    className="stat-icon"
                                    style={{ background: "#ff4d4f" }}
                                >
                                    <AlertOutlined />
                                </div>
                                <div className="stat-count">
                                    {stats.unresolved}
                                </div>
                                <div className="stat-label">Pending</div>
                            </div>
                        </Tooltip>

                        <Tooltip title="My Posts">
                            <div className="stat-item">
                                <div
                                    className="stat-icon"
                                    style={{ background: "#52c41a" }}
                                >
                                    <UserOutlined />
                                </div>
                                <div className="stat-count">
                                    {stats.myDiscussions}
                                </div>
                                <div className="stat-label">My Posts</div>
                            </div>
                        </Tooltip>

                        <Tooltip title="Active Filter">
                            <div className="stat-item">
                                <div
                                    className="stat-icon"
                                    style={{ background: "#fa8c16" }}
                                >
                                    <FilterFilled />
                                </div>
                                <div className="stat-count">
                                    {discussionFilter !== "all" ? "1" : "0"}
                                </div>
                                <div className="stat-label">Filter</div>
                            </div>
                        </Tooltip>
                    </div>
                </div>

                {/* Active Filters Bar */}
                {isFilterActive && (
                    <div className="active-filters-bar">
                        <div className="active-filters-content">
                            <TagOutlined
                                style={{ fontSize: 12, marginRight: 8 }}
                            />
                            <span className="active-filters-text">
                                {discussionFilter !== "all" && (
                                    <Tag
                                        color="blue"
                                        style={{ marginRight: 4 }}
                                    >
                                        {discussionFilter
                                            .replace("-", " ")
                                            .toUpperCase()}
                                    </Tag>
                                )}
                                {discussionSort !== "recent" && (
                                    <Tag color="purple">
                                        Sorted by {discussionSort}
                                    </Tag>
                                )}
                            </span>
                            <Button
                                type="text"
                                size="small"
                                icon={<ClearOutlined />}
                                onClick={handleClearFilters}
                                className="clear-filters-btn"
                                style={{ marginLeft: "auto" }}
                            >
                                Clear
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Discussions List Container */}
            <div className="discussions-list-container">
                <div className="discussions-list">
                    {filteredDiscussions.length > 0 ? (
                        <div className="discussions-grid">
                            {filteredDiscussions.map((discussion, index) => (
                                <DiscussionSummaryCard
                                    key={discussion.id}
                                    discussion={discussion}
                                    index={index}
                                    isSelected={
                                        selectedItem === discussion.id &&
                                        selectedItemType === "discussion"
                                    }
                                    isExpanded={expandedDiscussions[
                                        currentPage
                                    ]?.includes(discussion.id)}
                                    onSelect={() =>
                                        onDiscussionSelect(discussion.id)
                                    }
                                    onToggleExpand={() =>
                                        toggleDiscussionExpanded(discussion.id)
                                    }
                                    shape={
                                        discussion.shapeId
                                            ? shapes.find(
                                                  (s) =>
                                                      s.id ===
                                                      discussion.shapeId
                                              )
                                            : null
                                    }
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="empty-discussions">
                            <FolderOpenOutlined />
                            <div className="empty-title">
                                No discussions found
                            </div>
                            <div className="empty-subtitle">
                                {discussionFilter !== "all"
                                    ? "Try changing your filters"
                                    : "Start a discussion by selecting a shape"}
                            </div>
                            {discussionFilter !== "all" && (
                                <Button
                                    type="primary"
                                    size="small"
                                    onClick={handleClearFilters}
                                    style={{ marginTop: 16 }}
                                >
                                    Clear Filters
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="sidebar-footer">
                <div className="footer-line" />
                <div className="footer-content">
                    <div className="page-info">
                        <div className="page-badge-large">
                            <div className="page-icon">
                                <FileTextOutlined />
                            </div>
                            <div>
                                <div className="current-page-large">
                                    {currentPage}
                                </div>
                                <div className="total-pages-small">
                                    of {totalPages}
                                </div>
                            </div>
                        </div>
                        {totalPages > 0 && (
                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{
                                        width: `${calculatePageProgress()}%`,
                                    }}
                                />
                                <div
                                    className="progress-glow"
                                    style={{
                                        width: `${calculatePageProgress()}%`,
                                    }}
                                />
                            </div>
                        )}
                    </div>
                    <div className="footer-navigation">
                        <div className="nav-buttons-group">
                            <Tooltip title="Previous Page">
                                <Button
                                    size="small"
                                    icon={<LeftOutlined />}
                                    onClick={() =>
                                        onPageChange(
                                            Math.max(1, currentPage - 1)
                                        )
                                    }
                                    disabled={currentPage === 1}
                                    className="footer-nav-button"
                                />
                            </Tooltip>
                            <Divider
                                type="vertical"
                                className="footer-nav-divider"
                            />
                            <Tooltip title="Next Page">
                                <Button
                                    size="small"
                                    icon={<RightOutlined />}
                                    onClick={() =>
                                        onPageChange(
                                            Math.min(
                                                totalPages,
                                                currentPage + 1
                                            )
                                        )
                                    }
                                    disabled={currentPage === totalPages}
                                    className="footer-nav-button"
                                />
                            </Tooltip>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NoteSidebar;
