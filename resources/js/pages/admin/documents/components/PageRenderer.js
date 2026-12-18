
import React, { memo, useCallback, useMemo } from 'react';
import { FileTextOutlined } from '@ant-design/icons';
import { Typography, Badge } from 'antd';
const { Title, Paragraph, Text } = Typography;

const ShapeRenderer = memo(({ 
    shape, 
    isSelected, 
    shapeNote, 
    notePosition, 
    noteColors, 
    noteIcons, 
    token, 
    getAntIconSVGPath,
    onShapeSelect,
    onShapeDragStart,
    selectedShapes 
}) => {
    const hasNote = !!shapeNote;
    const noteColor = shapeNote?.color || noteColors[0];
    
    const handleClick = useCallback((e) => {
        onShapeSelect(shape.id, e);
    }, [shape.id, onShapeSelect]);
    
    const handleMouseDown = useCallback((e) => {
        onShapeDragStart(shape.id, e);
    }, [shape.id, onShapeDragStart]);

    const interactiveProps = {
        onClick: handleClick,
        onMouseDown: handleMouseDown,
        style: {
            cursor: isSelected ? 'move' : 'pointer',
            pointerEvents: 'auto',
        },
    };

    switch (shape.type) {
        case 'highlight':
            return (
                <g key={shape.id}>
                    <rect
                        x={shape.rect.x}
                        y={shape.rect.y}
                        width={shape.rect.width}
                        height={shape.rect.height}
                        fill={shape.color}
                        opacity={shape.opacity}
                        stroke={isSelected ? token.colorPrimary : 'transparent'}
                        strokeWidth={isSelected ? 2 : 0}
                        strokeDasharray={isSelected ? '5,5' : 'none'}
                        {...interactiveProps}
                    />
                    {hasNote && notePosition && !isSelected && (
                        <NoteIndicator 
                            x={notePosition.x} 
                            y={notePosition.y} 
                            noteColor={noteColor} 
                            r={16} 
                        />
                    )}
                </g>
            );
            
        // Add other shape cases...
        
        default:
            return null;
    }
});

ShapeRenderer.displayName = 'ShapeRenderer';

// Memoized note icon component
const NoteIcon = memo(({ shape, shapeNote, notePosition, noteColors, noteIcons, getAntIconSVGPath }) => {
    const noteColor = shapeNote.color || noteColors[0];
    const noteIconColor = noteColor.icon;
    
    return (
        <g style={{ pointerEvents: 'none' }}>
            <path
                d={getAntIconSVGPath(shapeNote.type)}
                transform={`translate(${notePosition.x - 12}, ${notePosition.y - 12}) scale(0.8)`}
                fill={noteIconColor}
                stroke="none"
                style={{
                    pointerEvents: 'none',
                    userSelect: 'none',
                }}
            />
        </g>
    );
});

NoteIcon.displayName = 'NoteIcon';

// Memoized drawing preview component
const DrawingPreview = memo(({ drawing, pageNum }) => {
    if (!drawing || drawing.page !== pageNum) return null;
    
    switch (drawing.type) {
        case 'line':
        case 'arrow':
            return (
                <g>
                    <line
                        x1={drawing.x1}
                        y1={drawing.y1}
                        x2={drawing.x2}
                        y2={drawing.y2}
                        stroke={drawing.color}
                        strokeWidth={drawing.strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray="5,5"
                    />
                    {drawing.type === 'arrow' && (
                        <polygon
                            points={`
                                ${drawing.x2},${drawing.y2}
                                ${drawing.x2 - 10},${drawing.y2 - 5}
                                ${drawing.x2 - 10},${drawing.y2 + 5}
                            `}
                            fill={drawing.color}
                        />
                    )}
                </g>
            );
            
        case 'circle':
            return (
                <circle
                    cx={(drawing.x1 + drawing.x2) / 2}
                    cy={(drawing.y1 + drawing.y2) / 2}
                    r={Math.abs(drawing.x2 - drawing.x1) / 2}
                    stroke={drawing.color}
                    strokeWidth={drawing.strokeWidth}
                    fill="none"
                    strokeDasharray="5,5"
                />
            );
            
        case 'rectangle':
            return (
                <rect
                    x={Math.min(drawing.x1, drawing.x2)}
                    y={Math.min(drawing.y1, drawing.y2)}
                    width={Math.abs(drawing.x2 - drawing.x1)}
                    height={Math.abs(drawing.y2 - drawing.y1)}
                    stroke={drawing.color}
                    strokeWidth={drawing.strokeWidth}
                    fill="none"
                    strokeDasharray="5,5"
                />
            );
            
        default:
            return null;
    }
});

DrawingPreview.displayName = 'DrawingPreview';

// Memoized selection component
const SelectionRect = memo(({ 
    isSelecting, 
    selection, 
    pageNum, 
    tool, 
    settings, 
    token,
    tools 
}) => {
    if (!isSelecting || !selection || selection.page !== pageNum) return null;
    
    return (
        <rect
            x={Math.min(selection.startX, selection.endX)}
            y={Math.min(selection.startY, selection.endY)}
            width={Math.abs(selection.endX - selection.startX)}
            height={Math.abs(selection.endY - selection.startY)}
            fill={tool === tools.HIGHLIGHT ? settings.highlightColor : token.colorPrimary}
            opacity={tool === tools.HIGHLIGHT ? 0.3 : 0.1}
            stroke={tool === tools.HIGHLIGHT ? settings.highlightColor : token.colorPrimary}
            strokeWidth={2}
            strokeDasharray="5,5"
        />
    );
});

SelectionRect.displayName = 'SelectionRect';

// Now create the main PageRenderer component
const PageRenderer = memo(({
    pageNum,
    canvas,
    pageData,
    shapes,
    notes,
    comments,
    zoomLevel,
    token,
    currentPage,
    tool,
    settings,
    showGrid,
    isDrawingFreehand,
    freehandPoints,
    isSelecting,
    selection,
    selectedShapes,
    drawing,
    tools,
    noteIcons,
    noteColors,
    getCursor,
    getShapeNote,
    getNoteIndicatorPosition,
    getShapeBoundingBox,
    getResizeHandlePosition,
    handleShapeSelect,
    handleShapeDragStart,
    handleResizeStart,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleFreehandEnd,
    handleDrawingEnd,
    handleShapeDragEnd,
    handleResizeEnd,
    getAntIconSVGPath,
    setIsSelecting,
    setDrawing,
    isDrawing,
    isDragging,
    resizingShape,
    NoteColors,
    TOOL_TYPES
}) => {
    const pageDatum = pageData?.[pageNum];
    
    if (!canvas || !pageDatum) return null;

    // Memoize page-specific data
    const pageShapes = useMemo(() => 
        shapes.filter(s => s.page === pageNum), 
        [shapes, pageNum]
    );
    
    const pageComments = useMemo(() => 
        comments.filter(c => 
            shapes.find(s => s.id === c.shapeId && s.page === pageNum)
        ), 
        [comments, shapes, pageNum]
    );

    // Memoize event handlers for this page
    const handleMouseDownForPage = useCallback((e) => {
        handleMouseDown(e, pageNum);
    }, [handleMouseDown, pageNum]);
    
    const handleMouseMoveForPage = useCallback((e) => {
        handleMouseMove(e, pageNum);
    }, [handleMouseMove, pageNum]);
    
    const handleMouseUpForPage = useCallback((e) => {
        handleMouseUp(e, pageNum);
    }, [handleMouseUp, pageNum]);
    
    const handleMouseLeave = useCallback(() => {
        if (isDrawingFreehand) handleFreehandEnd();
        if (isDrawing) handleDrawingEnd();
        if (isSelecting) setIsSelecting(false);
        if (drawing) setDrawing(null);
        if (isDragging) handleShapeDragEnd();
        if (resizingShape) handleResizeEnd();
    }, [
        isDrawingFreehand, isDrawing, isSelecting, drawing, isDragging, resizingShape,
        handleFreehandEnd, handleDrawingEnd, setIsSelecting, setDrawing, handleShapeDragEnd, handleResizeEnd
    ]);

    // Get cursor style
    const cursorClass = getCursor ? getCursor() : '';

    return (
        <div
            key={pageNum}
            className={`page-container ${cursorClass}`}
            style={{
                position: 'relative',
                marginBottom: 48,
                backgroundColor: '#fff',
                boxShadow: token.boxShadowLG,
                borderRadius: token.borderRadiusLG,
                overflow: 'hidden',
                border: `1px solid ${token.colorBorderSecondary}`,
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'top center',
                transition: 'transform 0.2s ease',
                margin: '0 auto 48px',
                width: canvas.width,
                height: canvas.height,
            }}
            onMouseDown={handleMouseDownForPage}
            onMouseMove={handleMouseMoveForPage}
            onMouseUp={handleMouseUpForPage}
            onMouseLeave={handleMouseLeave}
        >
            {showGrid && <div className="grid-overlay" />}
            <img
                src={canvas.toDataURL()}
                alt={`Page ${pageNum}`}
                className="pdf-canvas"
                style={{ width: '100%', height: '100%' }}
            />
            <svg 
                className="svg-overlay" 
                style={{ 
                    width: '100%', 
                    height: '100%', 
                    position: 'absolute', 
                    top: 0, 
                    left: 0 
                }}
            >
                {/* Render shapes */}
                {pageShapes.map((shape) => {
                    const isSelected = selectedShapes.includes(shape.id);
                    const shapeNote = getShapeNote(shape.id, currentPage);
                    const notePosition = shapeNote ? getNoteIndicatorPosition(shape) : null;
                    
                    return (
                        <ShapeRenderer
                            key={shape.id}
                            shape={shape}
                            isSelected={isSelected}
                            shapeNote={shapeNote}
                            notePosition={notePosition}
                            noteColors={noteColors}
                            noteIcons={noteIcons}
                            token={token}
                            getAntIconSVGPath={getAntIconSVGPath}
                            onShapeSelect={handleShapeSelect}
                            onShapeDragStart={handleShapeDragStart}
                            selectedShapes={selectedShapes}
                        />
                    );
                })}
                
                {/* Render note icons */}
                {pageShapes.map((shape) => {
                    const isSelected = selectedShapes.includes(shape.id);
                    const shapeNote = getShapeNote(shape.id, currentPage);
                    const notePosition = shapeNote ? getNoteIndicatorPosition(shape) : null;
                    
                    if (!shapeNote || !notePosition || isSelected) return null;
                    
                    return (
                        <NoteIcon
                            key={`note-icon-${shape.id}`}
                            shape={shape}
                            shapeNote={shapeNote}
                            notePosition={notePosition}
                            noteColors={noteColors}
                            noteIcons={noteIcons}
                            getAntIconSVGPath={getAntIconSVGPath}
                        />
                    );
                })}
                
                {/* Render drawing preview */}
                <DrawingPreview drawing={drawing} pageNum={pageNum} />
                
                {/* Render freehand drawing in progress */}
                {isDrawingFreehand && freehandPoints.length > 1 && (
                    <path
                        d={`M ${freehandPoints[0].x} ${freehandPoints[0].y} ` +
                            freehandPoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')}
                        stroke={settings.lineColor}
                        strokeWidth={settings.strokeWidth}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="5,5"
                    />
                )}
                
                {/* Render selection rectangle */}
                <SelectionRect 
                    isSelecting={isSelecting}
                    selection={selection}
                    pageNum={pageNum}
                    tool={tool}
                    settings={settings}
                    token={token}
                    tools={tools}
                />
                
                {/* Render shape handles for selected shapes */}
                {selectedShapes.map((shapeId) => {
                    const shape = shapes.find(s => s.id === shapeId && s.page === pageNum);
                    if (!shape) return null;

                    const bbox = getShapeBoundingBox(shape);
                    if (!bbox) return null;

                    return (
                        <g key={`${shapeId}-handles`}>
                            <rect
                                x={bbox.x - 4}
                                y={bbox.y - 4}
                                width={bbox.width + 8}
                                height={bbox.height + 8}
                                fill="transparent"
                                stroke="#1890ff"
                                strokeWidth="2"
                                strokeDasharray="5,5"
                                pointerEvents="none"
                            />

                            {['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'].map((handleType) => {
                                const { x, y } = getResizeHandlePosition(bbox, handleType);
                                return (
                                    <circle
                                        key={`${shapeId}-${handleType}`}
                                        cx={x}
                                        cy={y}
                                        r={4}
                                        fill="#fff"
                                        stroke="#1890ff"
                                        strokeWidth="2"
                                        cursor={`${handleType}-resize`}
                                        onMouseDown={(e) => handleResizeStart(shapeId, handleType, e)}
                                        style={{ pointerEvents: 'auto' }}
                                    />
                                );
                            })}

                            <circle
                                cx={bbox.x + bbox.width / 2}
                                cy={bbox.y - 20}
                                r={4}
                                fill="#fff"
                                stroke="#1890ff"
                                strokeWidth="2"
                                cursor="move"
                                onMouseDown={(e) => {
                                    e.stopPropagation();
                                }}
                                style={{ pointerEvents: 'auto' }}
                            />
                        </g>
                    );
                })}
            </svg>

            <div className="page-number-stats">
                <FileTextOutlined style={{ color: token.colorPrimary }} />
                <Text strong>Page {pageNum}</Text>
                {pageShapes.length > 0 && (
                    <Badge
                        count={pageShapes.length}
                        style={{
                            backgroundColor: token.colorPrimary,
                            fontSize: 10,
                        }}
                    />
                )}
            </div>

            {pageShapes.length > 0 && (
                <div className="page-annotation-summary">
                    <Text type="secondary">
                        {pageShapes.length} annotations • {pageComments.length} comments
                    </Text>
                </div>
            )}
        </div>
    );
}, (prevProps, nextProps) => {
    // Custom comparison function for memo
    return (
        prevProps.pageNum === nextProps.pageNum &&
        prevProps.canvas === nextProps.canvas &&
        prevProps.pageData?.[prevProps.pageNum] === nextProps.pageData?.[nextProps.pageNum] &&
        prevProps.shapes.length === nextProps.shapes.length &&
        prevProps.selectedShapes.length === nextProps.selectedShapes.length &&
        prevProps.zoomLevel === nextProps.zoomLevel &&
        prevProps.isDrawingFreehand === nextProps.isDrawingFreehand &&
        prevProps.isSelecting === nextProps.isSelecting &&
        prevProps.drawing === nextProps.drawing &&
        prevProps.freehandPoints?.length === nextProps.freehandPoints?.length &&
        prevProps.selection === nextProps.selection &&
        prevProps.tool === nextProps.tool &&
        prevProps.currentPage === nextProps.currentPage &&
        prevProps.showGrid === nextProps.showGrid &&
        prevProps.notes[prevProps.currentPage]?.length === nextProps.notes[nextProps.currentPage]?.length
    );
});

PageRenderer.displayName = 'PageRenderer';

export default PageRenderer;

//  <div className="pdf-viewer">
//                                 {Array.from(
//                                     { length: numPages },
//                                     (_, i) => i + 1
//                                 ).map((pageNum) => (
//                                     <PageRenderer
//                                         key={pageNum}
//                                         pageNum={pageNum}
//                                         canvas={canvasRefs.current[pageNum]}
//                                         pageData={pageData}
//                                         shapes={shapes}
//                                         notes={notes}
//                                         comments={comments}
//                                         zoomLevel={zoomLevel}
//                                         token={token}
//                                         currentPage={currentPage}
//                                         tool={tool}
//                                         settings={settings}
//                                         showGrid={showGrid}
//                                         isDrawingFreehand={isDrawingFreehand}
//                                         freehandPoints={freehandPoints}
//                                         isSelecting={isSelecting}
//                                         selection={selection}
//                                         selectedShapes={selectedShapes}
//                                         drawing={drawing}
//                                         tools={Tools}
//                                         noteIcons={noteIcons}
//                                         noteColors={NoteColors}
//                                         getCursor={getCursor}
//                                         getShapeNote={(shapeId, page) =>
//                                             (notes[page] || []).find(
//                                                 (n) => n.shapeId === shapeId
//                                             )
//                                         }
//                                         getNoteIndicatorPosition={
//                                             getNoteIndicatorPosition
//                                         }
//                                         getShapeBoundingBox={
//                                             getShapeBoundingBox
//                                         }
//                                         getResizeHandlePosition={
//                                             getResizeHandlePosition
//                                         }
//                                         handleShapeSelect={handleShapeSelect}
//                                         handleShapeDragStart={
//                                             handleShapeDragStart
//                                         }
//                                         handleResizeStart={handleResizeStart}
//                                         handleMouseDown={handleMouseDown}
//                                         handleMouseMove={handleMouseMove}
//                                         handleMouseUp={handleMouseUp}
//                                         handleFreehandEnd={handleFreehandEnd}
//                                         handleDrawingEnd={handleDrawingEnd}
//                                         handleShapeDragEnd={handleShapeDragEnd}
//                                         handleResizeEnd={handleResizeEnd}
//                                         getAntIconSVGPath={getAntIconSVGPath}
//                                         setIsSelecting={setIsSelecting}
//                                         setDrawing={setDrawing}
//                                         isDrawing={isDrawing}
//                                         isDragging={isDragging}
//                                         resizingShape={resizingShape}
//                                         NoteColors={NoteColors}
//                                         TOOL_TYPES={TOOL_TYPES}
//                                     />
//                                 ))}
//                             </div>