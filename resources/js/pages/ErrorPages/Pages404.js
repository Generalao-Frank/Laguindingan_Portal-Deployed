import React from "react";
import { Button } from "antd";

const DEFAULT_MESSAGES = {
    400: "The request could not be processed.",
    403: "You do not have permission to access this page.",
    404: "Sorry, the page you visited does not exist.",
    419: "Your session has expired. Please try again.",
    422: "Some information is invalid. Please review and try again.",
    500: "Something went wrong on the server.",
};

const buildErrorMessage = (rawMessage) => {
    if (!rawMessage) {
        return "";
    }

    if (typeof rawMessage === "string") {
        return rawMessage;
    }

    if (Array.isArray(rawMessage)) {
        return rawMessage.filter(Boolean).join(" ");
    }

    if (typeof rawMessage === "object") {
        return Object.values(rawMessage)
            .flat()
            .filter(Boolean)
            .join(" ");
    }

    return "";
};

const Pages404 = ({ history, location }) => {
    const params = new URLSearchParams(location?.search || "");
    const statusParam = params.get("status");
    const statusCode = Number(statusParam) || 404;
    const title = String(statusCode);
    const message = buildErrorMessage(params.get("message"));
    const fallbackMessage =
        DEFAULT_MESSAGES[statusCode] || DEFAULT_MESSAGES[500];
    const displayMessage = message || fallbackMessage;
    const isNotFound = statusCode === 404;

    const handleBackHome = () => {
        history.push("/");
    };

    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "100vh",
                padding: "24px",
                background:
                    "radial-gradient(circle at top, rgba(239, 68, 68, 0.14), transparent 32%), linear-gradient(180deg, #fff7f7 0%, #fff 100%)",
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: "720px",
                    background: "#ffffff",
                    border: "1px solid rgba(220, 38, 38, 0.12)",
                    borderRadius: "28px",
                    boxShadow: "0 24px 60px rgba(15, 23, 42, 0.12)",
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        padding: "18px 24px",
                        borderBottom: "1px solid rgba(220, 38, 38, 0.12)",
                        background:
                            "linear-gradient(135deg, rgba(254, 242, 242, 0.96), rgba(255, 255, 255, 0.98))",
                    }}
                >
                    <div
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "8px 14px",
                            borderRadius: "999px",
                            background: "rgba(220, 38, 38, 0.1)",
                            color: "#b91c1c",
                            fontSize: "13px",
                            fontWeight: "700",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                        }}
                    >
                        System Error
                    </div>
                </div>

                <div style={{ padding: "32px 24px" }}>
                    <div
                        style={{
                            display: "inline-block",
                            marginBottom: "18px",
                            padding: "12px 18px",
                            borderRadius: "20px",
                            background: isNotFound ? "#f8fafc" : "#fef2f2",
                            border: isNotFound
                                ? "1px solid rgba(148, 163, 184, 0.24)"
                                : "1px solid rgba(248, 113, 113, 0.28)",
                        }}
                    >
                        <div
                            style={{
                                fontSize: "13px",
                                fontWeight: "700",
                                color: isNotFound ? "#475569" : "#b91c1c",
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                marginBottom: "6px",
                            }}
                        >
                            Error Code
                        </div>
                        <div
                            style={{
                                fontSize: "48px",
                                lineHeight: 1,
                                fontWeight: "800",
                                color: isNotFound ? "#0f172a" : "#dc2626",
                            }}
                        >
                            {title}
                        </div>
                    </div>

                    <h1
                        style={{
                            margin: "0 0 12px",
                            color: "#0f172a",
                            fontSize: "30px",
                            fontWeight: "800",
                            lineHeight: 1.15,
                        }}
                    >
                        {isNotFound ? "Page not found" : "Something went wrong"}
                    </h1>

                    <div
                        style={{
                            padding: "18px 20px",
                            borderRadius: "18px",
                            background: "#fff5f5",
                            border: "1px solid rgba(248, 113, 113, 0.22)",
                            marginBottom: "24px",
                        }}
                    >
                        <div
                            style={{
                                fontSize: "13px",
                                fontWeight: "700",
                                color: "#b91c1c",
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                marginBottom: "8px",
                            }}
                        >
                            Error Message
                        </div>
                        <div
                            style={{
                                color: "#7f1d1d",
                                fontSize: "16px",
                                lineHeight: 1.7,
                                fontWeight: "500",
                                wordBreak: "break-word",
                            }}
                        >
                            {displayMessage}
                        </div>
                    </div>

                    <Button type="primary" onClick={handleBackHome}>
                        Back Home
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default Pages404;
