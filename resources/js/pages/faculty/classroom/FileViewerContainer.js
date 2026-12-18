import React from "react";
import useFileViewer from "~/hooks/useFileViewer";
import { CLASSWORK_ATTACHMENT } from "~/utils/constant";

/**
 * FileViewerContainer Component
 * Isolated file viewer modal to prevent unnecessary reloads
 * from parent component re-renders
 */
const FileViewerContainer = () => {
    const { handleFileClick, renderFileIcon, FileViewerModal } =
        useFileViewer(CLASSWORK_ATTACHMENT);

    // Export for parent component usage if needed
    React.useImperativeHandle = (ref) => ({
        handleFileClick,
        renderFileIcon,
    });

    return <FileViewerModal />;
};

export default React.memo(FileViewerContainer);
