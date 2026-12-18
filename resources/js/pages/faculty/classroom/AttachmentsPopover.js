import React, { useCallback, useMemo } from "react";
import { List, Typography, Popover, Button, Tooltip, Space, Image } from "antd";
import {
    PaperClipOutlined,
    PictureOutlined,
    FileOutlined,
} from "@ant-design/icons";
import { formatDate } from "~/utils/helper";
import { CLASSWORK_ATTACHMENT } from "~/utils/constant";

const { Text } = Typography;

const IMAGE_EXTS = ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"];

const isImage = (file) => IMAGE_EXTS.includes((file?.ext || "").toLowerCase());

/**
 * AttachmentsPopover Component
 * Images render as a thumbnail grid backed by antd's Image.PreviewGroup
 * (built-in slider: prev/next arrows, zoom, rotate, counter). Other files
 * stay in a detailed, clickable list.
 */
const AttachmentsPopover = ({
    attachments = [],
    handleFileClick,
    renderFileIcon,
}) => {
    const hasAttachments = attachments?.length > 0;

    const { images, files } = useMemo(() => {
        const imgs = [];
        const others = [];
        (attachments || []).forEach((file) => {
            if (isImage(file)) imgs.push(file);
            else others.push(file);
        });
        return { images: imgs, files: others };
    }, [attachments]);

    const renderAttachmentsContent = useCallback(
        () => (
            <div className="attachment-popover-body">
                {images.length > 0 && (
                    <div className="attachment-gallery">
                        <div className="attachment-gallery__head">
                            <PictureOutlined />
                            <span>Images</span>
                            <em>{images.length}</em>
                            <Text
                                type="secondary"
                                className="attachment-gallery__hint"
                            >
                                Click to open slider
                            </Text>
                        </div>
                        <div className="attachment-gallery__grid">
                            <Image.PreviewGroup>
                                {images.map((file, index) => (
                                    <div
                                        className="attachment-thumb"
                                        key={file.id ?? file.file_link ?? index}
                                    >
                                        <Image
                                            className="attachment-thumb__img"
                                            src={
                                                CLASSWORK_ATTACHMENT +
                                                file.file_link
                                            }
                                            alt={file.name || "attachment"}
                                            rootClassName="attachment-thumb__root"
                                        />
                                        {file.name && (
                                            <span className="attachment-thumb__name">
                                                {file.name}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </Image.PreviewGroup>
                        </div>
                    </div>
                )}

                {files.length > 0 && (
                    <List
                        className="attachment-list"
                        dataSource={files}
                        locale={{ emptyText: "No files" }}
                        renderItem={(file) => (
                            <List.Item
                                onClick={() => handleFileClick(file)}
                                className="attachment-item attachment-item--clickable"
                                style={{ cursor: "pointer" }}
                            >
                                <List.Item.Meta
                                    avatar={
                                        <span className="attachment-item__icon">
                                            {renderFileIcon(file)}
                                        </span>
                                    }
                                    title={
                                        <Text strong>
                                            {file.type === "file"
                                                ? "View File"
                                                : "Open Link"}
                                        </Text>
                                    }
                                    description={
                                        <div className="attachment-meta">
                                            <div className="attachment-name">
                                                {file.name || "Click to view"}
                                            </div>
                                            {file.created_at && (
                                                <div className="attachment-date">
                                                    Added{" "}
                                                    {formatDate(
                                                        file.created_at,
                                                        true,
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    }
                                />
                                {file.ext && (
                                    <span className="attachment-item__ext">
                                        {file.ext.toUpperCase()}
                                    </span>
                                )}
                            </List.Item>
                        )}
                    />
                )}

                {!hasAttachments && (
                    <div className="attachment-empty">
                        <FileOutlined />
                        <span>No attachments</span>
                    </div>
                )}
            </div>
        ),
        [images, files, hasAttachments, handleFileClick, renderFileIcon],
    );

    return (
        <Tooltip title="Files">
            <Popover
                content={renderAttachmentsContent()}
                overlayClassName="attachment-popover"
                title={
                    <div className="attachment-popover__title">
                        <Space>
                            <PaperClipOutlined style={{ color: "#faad14" }} />
                            <span>Attachments</span>
                        </Space>
                        <span className="attachment-popover__badge">
                            {attachments?.length || 0}
                        </span>
                    </div>
                }
                trigger="click"
                placement="left"
            >
                <Button
                    icon={<PaperClipOutlined />}
                    className="card-tool-btn icon-only has-count"
                >
                    <span className="card-tool-count">
                        {attachments?.length || 0}
                    </span>
                </Button>
            </Popover>
        </Tooltip>
    );
};

export default React.memo(AttachmentsPopover);
