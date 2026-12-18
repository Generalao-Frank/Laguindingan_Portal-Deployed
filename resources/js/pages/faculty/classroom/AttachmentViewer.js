import React, { useCallback } from "react";
import { List, Typography } from "antd";
import useFileViewer from "~/hooks/useFileViewer";
import { CLASSWORK_ATTACHMENT } from "~/utils/constant";
import { formatDate } from "~/utils/helper";

const { Text } = Typography;

/**
 * AttachmentViewer Component
 * Handles rendering and displaying attachment list with file preview
 * Separated from main component to prevent reloads on parent updates
 */
const AttachmentViewer = ({ attachments = [] }) => {
    const { handleFileClick, renderFileIcon } = useFileViewer(
        CLASSWORK_ATTACHMENT,
    );

    const renderAttachmentsList = useCallback(
        () => (
            <List
                className="attachment-list"
                dataSource={attachments}
                locale={{ emptyText: "No attachments" }}
                renderItem={(file) => (
                    <List.Item
                        onClick={() => handleFileClick(file)}
                        className="attachment-item attachment-item--clickable"
                        style={{ cursor: "pointer" }}
                    >
                        <List.Item.Meta
                            avatar={renderFileIcon(file)}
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
                                            {formatDate(file.created_at, true)}
                                        </div>
                                    )}
                                </div>
                            }
                        />
                    </List.Item>
                )}
            />
        ),
        [attachments, handleFileClick, renderFileIcon],
    );

    return (
        <>
            {renderAttachmentsList()}
            <_FileViewerModal />
        </>
    );
};

/**
 * Internal FileViewerModal Component
 * Handles the actual modal display
 */
const _FileViewerModal = () => {
    const { FileViewerModal } = useFileViewer(CLASSWORK_ATTACHMENT);
    return <FileViewerModal />;
};

export default React.memo(AttachmentViewer);
