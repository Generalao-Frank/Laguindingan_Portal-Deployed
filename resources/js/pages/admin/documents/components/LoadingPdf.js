import React from "react";
import { Progress, Typography, Space, Card, Row, Col, Spin } from "antd";
import {
    FilePdfOutlined,
    LoadingOutlined,
    ClockCircleOutlined,
    FileTextOutlined,
    SyncOutlined,
    CheckCircleOutlined,
} from "@ant-design/icons";

const { Title, Text } = Typography;

const PdfLoading = ({ progress = 0, message = "Loading PDF document...", totalPages = 0, pagesLoaded = 0 }) => {
    const getStatusMessage = () => {
        if (progress < 30) return "Initializing document...";
        if (progress < 60) return "Loading pages...";
        if (progress < 90) return "Rendering content...";
        return "Finalizing...";
    };

    const getStatusIcon = () => {
        if (progress < 30) return <LoadingOutlined spin />;
        if (progress < 60) return <FileTextOutlined />;
        if (progress < 90) return <SyncOutlined spin />;
        return <CheckCircleOutlined />;
    };

    return (
        <div style={styles.container}>
            <Card
                style={styles.card}
                bordered={false}
                bodyStyle={{ padding: 0 }}
            >
                {/* Header with logo */}
                <div style={styles.header}>
                    <div style={styles.logoContainer}>
                        <div style={styles.logoCircle}>
                            <FilePdfOutlined style={styles.logoIcon} />
                        </div>
                        {/* <Spin 
              indicator={<LoadingOutlined style={{ fontSize: 24, color: '#1890ff' }} spin />}
              style={styles.logoSpin}
            /> */}
                    </div>

                    <div style={styles.titleContainer}>
                        <Title level={3} style={styles.title}>
                            Loading PDF
                        </Title>
                        <Text type="secondary" style={styles.subtitle}>
                            {message}
                        </Text>
                    </div>
                </div>

                {/* Progress section */}
                <div style={styles.progressSection}>
                    <Space
                        direction="vertical"
                        size="middle"
                        style={{ width: "100%" }}
                    >
                        {/* Status indicator */}
                        <div style={styles.statusIndicator}>
                            <div style={styles.statusIcon}>
                                {getStatusIcon()}
                            </div>
                            <Text style={styles.statusText}>
                                {getStatusMessage()}
                            </Text>
                        </div>

                        {/* Progress bar */}
                        <div style={{ width: "100%" }}>
                            <Progress
                                percent={progress}
                                strokeColor={{
                                    "0%": "#1890ff",
                                    "50%": "#52c41a",
                                    "100%": "#73d13d",
                                }}
                                strokeWidth={6}
                                showInfo={false}
                                style={{ marginBottom: 8 }}
                            />

                            <div style={styles.progressInfo}>
                                <Text style={styles.progressPercent}>
                                    {progress}%
                                </Text>
                                <div style={styles.progressDots}>
                                    {[0, 25, 50, 75, 100].map((point) => (
                                        <div
                                            key={point}
                                            style={{
                                                ...styles.progressDot,
                                                backgroundColor:
                                                    progress >= point
                                                        ? "#1890ff"
                                                        : "#f0f0f0",
                                                boxShadow:
                                                    progress >= point
                                                        ? "0 0 8px rgba(24, 144, 255, 0.4)"
                                                        : "none",
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Stats row */}
                        <Row gutter={[16, 16]} style={styles.statsRow}>
                            <Col span={8}>
                                <Card
                                    size="small"
                                    bordered={false}
                                    style={styles.statCard}
                                    bodyStyle={styles.statCardBody}
                                >
                                    <FileTextOutlined style={styles.statIcon} />
                                    <div>
                                        <Text
                                            type="secondary"
                                            style={styles.statLabel}
                                        >
                                            Pages
                                        </Text>
                                        <Text strong style={styles.statValue}>
                                            {totalPages > 0
                                                ? `${pagesLoaded}/${totalPages}`
                                                : "--"}
                                        </Text>
                                    </div>
                                </Card>
                            </Col>

                            <Col span={8}>
                                <Card
                                    size="small"
                                    bordered={false}
                                    style={styles.statCard}
                                    bodyStyle={styles.statCardBody}
                                >
                                    <ClockCircleOutlined
                                        style={styles.statIcon}
                                    />
                                    <div>
                                        <Text
                                            type="secondary"
                                            style={styles.statLabel}
                                        >
                                            Time
                                        </Text>
                                        <Text strong style={styles.statValue}>
                                            {Math.floor(progress / 33)}s
                                        </Text>
                                    </div>
                                </Card>
                            </Col>

                            <Col span={8}>
                                <Card
                                    size="small"
                                    bordered={false}
                                    style={styles.statCard}
                                    bodyStyle={styles.statCardBody}
                                >
                                    <SyncOutlined style={styles.statIcon} />
                                    <div>
                                        <Text
                                            type="secondary"
                                            style={styles.statLabel}
                                        >
                                            Speed
                                        </Text>
                                        <Text strong style={styles.statValue}>
                                            {Math.round(progress / 10)}%
                                        </Text>
                                    </div>
                                </Card>
                            </Col>
                        </Row>

                        {/* Loading tips */}
                        <div style={styles.tipsContainer}>
                            <Text type="secondary" style={styles.tipsTitle}>
                                <LoadingOutlined style={{ marginRight: 8 }} />
                                Loading Tips
                            </Text>

                            <Space
                                direction="vertical"
                                size="small"
                                style={{ width: "100%" }}
                            >
                                <div style={styles.tipItem}>
                                    <div style={styles.tipDot} />
                                    <Text
                                        type="secondary"
                                        style={styles.tipText}
                                    >
                                        Large PDFs may take longer to process
                                    </Text>
                                </div>

                                <div style={styles.tipItem}>
                                    <div style={styles.tipDot} />
                                    <Text
                                        type="secondary"
                                        style={styles.tipText}
                                    >
                                        Preview will appear as pages load
                                    </Text>
                                </div>

                                <div style={styles.tipItem}>
                                    <div style={styles.tipDot} />
                                    <Text
                                        type="secondary"
                                        style={styles.tipText}
                                    >
                                        You can navigate while loading
                                    </Text>
                                </div>
                            </Space>
                        </div>
                    </Space>
                </div>

                {/* Footer */}
                <div style={styles.footer}>
                    <Text type="secondary" style={styles.footerText}>
                        Please wait while we prepare your document...
                    </Text>
                </div>
            </Card>
        </div>
    );
};

const styles = {
    container: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(255, 255, 255, 0.5)", // Semi-transparent white
    backdropFilter: "blur(2px)", // Light blur
    zIndex: 9999,
},
    card: {
        width: "90%",
        maxWidth: 480,
        borderRadius: 12,
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
        overflow: "hidden",
    },
    header: {
        display: "flex",
        alignItems: "center",
        padding: "32px 32px 24px",
        background: "linear-gradient(135deg, #f6ffed 0%, #e6f7ff 100%)",
        borderBottom: "1px solid #f0f0f0",
    },
    logoContainer: {
        position: "relative",
        marginRight: 20,
    },
    logoCircle: {
        width: 60,
        height: 60,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #1890ff 0%, #52c41a 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)",
    },
    logoIcon: {
        fontSize: 28,
        color: "#ffffff",
    },
    logoSpin: {
        position: "absolute",
        top: -4,
        left: -4,
        right: -4,
        bottom: -4,
    },
    titleContainer: {
        flex: 1,
    },
    title: {
        margin: 0,
        background: "linear-gradient(45deg, #1890ff, #52c41a)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundClip: "text",
    },
    subtitle: {
        fontSize: 14,
    },
    progressSection: {
        padding: "32px",
    },
    statusIndicator: {
        display: "flex",
        alignItems: "center",
        marginBottom: 16,
    },
    statusIcon: {
        fontSize: 18,
        color: "#1890ff",
        marginRight: 12,
    },
    statusText: {
        fontSize: 16,
        fontWeight: 500,
    },
    progressInfo: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 8,
    },
    progressPercent: {
        fontSize: 18,
        fontWeight: 600,
        color: "#1890ff",
    },
    progressDots: {
        display: "flex",
        gap: "60px",
        position: "relative",
    },
    progressDot: {
        width: 12,
        height: 12,
        borderRadius: "50%",
        transition: "all 0.3s ease",
    },
    statsRow: {
        marginTop: 24,
    },
    statCard: {
        background: "#fafafa",
        borderRadius: 8,
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
    },
    statCardBody: {
        padding: "16px 12px",
        display: "flex",
        alignItems: "center",
    },
    statIcon: {
        fontSize: 20,
        color: "#1890ff",
        marginRight: 12,
    },
    statLabel: {
        fontSize: 12,
        display: "block",
    },
    statValue: {
        fontSize: 18,
        color: "#1890ff",
        display: "block",
    },
    tipsContainer: {
        marginTop: 24,
        padding: 16,
        background: "#fafafa",
        borderRadius: 8,
    },
    tipsTitle: {
        display: "flex",
        alignItems: "center",
        marginBottom: 12,
        fontSize: 14,
        fontWeight: 500,
    },
    tipItem: {
        display: "flex",
        alignItems: "center",
        padding: "4px 0",
    },
    tipDot: {
        width: 6,
        height: 6,
        borderRadius: "50%",
        backgroundColor: "#1890ff",
        marginRight: 12,
        opacity: 0.6,
    },
    tipText: {
        fontSize: 13,
    },
    footer: {
        padding: "16px 32px",
        background: "#fafafa",
        borderTop: "1px solid #f0f0f0",
        textAlign: "center",
    },
    footerText: {
        fontSize: 12,
    },
};

export default PdfLoading;
