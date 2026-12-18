import React, { useState, useMemo, useCallback, memo } from "react";
import {
    Card,
    Modal,
    Table,
    Button,
    Descriptions,
    Space,
    Tag,
    Typography,
    Progress,
    Spin,
    Empty,
    Segmented,
} from "antd";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    ResponsiveContainer,
    CartesianGrid,
    LabelList,
} from "recharts";
import {
    RiseOutlined,
    FallOutlined,
    BarChartOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    FileTextOutlined,
    PercentageOutlined,
    BgColorsOutlined,
} from "@ant-design/icons";
import useQuestionsStatics from "~/hooks/useQuestionsStatics";
import "~/assets/scss/QuizStatistics.scss";

const { Text, Title } = Typography;

const RoundedBar = (props) => {
    const { x, y, width, height, fill } = props;
    const radius = 6;

    return (
        <g>
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                fill={fill}
                rx={radius}
                ry={radius}
            />
        </g>
    );
};

const CustomAxisTick = ({ x, y, payload, onTickClick }) => {
    const truncatedValue =
        payload.value.length > 15
            ? `${payload.value.substring(0, 15)}...`
            : payload.value;

    return (
        <g transform={`translate(${x},${y})`}>
            <text
                x={0}
                y={0}
                dy={16}
                textAnchor="end"
                fill="#64748b"
                transform="rotate(-35)"
                onClick={() => onTickClick(payload.payload)}
                className="quiz-statistics__axis-tick"
            >
                {truncatedValue}
            </text>
        </g>
    );
};

const QuizStatistics = ({ classwork_id }) => {
    const {
        data: questionList = [],
        isLoading,
        isFetching,
    } = useQuestionsStatics(classwork_id);

    const [viewType, setViewType] = useState("strength");
    const [isListModalVisible, setIsListModalVisible] = useState(false);
    const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
    const [modalType, setModalType] = useState(null);
    const [selectedQuestion, setSelectedQuestion] = useState(null);

    const processedQuestions = useMemo(() => {
        if (!questionList.length) return [];

        return questionList.map((q) => {
            const total = q.correct + q.wrong;
            const accuracy = total > 0 ? (q.correct / total) * 100 : 0;
            const successRate =
                total > 0 ? ((q.correct / total) * 100).toFixed(1) : "0.0";

            return {
                ...q,
                total,
                accuracy,
                successRate,
                strength: q.correct,
                weakness: q.wrong,
                performanceColor:
                    accuracy >= 70
                        ? "#52c41a"
                        : accuracy >= 40
                          ? "#faad14"
                          : "#ff4d4f",
            };
        });
    }, [questionList]);

    const top5Questions = useMemo(() => {
        if (!processedQuestions.length) return [];

        if (viewType === "strength") {
            return [...processedQuestions]
                .sort((a, b) => b.correct - a.correct)
                .slice(0, 5);
        }

        return [...processedQuestions]
            .sort((a, b) => b.wrong - a.wrong)
            .slice(0, 5);
    }, [processedQuestions, viewType]);

    const allQuestionsSorted = useMemo(() => {
        if (!processedQuestions.length) return [];

        if (modalType === "strength") {
            return [...processedQuestions].sort((a, b) => b.correct - a.correct);
        }

        if (modalType === "weakness") {
            return [...processedQuestions].sort((a, b) => b.wrong - a.wrong);
        }

        return [];
    }, [processedQuestions, modalType]);

    const summaryStats = useMemo(() => {
        if (!processedQuestions.length) {
            return { totalQuestions: 0, avgAccuracy: 0, totalResponses: 0 };
        }

        const totalQuestions = processedQuestions.length;
        const totalResponses = processedQuestions.reduce(
            (sum, q) => sum + q.total,
            0,
        );
        const avgAccuracy =
            totalResponses > 0
                ? (
                      (processedQuestions.reduce(
                          (sum, q) => sum + q.correct,
                          0,
                      ) /
                          totalResponses) *
                      100
                  ).toFixed(1)
                : 0;

        return { totalQuestions, avgAccuracy, totalResponses };
    }, [processedQuestions]);

    const handleViewListClick = useCallback((type) => {
        setModalType(type);
        setIsListModalVisible(true);
    }, []);

    const handleItemClick = useCallback((itemData) => {
        if (itemData) {
            setSelectedQuestion(itemData);
            setIsDetailsModalVisible(true);
        }
    }, []);

    const handleCloseListModal = useCallback(() => {
        setIsListModalVisible(false);
        setModalType(null);
    }, []);

    const handleCloseDetailsModal = useCallback(() => {
        setIsDetailsModalVisible(false);
        setSelectedQuestion(null);
    }, []);

    const columns = [
        {
            title: "Question",
            dataIndex: "question",
            key: "question",
            ellipsis: true,
            width: "40%",
        },
        {
            title: "Correct",
            dataIndex: "correct",
            key: "correct",
            sorter: (a, b) => a.correct - b.correct,
            render: (value, record) => (
                <Space className="quiz-statistics__metric-inline">
                    <CheckCircleOutlined className="quiz-statistics__icon--success" />
                    <Text strong className="quiz-statistics__text--success">
                        {value}
                    </Text>
                    <Text type="secondary">
                        ({((value / record.total) * 100).toFixed(1)}%)
                    </Text>
                </Space>
            ),
        },
        {
            title: "Wrong",
            dataIndex: "wrong",
            key: "wrong",
            sorter: (a, b) => a.wrong - b.wrong,
            render: (value, record) => (
                <Space className="quiz-statistics__metric-inline">
                    <CloseCircleOutlined className="quiz-statistics__icon--danger" />
                    <Text strong className="quiz-statistics__text--danger">
                        {value}
                    </Text>
                    <Text type="secondary">
                        ({((value / record.total) * 100).toFixed(1)}%)
                    </Text>
                </Space>
            ),
        },
        {
            title: "Total Responses",
            dataIndex: "total",
            key: "total",
            sorter: (a, b) => a.total - b.total,
        },
        {
            title: "Success Rate",
            dataIndex: "successRate",
            key: "successRate",
            sorter: (a, b) => a.accuracy - b.accuracy,
            render: (value, record) => (
                <Tag
                    color={record.performanceColor}
                    className="quiz-statistics__performance-tag"
                >
                    {value}%
                </Tag>
            ),
        },
    ];

    const cardTitle =
        viewType === "strength"
            ? "Top 5 Strength Questions"
            : "Top 5 Weakness Questions";

    return (
        <div className="quiz-statistics" style={{ marginTop: 20}}>
            <div className="stats-grid">
                <div className="stat-card stat-card--blue">
                    <div className="stat-icon stat-icon--blue">
                        <FileTextOutlined />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Total Questions</div>
                        <div className="stat-value">{summaryStats.totalQuestions}</div>
                    </div>
                </div>

                <div className="stat-card stat-card--green">
                    <div className="stat-icon stat-icon--green">
                        <PercentageOutlined />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Avg Accuracy</div>
                        <div className="stat-value">{summaryStats.avgAccuracy}%</div>
                    </div>
                </div>

                <div className="stat-card stat-card--violet">
                    <div className="stat-icon stat-icon--violet">
                        <BgColorsOutlined />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Total Responses</div>
                        <div className="stat-value">{summaryStats.totalResponses}</div>
                    </div>
                </div>
            </div>

            <Card
                title={
                    <span>
                        {viewType === "strength" ? (
                            <RiseOutlined className="quiz-statistics__icon--success" />
                        ) : (
                            <FallOutlined className="quiz-statistics__icon--danger" />
                        )}
                        <span style={{ marginLeft: 8 }}>{cardTitle}</span>
                    </span>
                }
                extra={
                    <Space size="middle">
                        <Segmented
                            value={viewType}
                            onChange={setViewType}
                            options={[
                                {
                                    label: (
                                        <Space size={4}>
                                            <RiseOutlined />
                                            <span>Strength</span>
                                        </Space>
                                    ),
                                    value: "strength",
                                },
                                {
                                    label: (
                                        <Space size={4}>
                                            <FallOutlined />
                                            <span>Weakness</span>
                                        </Space>
                                    ),
                                    value: "weakness",
                                },
                            ]}
                        />
                        <Button
                            type="primary"
                            onClick={() => handleViewListClick(viewType)}
                            icon={<BarChartOutlined />}
                        >
                            View Full List
                        </Button>
                    </Space>
                }
                className="panel-card"
                loading={isLoading}
            >
                {isFetching && !isLoading && (
                    <div className="quiz-statistics__fetching">
                        <Spin size="small" />
                        <Text type="secondary">Refreshing statistics...</Text>
                    </div>
                )}

                {top5Questions.length ? (
                    <>
                        <div className="quiz-statistics__chart-wrap">
                            <ResponsiveContainer width="100%" height={400}>
                                <BarChart
                                    data={top5Questions}
                                    margin={{
                                        top: 20,
                                        right: 30,
                                        left: 20,
                                        bottom: 60,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                    />
                                    <XAxis
                                        dataKey="question"
                                        interval={0}
                                        tick={
                                            <CustomAxisTick
                                                onTickClick={handleItemClick}
                                            />
                                        }
                                        tickLine={false}
                                    />
                                    <YAxis />
                                    <Tooltip
                                        cursor
                                        content={({ active, payload }) => {
                                            if (
                                                active &&
                                                payload &&
                                                payload.length
                                            ) {
                                                const data = payload[0].payload;
                                                const accuracy = (
                                                    (data.correct / data.total) *
                                                    100
                                                ).toFixed(1);

                                                return (
                                                    <div className="quiz-statistics__tooltip">
                                                        <Text
                                                            strong
                                                            className="quiz-statistics__tooltip-title"
                                                        >
                                                            {data.question}
                                                        </Text>
                                                        <div className="quiz-statistics__tooltip-body">
                                                            <div className="quiz-statistics__tooltip-item quiz-statistics__tooltip-item--success">
                                                                Correct:{" "}
                                                                {data.correct} (
                                                                {(
                                                                    (data.correct /
                                                                        data.total) *
                                                                    100
                                                                ).toFixed(1)}
                                                                %)
                                                            </div>
                                                            <div className="quiz-statistics__tooltip-item quiz-statistics__tooltip-item--danger">
                                                                Wrong: {data.wrong} (
                                                                {(
                                                                    (data.wrong /
                                                                        data.total) *
                                                                    100
                                                                ).toFixed(1)}
                                                                %)
                                                            </div>
                                                            <div className="quiz-statistics__tooltip-item quiz-statistics__tooltip-item--neutral">
                                                                Success Rate:{" "}
                                                                {accuracy}%
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            return null;
                                        }}
                                    />
                                    <Legend />
                                    <Bar
                                        dataKey={
                                            viewType === "strength"
                                                ? "correct"
                                                : "wrong"
                                        }
                                        fill={
                                            viewType === "strength"
                                                ? "#52c41a"
                                                : "#ff4d4f"
                                        }
                                        name={
                                            viewType === "strength"
                                                ? "Correct Answers"
                                                : "Wrong Answers"
                                        }
                                        shape={<RoundedBar />}
                                        onClick={handleItemClick}
                                        cursor="pointer"
                                    >
                                        <LabelList
                                            dataKey={
                                                viewType === "strength"
                                                    ? "correct"
                                                    : "wrong"
                                            }
                                            position="top"
                                            fill="#334155"
                                            formatter={(value) =>
                                                value > 0 ? value : ""
                                            }
                                        />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="quiz-statistics__footer-note">
                            <Text type="secondary">
                                {viewType === "strength"
                                    ? "Questions with highest correct answers"
                                    : "Questions with highest wrong answers"}
                            </Text>
                            <Text
                                type="secondary"
                                className="quiz-statistics__footer-subnote"
                            >
                                Click any bar or question label to open details.
                            </Text>
                        </div>
                    </>
                ) : (
                    <div className="quiz-statistics__empty">
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="No question statistics available yet"
                        />
                    </div>
                )}
            </Card>

            <Modal
                title={
                    <Space className="quiz-statistics__card-title">
                        {modalType === "strength" ? (
                            <RiseOutlined className="quiz-statistics__icon--success" />
                        ) : (
                            <FallOutlined className="quiz-statistics__icon--danger" />
                        )}
                        <span>
                            {modalType === "strength"
                                ? "All Questions by Strength"
                                : "All Questions by Weakness"}
                        </span>
                        <Text type="secondary" className="quiz-statistics__modal-count">
                            ({allQuestionsSorted.length} questions)
                        </Text>
                    </Space>
                }
                open={isListModalVisible}
                onCancel={handleCloseListModal}
                footer={null}
                width={1000}
                className="quiz-statistics-modal"
            >
                <Table
                    dataSource={allQuestionsSorted}
                    columns={columns}
                    rowKey="question"
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        pageSizeOptions: ["10", "20", "50"],
                        showTotal: (total) => `Total ${total} questions`,
                    }}
                    scroll={{ y: 400 }}
                    className="quiz-statistics-modal__table"
                    onRow={(record) => ({
                        onClick: () => handleItemClick(record),
                        className: "quiz-statistics-modal__row",
                    })}
                />
            </Modal>

            <Modal
                title={
                    <Space className="quiz-statistics__card-title">
                        <BarChartOutlined className="quiz-statistics__icon--blue" />
                        <span>Question Details</span>
                    </Space>
                }
                open={isDetailsModalVisible}
                onCancel={handleCloseDetailsModal}
                footer={null}
                width={640}
                className="quiz-statistics-modal quiz-statistics-modal--detail"
            >
                {selectedQuestion && (
                    <div className="quiz-statistics__details">
                        <Descriptions bordered column={1} size="middle">
                            <Descriptions.Item
                                label="Question"
                                labelStyle={{ fontWeight: 600 }}
                            >
                                <div className="quiz-statistics__question-text">
                                    {selectedQuestion.question}
                                </div>
                            </Descriptions.Item>

                            <Descriptions.Item label="Performance">
                                <Space
                                    direction="vertical"
                                    className="quiz-statistics__details-metrics"
                                >
                                    <div className="quiz-statistics__details-row">
                                        <span className="quiz-statistics__text--success">
                                            <CheckCircleOutlined /> Correct:
                                        </span>
                                        <Text
                                            strong
                                            className="quiz-statistics__text--success"
                                        >
                                            {selectedQuestion.correct}
                                        </Text>
                                    </div>
                                    <div className="quiz-statistics__details-row">
                                        <span className="quiz-statistics__text--danger">
                                            <CloseCircleOutlined /> Wrong:
                                        </span>
                                        <Text
                                            strong
                                            className="quiz-statistics__text--danger"
                                        >
                                            {selectedQuestion.wrong}
                                        </Text>
                                    </div>
                                    <div className="quiz-statistics__details-row">
                                        <span>Total Responses:</span>
                                        <Text strong>
                                            {selectedQuestion.total}
                                        </Text>
                                    </div>
                                </Space>
                            </Descriptions.Item>

                            <Descriptions.Item label="Success Rate">
                                <Progress
                                    percent={parseFloat(
                                        selectedQuestion.successRate,
                                    )}
                                    strokeColor={
                                        selectedQuestion.performanceColor
                                    }
                                    format={(percent) => `${percent}%`}
                                />
                            </Descriptions.Item>

                            <Descriptions.Item label="Status">
                                <Tag
                                    color={selectedQuestion.performanceColor}
                                    className="quiz-statistics__status-tag"
                                >
                                    {selectedQuestion.accuracy >= 70
                                        ? "Strong Question"
                                        : selectedQuestion.accuracy >= 40
                                          ? "Needs Review"
                                          : "Weak Question"}
                                </Tag>
                            </Descriptions.Item>
                        </Descriptions>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default memo(QuizStatistics);
