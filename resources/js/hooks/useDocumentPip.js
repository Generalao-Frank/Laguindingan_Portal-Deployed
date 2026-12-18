import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Document Picture-in-Picture hook.
 *
 * Opens a real, separate always-on-top OS window (via the
 * `documentPictureInPicture` API) that stays visible even when the user
 * switches to another browser tab or minimizes this one.
 *
 * IMPORTANT: `openPip()` MUST be called synchronously from a user gesture
 * (e.g. a button's onClick). The browser requires an active user activation
 * to grant the window; calling it later from an effect/timeout throws
 * NotAllowedError and the window never opens.
 *
 * Supported in Chromium browsers (Chrome/Edge 116+) on a secure context
 * (https or localhost). Returns `isSupported: false` elsewhere.
 */

// Clone existing <style>/<link rel=stylesheet> into the PiP window so the
// portal content keeps the app's styling.
const syncStylesToWindow = (targetWin) => {
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((el) => {
        try {
            targetWin.document.head.appendChild(el.cloneNode(true));
        } catch (_) {}
    });
};

// Mirror styles added after the window opens (e.g. antd injecting CSS-in-JS).
const watchNewStyles = (targetWin) => {
    const observer = new MutationObserver((mutations) => {
        mutations.forEach(({ addedNodes }) => {
            addedNodes.forEach((node) => {
                if (
                    node.nodeName === "STYLE" ||
                    (node.nodeName === "LINK" && node.rel === "stylesheet")
                ) {
                    try {
                        targetWin.document.head.appendChild(node.cloneNode(true));
                    } catch (_) {}
                }
            });
        });
    });

    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
};

const useDocumentPip = ({ width = 300, height = 520, onClose } = {}) => {
    const [pipContainer, setPipContainer] = useState(null);
    const pipWinRef = useRef(null);
    const stopStyleWatchRef = useRef(null);
    const onCloseRef = useRef(onClose);

    // Keep the latest onClose without forcing openPip to change identity.
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    const isSupported =
        typeof window !== "undefined" && "documentPictureInPicture" in window;

    const closePip = useCallback(() => {
        stopStyleWatchRef.current?.();
        stopStyleWatchRef.current = null;
        const win = pipWinRef.current;
        pipWinRef.current = null;
        setPipContainer(null);
        if (win && !win.closed) win.close();
    }, []);

    // Call this DIRECTLY from a user gesture. Resolves true if the window
    // opened, false if unsupported / activation missing / user denied.
    const openPip = useCallback(async () => {
        if (!isSupported) return false;
        // Already open — reuse it.
        if (pipWinRef.current && !pipWinRef.current.closed) return true;

        let pipWin;
        try {
            pipWin = await window.documentPictureInPicture.requestWindow({
                width,
                height,
            });
        } catch (_) {
            // NotAllowedError (no user activation) or the request was denied.
            return false;
        }

        pipWinRef.current = pipWin;
        syncStylesToWindow(pipWin);
        stopStyleWatchRef.current = watchNewStyles(pipWin);

        pipWin.document.documentElement.style.cssText =
            "height:100%;margin:0;padding:0;";
        pipWin.document.body.style.cssText =
            "margin:0;padding:0;background:transparent;height:100%;";

        const container = pipWin.document.createElement("div");
        container.style.cssText = "height:100%;display:flex;flex-direction:column;";
        pipWin.document.body.appendChild(container);

        setPipContainer(container);

        // User closed the window via the native control / "back to tab".
        pipWin.addEventListener("pagehide", () => {
            stopStyleWatchRef.current?.();
            stopStyleWatchRef.current = null;
            pipWinRef.current = null;
            setPipContainer(null);
            onCloseRef.current?.();
        });

        return true;
    }, [isSupported, width, height]);

    // Make sure the window is torn down if the host component unmounts.
    useEffect(() => closePip, [closePip]);

    return { pipContainer, isSupported, openPip, closePip };
};

export default useDocumentPip;
