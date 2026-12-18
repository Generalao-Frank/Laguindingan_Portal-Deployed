// components/VirtualizedPdfViewer.jsx
import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { List } from 'react-window';
import { AutoSizer } from 'react-virtualized-auto-sizer';
import { debounce } from 'lodash';

const VirtualizedPdfViewer = ({
  pdf,
  numPages,
  scale,
  zoomLevel,
  shapes,
  tool,
  selectedShapes,
  currentPage,
  onPageChange,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onShapeSelect,
  renderPage
}) => {
    
  const listRef = useRef(null);
  const containerRef = useRef(null);
  const [visiblePages, setVisiblePages] = useState(new Set([1, 2, 3]));
  const [pageHeights, setPageHeights] = useState({});
  const [scrollPosition, setScrollPosition] = useState(0);
  const [loadingPages, setLoadingPages] = useState(new Set());
  const [initialized, setInitialized] = useState(false);

  // Calculate page height
  const calculatePageHeight = useCallback((pageNum) => {
    if (!pdf || !pageHeights[pageNum]) {
      // Default height if not calculated yet
      return Math.round(800 * scale * (zoomLevel / 100)) + 48; // Page + margin
    }
    return Math.round(pageHeights[pageNum] * (zoomLevel / 100)) + 48;
  }, [pdf, pageHeights, scale, zoomLevel]);

  // Calculate page heights on demand
  useEffect(() => {
    const calculateHeights = async () => {
      if (!pdf) return;
      
      const heights = {};
      const promises = [];
      
      // Calculate for visible pages
      Array.from(visiblePages).forEach(pageNum => {
        if (!pageHeights[pageNum] && !loadingPages.has(pageNum)) {
          promises.push(
            (async () => {
              setLoadingPages(prev => new Set([...prev, pageNum]));
              try {
                const page = await pdf.getPage(pageNum);
                const viewport = page.getViewport({ scale: 1 });
                heights[pageNum] = viewport.height * scale;
              } catch (error) {
                console.error(`Error calculating height for page ${pageNum}:`, error);
                heights[pageNum] = 800 * scale;
              } finally {
                setLoadingPages(prev => {
                  const newSet = new Set(prev);
                  newSet.delete(pageNum);
                  return newSet;
                });
              }
            })()
          );
        }
      });
      
      if (promises.length > 0) {
        await Promise.all(promises);
        setPageHeights(prev => ({ ...prev, ...heights }));
      }
    };
    
    calculateHeights();
  }, [pdf, scale, visiblePages]);

  // Intersection Observer setup
  useEffect(() => {
    if (!containerRef.current || numPages === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const newlyVisible = new Set();
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const pageNum = parseInt(entry.target.dataset.page, 10);
            if (!isNaN(pageNum)) {
              newlyVisible.add(pageNum);
              // Preload nearby pages for smooth scrolling
              const start = Math.max(1, pageNum - 2);
              const end = Math.min(numPages, pageNum + 2);
              for (let i = start; i <= end; i++) {
                newlyVisible.add(i);
              }
            }
          }
        });

        if (newlyVisible.size > 0) {
          setVisiblePages(prev => {
            const combined = new Set([...prev, ...newlyVisible]);
            // Limit to reasonable cache size
            if (combined.size > 30) {
              const array = Array.from(combined).sort((a, b) => a - b);
              return new Set(array.slice(-30));
            }
            return combined;
          });
        }
      },
      {
        root: containerRef.current,
        rootMargin: '200px 0px',
        threshold: 0.01
      }
    );

    // Observe page elements with delay to ensure they exist
    const observerTimeout = setTimeout(() => {
      const pageElements = document.querySelectorAll('[data-page]');
      pageElements.forEach(el => observer.observe(el));
    }, 100);

    return () => {
      clearTimeout(observerTimeout);
      observer.disconnect();
    };
  }, [numPages, visiblePages]);

  // Scroll to current page when it changes
  useEffect(() => {
    if (listRef.current && currentPage && pageHeights[currentPage]) {
      let totalHeight = 0;
      for (let i = 1; i < currentPage; i++) {
        totalHeight += calculatePageHeight(i);
      }
      
      // Scroll with animation
      listRef.current.scrollTo(totalHeight);
    }
  }, [currentPage, calculatePageHeight, pageHeights]);

  // Handle scroll events
  const handleScroll = useCallback(
    debounce(({ scrollOffset, scrollUpdateWasRequested }) => {
      if (scrollUpdateWasRequested) return;
      
      setScrollPosition(scrollOffset);
      
      // Determine current visible page based on scroll position
      let accumulatedHeight = 0;
      let currentVisiblePage = 1;
      
      for (let i = 1; i <= numPages; i++) {
        accumulatedHeight += calculatePageHeight(i);
        if (scrollOffset < accumulatedHeight) {
          currentVisiblePage = i;
          break;
        }
      }
      
      if (currentVisiblePage !== currentPage && onPageChange) {
        onPageChange(currentVisiblePage);
      }
    }, 150),
    [numPages, currentPage, calculatePageHeight, onPageChange]
  );

  // Get item size for virtual list
  const getItemSize = useCallback((index) => {
    return calculatePageHeight(index + 1);
  }, [calculatePageHeight]);

  // Virtualized row renderer
  const Row = useCallback(({ index, style }) => {
    const pageNum = index + 1;
    const isVisible = visiblePages.has(pageNum);
    const pageHeight = calculatePageHeight(pageNum) - 48; // Subtract margin
    
    return (
      <div 
        style={{
          ...style,
          padding: '0 16px',
          boxSizing: 'border-box'
        }}
        data-page={pageNum}
      >
        {isVisible ? (
          <MemoizedPageContainer
            pageNum={pageNum}
            scale={scale}
            zoomLevel={zoomLevel}
            shapes={shapes}
            tool={tool}
            selectedShapes={selectedShapes}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onShapeSelect={onShapeSelect}
            renderPage={renderPage}
            pageHeight={pageHeight}
          />
        ) : (
          <PagePlaceholder 
            pageNum={pageNum}
            height={pageHeight}
          />
        )}
      </div>
    );
  }, [
    visiblePages, 
    scale, 
    zoomLevel, 
    shapes, 
    tool, 
    selectedShapes,
    onMouseDown, 
    onMouseMove, 
    onMouseUp, 
    onShapeSelect, 
    renderPage,
    calculatePageHeight
  ]);

  // Reset list when dimensions change
  useEffect(() => {
    if (listRef.current) {
      listRef.current.resetAfterIndex(0);
    }
  }, [zoomLevel, scale, pageHeights]);

  // Initialize after first render
  useEffect(() => {
    if (numPages > 0 && !initialized) {
      setInitialized(true);
      setVisiblePages(new Set([1, 2, 3]));
    }
  }, [numPages, initialized]);

  return (
    <div 
      ref={containerRef}
      className="virtualized-pdf-container"
      style={{ 
        width: '100%', 
        height: '100%',
        position: 'relative'
      }}
    >
      <AutoSizer>
        {({ height, width }) => {
          if (height === 0 || width === 0) {
            return (
              <div style={{ 
                width, 
                height, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                background: '#f5f5f5'
              }}>
                <div className="loading-spinner" />
              </div>
            );
          }
          
          return (
            <List
              ref={listRef}
              height={height}
              width={width}
              itemCount={numPages}
              itemSize={getItemSize}
              overscanCount={3}
              onScroll={handleScroll}
              className="virtualized-list"
              style={{ overflowX: 'hidden' }}
              useIsScrolling={true}
            >
              {Row}
            </List>
          );
        }}
      </AutoSizer>
      
      {/* Optional scroll position indicator */}
      <div className="scroll-position-indicator">
        Page {currentPage} of {numPages}
      </div>
    </div>
  );
};

// Memoized page container
const MemoizedPageContainer = React.memo(({
  pageNum,
  scale,
  zoomLevel,
  shapes,
  tool,
  selectedShapes,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onShapeSelect,
  renderPage,
  pageHeight
}) => {
  const containerRef = useRef(null);
  
  // Filter shapes for this page
  const pageShapes = useMemo(() => 
    shapes.filter(shape => shape.page === pageNum),
    [shapes, pageNum]
  );

  const handleMouseDown = useCallback((e) => {
    if (onMouseDown) {
      onMouseDown(e, pageNum);
    }
  }, [onMouseDown, pageNum]);

  const handleMouseMove = useCallback((e) => {
    if (onMouseMove) {
      onMouseMove(e, pageNum);
    }
  }, [onMouseMove, pageNum]);

  const handleMouseUp = useCallback((e) => {
    if (onMouseUp) {
      onMouseUp(e, pageNum);
    }
  }, [onMouseUp, pageNum]);

  return (
    <div
      ref={containerRef}
      className="page-container-wrapper"
      style={{ height: pageHeight }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        // Clean up any active drawing
        if (onMouseUp) {
          onMouseUp({}, pageNum);
        }
      }}
    >
      {renderPage ? (
        renderPage(pageNum)
      ) : (
        <div className="default-page-content">
          <div className="page-header">
            <span className="page-number">Page {pageNum}</span>
          </div>
          <div className="page-canvas-area">
            {/* Canvas will be rendered here */}
          </div>
        </div>
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison function for React.memo
  return !(
    prevProps.pageNum !== nextProps.pageNum ||
    prevProps.scale !== nextProps.scale ||
    prevProps.zoomLevel !== nextProps.zoomLevel ||
    prevProps.tool !== nextProps.tool ||
    prevProps.pageHeight !== nextProps.pageHeight ||
    prevProps.shapes.length !== nextProps.shapes.length ||
    prevProps.selectedShapes.length !== nextProps.selectedShapes.length
  );
});

// Placeholder component for non-visible pages
const PagePlaceholder = React.memo(({ pageNum, height }) => {
  return (
    <div 
      className="page-placeholder"
      style={{ 
        height: `${height}px`,
        position: 'relative'
      }}
      data-placeholder={pageNum}
    >
      <div className="placeholder-content">
        <div className="spinner" />
        <div className="placeholder-text">
          Loading page {pageNum}...
        </div>
      </div>
    </div>
  );
});

// Default display name for debugging
MemoizedPageContainer.displayName = 'MemoizedPageContainer';
PagePlaceholder.displayName = 'PagePlaceholder';

export default VirtualizedPdfViewer;