import React, { useEffect, useState } from "react";
import {
    Button,
    Form,
    Input,
    Radio,
    Card,
    message,
    Space,
    Row,
    Col,
    Divider,
    Typography,
    Alert,
} from "antd";
const { Title, Text, Paragraph } = Typography;
import {
    UploadOutlined,
    SettingOutlined,
    BarChartOutlined,
    CloudUploadOutlined,
    EyeOutlined,
    UndoOutlined,
} from "@ant-design/icons";
import useClassRoomSettings from "~/hooks/useClassRoomSettings";
import { useParams } from "react-router-dom";
import {
    DEFAULT_WEIGHTS,
    QUARTERS,
} from "~/utils/constant";
import useClassroomStore from "~/states/classroomState";
import { useQueryClient } from "react-query";

const { TextArea } = Input;

const WEIGHT_FIELDS = [
    { name: "ww_weight", label: "Written Works" },
    { name: "pt_weight", label: "Performance Tasks" },
    { name: "qa_weight", label: "Quarterly Assessment" },
];

const ClassroomSettingsTab = () => {
    const queryClient = useQueryClient();
    const [form] = Form.useForm();
    const [selectedQuarter, setSelectedQuarter] = useState("first");
    const [show_grade, setGradeView] = useState("hide");
    const [loading, setLoading] = useState(false);
    const { updateClassroomSettings } = useClassroomStore();
    const { id } = useParams();
    const {
        isLoading,
        data: classroom,
        refetch: refetchSettings,
        isFetching,
    } = useClassRoomSettings(id);

    /* Live sum of the three DepEd weights — drives the validity banner under
       the inputs, and must equal 100 before the form can be saved. */
    const wwWeight = Form.useWatch("ww_weight", form);
    const ptWeight = Form.useWatch("pt_weight", form);
    const qaWeight = Form.useWatch("qa_weight", form);
    const weightTotal =
        Number(wwWeight || 0) + Number(ptWeight || 0) + Number(qaWeight || 0);

    const onFinish = async (values) => {
        const total =
            Number(values.ww_weight || 0) +
            Number(values.pt_weight || 0) +
            Number(values.qa_weight || 0);

        if (total !== 100) {
            message.error(
                "Written Works, Performance Tasks and Quarterly Assessment must total 100%.",
            );
            return;
        }

        setLoading(true);
        const response = await updateClassroomSettings({
            class_id: id,
            ...values,
            quarter: selectedQuarter,
            show_grade,
        });
        queryClient.invalidateQueries("classroom-settings", { refetchInactive: true });
        queryClient.invalidateQueries("classroom-list", { refetchInactive: true });
        queryClient.invalidateQueries("classwork-gradesheet-data", { refetchInactive: true });
        setLoading(false);
        message.success(`Settings successfully saved!`);
    };

    useEffect(() => {
        if (classroom) {
            form.setFieldsValue({
                quarter: classroom?.quarter,
                show_grade: classroom?.show_grade || "hide",
                // Null weights mean "inherit the learning area's split", so
                // prefill from the subject to show what is actually in force.
                ww_weight: classroom?.ww_weight ?? classroom?.subject?.ww_weight ?? DEFAULT_WEIGHTS.ww,
                pt_weight: classroom?.pt_weight ?? classroom?.subject?.pt_weight ?? DEFAULT_WEIGHTS.pt,
                qa_weight: classroom?.qa_weight ?? classroom?.subject?.qa_weight ?? DEFAULT_WEIGHTS.qa,
            });
            setSelectedQuarter(classroom?.quarter || "first");
            setGradeView(classroom?.show_grade || "hide");
        }
    }, [classroom]);

    return (
        <div className="classroom-settings">
            <div className="tab-header">
                <div className="tab-header__content">
                    <Text className="tab-header__eyebrow">
                        Configuration
                    </Text>
                    <Paragraph className="tab-header__description">
                        Set the quarter, choose whether learners can see their
                        marks, and split the DepEd class-record weights.
                    </Paragraph>
                </div>
                <div className="tab-header__actions">
                    <Button
                        type="primary"
                        size="large"
                        htmlType="submit"
                        form="classroom-settings-form"
                        loading={loading}
                        disabled={loading}
                        style={{
                            minWidth: 180,
                        }}
                    >
                        {loading ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </div>

            <Form form={form} layout="vertical" onFinish={onFinish} id="classroom-settings-form">
                <Row gutter={[24, 16]}>
                    <Col xs={24}>
                        {/* Grading System — the only thing faculty set here */}
                        <Card
                            loading={isLoading}
                            title={
                                <span>
                                    <BarChartOutlined /> Grading System
                                </span>
                            }
                            className="panel-card"
                        >
                            <Row gutter={16}>
                                <Col xs={24} sm={12}>
                                    <Form.Item name="quarter" label="Quarter">
                                        <Radio.Group
                                            value={selectedQuarter}
                                            onChange={(e) =>
                                                setSelectedQuarter(
                                                    e.target.value,
                                                )
                                            }
                                            buttonStyle="solid"
                                            size="large"
                                            style={{ width: "100%" }}
                                        >
                                            {QUARTERS.map((q) => (
                                                <Radio.Button
                                                    key={q.key}
                                                    value={q.key}
                                                    style={{
                                                        width: "33.33%",
                                                        textAlign: "center",
                                                    }}
                                                >
                                                    {q.short}
                                                </Radio.Button>
                                            ))}
                                        </Radio.Group>
                                    </Form.Item>
                                </Col>
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        name="show_grade"
                                        label="Grade Visibility"
                                    >
                                        <Radio.Group
                                            value={show_grade}
                                            onChange={(e) =>
                                                setGradeView(e.target.value)
                                            }
                                            buttonStyle="solid"
                                            size="large"
                                            style={{ width: "100%" }}
                                        >
                                            <Radio.Button
                                                value="hide"
                                                style={{
                                                    width: "50%",
                                                    textAlign: "center",
                                                }}
                                            >
                                                Hide
                                            </Radio.Button>
                                            <Radio.Button
                                                value="show"
                                                style={{
                                                    width: "50%",
                                                    textAlign: "center",
                                                }}
                                            >
                                                Show
                                            </Radio.Button>
                                        </Radio.Group>
                                    </Form.Item>
                                </Col>
                            </Row>

                            <Divider orientation="left" plain>
                                Class Record Weights
                            </Divider>

                            <Paragraph type="secondary" style={{ marginTop: -8 }}>
                                DepEd weights for this learning area. The three
                                must total 100%.
                            </Paragraph>

                            <Row gutter={16}>
                                {WEIGHT_FIELDS.map((field) => (
                                    <Col xs={24} sm={8} key={field.name}>
                                        <Form.Item
                                            label={field.label}
                                            name={field.name}
                                            rules={[
                                                {
                                                    required: true,
                                                    message: "Required",
                                                },
                                                {
                                                    validator(_, value) {
                                                        if (
                                                            value >= 0 &&
                                                            value <= 100
                                                        ) {
                                                            return Promise.resolve();
                                                        }
                                                        return Promise.reject(
                                                            "Must be between 0 and 100",
                                                        );
                                                    },
                                                },
                                            ]}
                                        >
                                            <Input
                                                type="number"
                                                min={0}
                                                max={100}
                                                size="large"
                                                suffix="%"
                                            />
                                        </Form.Item>
                                    </Col>
                                ))}
                            </Row>

                            <Alert
                                type={weightTotal === 100 ? "success" : "error"}
                                showIcon
                                message={`Total: ${weightTotal}%`}
                                description={
                                    weightTotal === 100
                                        ? "Weights are valid."
                                        : "Adjust the weights so they add up to exactly 100%."
                                }
                            />
                        </Card>
                    </Col>
                </Row>

                {/* Submit Button - Full Width */}
            </Form>

            <style jsx>{`
                .classroom-settings :global(.header-image-card) {
                    background: linear-gradient(
                        135deg,
                        #667eea 0%,
                        #764ba2 100%
                    );
                }
                .classroom-settings :global(.header-image-card .ant-card-head) {
                    color: white;
                }
                .classroom-settings
                    :global(.header-image-card .ant-card-head .anticon) {
                    color: white;
                }
                .classroom-settings :global(.info-card),
                .classroom-settings :global(.grading-card),
                .classroom-settings :global(.attendance-card) {
                    border-radius: 12px;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                }
                @media (max-width: 768px) {
                    .classroom-settings :global(.ant-card) {
                        margin-bottom: 16px;
                    }
                }
            `}</style>
        </div>
    );
};

export default React.memo(ClassroomSettingsTab);
