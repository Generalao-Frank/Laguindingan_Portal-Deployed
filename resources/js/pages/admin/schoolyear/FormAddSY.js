import {
    Alert,
    Button,
    Card,
    Col,
    Divider,
    Drawer,
    Form,
    Input,
    Row,
    Space,
    Tag,
    Typography,
} from "antd";
import React, { useEffect, useState } from "react";
import {
    CalendarOutlined,
    CloseOutlined,
    InfoCircleOutlined,
    PlusOutlined,
    SaveOutlined,
} from "@ant-design/icons";
import { useSchoolYearStore } from "~/states/schoolYearState";

const { Text } = Typography;

const FormAddSY = React.memo(({ submitForm }) => {
    const [form] = Form.useForm();
    const [secondVal, setSecondVal] = useState(new Date().getFullYear() + 1);
    const {
        setCreateSY,
        createSY,
        editSY,
        setEdit,
        setClear,
        isClear,
        isSubmit,
        prefillYear,
        setPrefill,
    } = useSchoolYearStore();

    useEffect(() => {
        if (editSY) {
            form.setFieldsValue({ year_1: editSY?.year, year_2: editSY?.year2 });
            setSecondVal(editSY?.year2);
        }
    }, [editSY]);

    // Roll-over: open the create drawer pre-filled with the next start year.
    useEffect(() => {
        if (createSY && !editSY && prefillYear) {
            const start = Number(prefillYear);
            form.setFieldsValue({ year_1: String(start), year_2: String(start + 1) });
            setSecondVal(start + 1);
            setPrefill(null);
        }
    }, [createSY, editSY, prefillYear]);

    useEffect(() => {
        if (isClear) {
            form.resetFields();
            setSecondVal(new Date().getFullYear() + 1);
        }
    }, [isClear]);

    const changeFirstValue = (e) => {
        const val = e.target.value;
        if (val && !isNaN(val)) {
            const next = Number(val) + 1;
            form.setFieldsValue({ year_2: next });
            setSecondVal(next);
        } else {
            form.setFieldsValue({ year_2: "" });
            setSecondVal("");
        }
    };

    const handleClose = () => {
        setCreateSY(false);
        setClear(true);
        setEdit(null);
    };

    const year1 = Form.useWatch("year_1", form);
    const year2 = Form.useWatch("year_2", form);
    const preview = year1 && year2 ? `${year1} – ${year2}` : "Enter years to see preview";

    return (
        <Drawer
            width={560}
            open={createSY}
            onClose={handleClose}
            closeIcon={<CloseOutlined />}
            title={
                <Space>
                    <CalendarOutlined style={{ fontSize: 18, color: "var(--brand-400)" }} />
                    <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text-dark)" }}>
                        {editSY ? "Edit School Year" : "Create New School Year"}
                    </span>
                    {editSY && <Tag color="blue">Editing</Tag>}
                </Space>
            }
        >
            <Alert
                className="form-drawer__alert"
                message="School Year Information"
                description={
                    editSY
                        ? "Update the academic year details. The end year adjusts automatically."
                        : "Create a new academic year. The end year is set to start year + 1."
                }
                type="info"
                showIcon
                icon={<InfoCircleOutlined />}
            />

            {/* Preview */}
            <Card className="form-drawer__preview-card">
                <Text className="form-drawer__preview-card-label">School Year Preview</Text>
                <Text className="form-drawer__preview-card-value">{preview}</Text>
            </Card>

            <Form
                form={form}
                name="form-SY"
                layout="vertical"
                onFinish={(params) => submitForm(params)}
                onKeyPress={(e) => { if (e.key === "Enter") form.submit(); }}
            >
                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item
                            name="year_1"
                            label={<Text className="form-drawer__label">Start Year</Text>}
                            rules={[
                                { required: true, message: "Please input the start year!" },
                                { pattern: /^\d{4}$/, message: "Enter a valid 4-digit year!" },
                                {
                                    validator: (_, value) => {
                                        if (value && value < 2000) return Promise.reject("Year must be 2000 or later!");
                                        if (value && value > 2100) return Promise.reject("Year must be 2100 or earlier!");
                                        return Promise.resolve();
                                    },
                                },
                            ]}
                            help="Starting year of the academic period"
                        >
                            <Input
                                placeholder="e.g. 2024"
                                maxLength={4}
                                size="large"
                                onChange={changeFirstValue}
                                onKeyPress={(e) => { if (!/[0-9]/.test(e.key)) e.preventDefault(); }}
                                suffix={<Text type="secondary">Year</Text>}
                            />
                        </Form.Item>
                    </Col>

                    <Col span={12}>
                        <Form.Item
                            name="year_2"
                            label={<Text className="form-drawer__label">End Year</Text>}
                            rules={[
                                { required: true, message: "Please input the end year!" },
                                { pattern: /^\d{4}$/, message: "Enter a valid 4-digit year!" },
                            ]}
                            help="Auto-calculated from start year + 1"
                        >
                            <Input
                                placeholder="e.g. 2025"
                                maxLength={4}
                                size="large"
                                readOnly
                                className="form-drawer__input-readonly"
                                suffix={<Text type="secondary">Year</Text>}
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Divider />

                <Row justify="end" gutter={12}>
                    <Col>
                        <Button size="large" onClick={handleClose} disabled={isSubmit}>
                            Cancel
                        </Button>
                    </Col>
                    <Col>
                        <Button
                            type="primary"
                            size="large"
                            loading={isSubmit}
                            onClick={form.submit}
                            icon={editSY ? <SaveOutlined /> : <PlusOutlined />}
                        >
                            {editSY ? "Save Changes" : "Create School Year"}
                        </Button>
                    </Col>
                </Row>
            </Form>

            <Card className="form-drawer__tip-card">
                <Space>
                    <InfoCircleOutlined />
                    <Text>
                        <strong>Tip:</strong> Academic years run from the start to end year (e.g. 2024–2025).
                    </Text>
                </Space>
            </Card>
        </Drawer>
    );
});

export default React.memo(FormAddSY);
