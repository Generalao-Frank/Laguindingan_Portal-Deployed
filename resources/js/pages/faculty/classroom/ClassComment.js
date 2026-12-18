import React, { useState, useRef, useEffect } from "react";
import {
    Avatar,
    Button,
    Input,
    message,
    Modal,
    Empty,
} from "antd";
import {
    SendOutlined,
    UserOutlined,
    EditOutlined,
    DeleteOutlined,
    ExclamationCircleOutlined,
} from "@ant-design/icons";
import axiosConfig from "~/utils/axiosConfig";
import { useQuery, useMutation, useQueryClient } from "react-query";
import dayjs from "dayjs";
import secureLocalStorage from "react-secure-storage";
import "~/assets/scss/ClassComment.scss";

const ClassComment = ({ classworkId }) => {
    const messagesEndRef = useRef(null);
    const queryClient = useQueryClient();
    const [newComment, setNewComment] = useState("");
    const [editingComment, setEditingComment] = useState(null);
    const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
    const [commentToDelete, setCommentToDelete] = useState(null);
    const userID = secureLocalStorage.getItem("userID");

    // Fetch comments from API
    const { data: comments = [], isLoading, isError, refetch } = useQuery(
        ["classMessages", classworkId],
        async () => {
            const response = await axiosConfig.get(
                `classwork/${classworkId}/class-messages`
            );
            return response.data.map((comment) => ({
                ...comment,
                id: comment.id.toString(),
                author:
                    comment.sender_type === "teacher"
                        ? comment.teacher?.name || "Teacher"
                        : comment.user_id === userID
                        ? "You"
                        : comment.user?.name || "Student",
                datetime: dayjs(comment.created_at).fromNow(),
                displayTime: dayjs(comment.created_at).format("h:mm A"),
                avatar:
                    comment.sender_type === "teacher"
                        ? comment.teacher?.avatar
                        : comment.user?.avatar,
                isMine: comment.sender_type === "student" && comment.user_id === userID,
            }));
        },
        {
            enabled: !!classworkId,
            refetchInterval: 10000,
        }
    );

    // Create comment mutation
    const createCommentMutation = useMutation(
        async (content) => {
            const response = await axiosConfig.post(
                `classwork/${classworkId}/class-messages`,
                { content }
            );
            return response.data;
        },
        {
            onSuccess: () => {
                queryClient.invalidateQueries(["classMessages", classworkId]);
            },
            onError: () => {
                message.error("Failed to post comment");
            },
        }
    );

    // Update comment mutation
    const updateCommentMutation = useMutation(
        async ({ commentId, content }) => {
            const response = await axiosConfig.put(
                `classwork/${classworkId}/class-messages/${commentId}`,
                { content }
            );
            return response.data;
        },
        {
            onSuccess: () => {
                queryClient.invalidateQueries(["classMessages", classworkId]);
            },
            onError: () => {
                message.error("Failed to update comment");
            },
        }
    );

    // Delete comment mutation
    const deleteCommentMutation = useMutation(
        async (commentId) => {
            await axiosConfig.delete(
                `classwork/${classworkId}/class-messages/${commentId}`
            );
        },
        {
            onSuccess: () => {
                queryClient.invalidateQueries(["classMessages", classworkId]);
            },
            onError: () => {
                message.error("Failed to delete comment");
            },
        }
    );

    const handleSubmitComment = () => {
        if (!newComment.trim()) return;

        if (editingComment) {
            updateCommentMutation.mutate({
                commentId: editingComment,
                content: newComment.trim(),
            });
        } else {
            createCommentMutation.mutate(newComment.trim());
        }

        setNewComment("");
        setEditingComment(null);
    };

    const handleKeyPress = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmitComment();
        }
    };

    const handleEditComment = (comment) => {
        setNewComment(comment.content);
        setEditingComment(comment.id);
    };

    const handleDeleteComment = (commentId) => {
        deleteCommentMutation.mutate(commentId);
        setIsDeleteModalVisible(false);
        setCommentToDelete(null);
    };

    const showDeleteConfirm = (commentId) => {
        setCommentToDelete(commentId);
        setIsDeleteModalVisible(true);
    };

    // Auto-scroll to bottom when new comments are added
    useEffect(() => {
        if (comments.length > 0) {
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
            }, 100);
        }
    }, [comments]);

    // Group consecutive messages from same sender
    const groupedMessages = comments.reduce((acc, msg) => {
        const last = acc[acc.length - 1];
        if (last && last[0].author === msg.author && last[0].isMine === msg.isMine) {
            last.push(msg);
        } else {
            acc.push([msg]);
        }
        return acc;
    }, []);

    if (isLoading) {
        return (
            <div className="cc-container">
                <div className="cc-messages">
                    <div className="cc-empty">
                        <p>Loading messages...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="cc-container">
                <div className="cc-messages">
                    <div className="cc-error">
                        <ExclamationCircleOutlined />
                        <p>Failed to load messages</p>
                        <Button type="primary" onClick={() => refetch()}>
                            Retry
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="cc-container">
            <div className="cc-messages">
                {groupedMessages.length === 0 ? (
                    <div className="cc-empty">
                        <Empty description="No messages yet. Start the conversation!" />
                    </div>
                ) : (
                    groupedMessages.map((group, groupIdx) => {
                        const isFromMe = group[0].isMine;
                        const firstMsg = group[0];

                        return (
                            <div
                                key={groupIdx}
                                className={`cc-message-group cc-message-group--${
                                    isFromMe ? "sent" : "received"
                                }`}
                            >
                                {!isFromMe && (
                                    <Avatar
                                        src={firstMsg.avatar}
                                        icon={<UserOutlined />}
                                        className="cc-avatar"
                                    />
                                )}

                                <div
                                    className={`cc-message-col cc-message-col--${
                                        isFromMe ? "sent" : "received"
                                    }`}
                                >
                                    {!isFromMe && (
                                        <div className="cc-sender-name">{firstMsg.author}</div>
                                    )}

                                    {group.map((msg, msgIdx) => (
                                        <div key={msg.id} style={{ position: "relative" }}>
                                            <div
                                                className="cc-bubble"
                                                onContextMenu={(e) => {
                                                    if (msg.isMine) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                            >
                                                {msg.content}

                                                {msg.isMine && (
                                                    <div className="cc-actions">
                                                        <button
                                                            className="ant-btn ant-btn-text"
                                                            onClick={() => handleEditComment(msg)}
                                                            title="Edit"
                                                        >
                                                            <EditOutlined />
                                                        </button>
                                                        <button
                                                            className="ant-btn ant-btn-text"
                                                            data-danger="true"
                                                            onClick={() => showDeleteConfirm(msg.id)}
                                                            title="Delete"
                                                        >
                                                            <DeleteOutlined />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {msgIdx === group.length - 1 && (
                                                <div className="cc-time">{msg.displayTime}</div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="cc-input-area">
                <div className="cc-input-wrap">
                    <Input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={
                            editingComment ? "Edit your message..." : "Say something..."
                        }
                        disabled={
                            createCommentMutation.isLoading ||
                            updateCommentMutation.isLoading
                        }
                    />
                    <button
                        className="cc-send-btn"
                        onClick={handleSubmitComment}
                        disabled={
                            !newComment.trim() ||
                            createCommentMutation.isLoading ||
                            updateCommentMutation.isLoading
                        }
                        title={editingComment ? "Update message" : "Send message"}
                    >
                        <SendOutlined />
                    </button>
                </div>
                {editingComment && (
                    <div style={{ fontSize: "12px", color: "#65676b", marginTop: "6px" }}>
                        ✏️ Editing message (press Escape to cancel)
                    </div>
                )}
            </div>

            {/* Delete confirmation modal */}
            <Modal
                title="Delete Message"
                open={isDeleteModalVisible}
                onOk={() => handleDeleteComment(commentToDelete)}
                onCancel={() => {
                    setIsDeleteModalVisible(false);
                    setCommentToDelete(null);
                }}
                okText="Delete"
                okButtonProps={{ danger: true }}
                confirmLoading={deleteCommentMutation.isLoading}
                width={360}
            >
                <p>Are you sure you want to delete this message?</p>
            </Modal>
        </div>
    );
};

export default ClassComment;