import {
    Alert,
    Button,
    Card,
    Col,
    Drawer,
    Form,
    Input,
    Row,
    Space,
    Tag,
    Typography,
    message,
} from "antd";
import React, { useEffect, useState } from "react";
import shallow from "zustand/shallow";
import { useFacultiesStore } from "~/states/facultiesState";
import {
    EditOutlined,
    EyeInvisibleOutlined,
    EyeTwoTone,
    IdcardOutlined,
    InfoCircleOutlined,
    MailOutlined,
    PhoneOutlined,
    SafetyCertificateOutlined,
    UserOutlined,
    CloseOutlined,
    SaveOutlined,
    PlusOutlined,
} from "@ant-design/icons";
import { PROFILE } from "~/utils/constant";
import { UploadProfile } from "~/components";

const { Text, Title } = Typography;

const FormFaculty = React.memo(({ submitForm }) => {
    const [form] = Form.useForm();
    const [imageOld, setImageOld] = useState(null);
    const [
        createStudent,
        setCreateStudent,
        editFaculty,
        setEdit,
        isSubmit,
        isClear,
        setImage,
    ] = useFacultiesStore(
        (state) => [
            state.createStudent,
            state.setCreateStudent,
            state.editFaculty,
            state.setEdit,
            state.isSubmit,
            state.isClear,
            state.setImage,
        ],
        shallow,
    );

    useEffect(() => {
        form.setFieldsValue({
            email: editFaculty?.email,
            fname: editFaculty?.fname,
            lname: editFaculty?.lname,
            mname: editFaculty?.mname,
            phone: editFaculty?.phone !== "undefined" ? editFaculty?.phone : "",
        });
        setImageOld(editFaculty?.image ? PROFILE + editFaculty.image : null);
    }, [editFaculty]);

    useEffect(() => {
        if (isClear) form.resetFields();
    }, [isClear]);

    const handleClose = () => {
        setCreateStudent(false);
        setEdit(null);
    };

    const validateConfirmPassword = ({ getFieldValue }) => ({
        validator(_, value) {
            const password = getFieldValue("password");
            if (password && !value) return Promise.reject(new Error("Please confirm your password!"));
            if (value && password !== value) return Promise.reject(new Error("Passwords do not match!"));
            return Promise.resolve();
        },
    });

    return (
        <Drawer
            width={520}
            open={createStudent}
            onClose={handleClose}
            closeIcon={<CloseOutlined />}
            rootClassName="form-drawer-root"
            title={
                <Space>
                    <IdcardOutlined style={{ fontSize: 18, color: "var(--brand-400)" }} />
                    <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text-dark)" }}>
                        {editFaculty ? "Edit Faculty Profile" : "Create New Faculty"}
                    </span>
                    {editFaculty && (
                        <Tag color="blue">
                            <EditOutlined /> Editing
                        </Tag>
                    )}
                </Space>
            }
            footer={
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
                            disabled={isSubmit}
                            onClick={() => form.submit()}
                            icon={editFaculty ? <SaveOutlined /> : <PlusOutlined />}
                        >
                            {editFaculty ? "Update Profile" : "Create Faculty"}
                        </Button>
                    </Col>
                </Row>
            }
        >
            <Alert
                className="form-drawer__alert"
                message={editFaculty ? "Update Faculty Profile" : "Create Faculty Account"}
                description={
                    editFaculty
                        ? "Update personal and contact information. Leave password blank to keep the current one."
                        : "Create a new faculty account with secure credentials."
                }
                type="info"
                showIcon
                icon={<InfoCircleOutlined />}
            />

            <Form
                form={form}
                name="form-faculty"
                layout="vertical"
                size="large"
                onFinish={(params) => submitForm(params)}
                autoComplete="off"
                onFinishFailed={() => message.error("Please fill in all required fields!")}
                scrollToFirstError={{ behavior: "smooth", block: "center" }}
            >
                {/* Profile Picture */}
                <Card className="form-drawer__upload-card">
                    <Form.Item name="image" noStyle>
                        <UploadProfile
                            imageOld={imageOld}
                            updateImage={(img) => setImage(img)}
                        />
                    </Form.Item>
                    <Text style={{ fontSize: 12, color: "var(--text-muted-2)" }}>
                        Recommended: 500×500px, JPG/PNG
                    </Text>
                </Card>

                {/* Personal Information */}
                <Card className="form-drawer__section">
                    <Text className="form-drawer__section-title">
                        <UserOutlined /> Personal Information
                    </Text>

                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item
                                name="fname"
                                label={<Text className="form-drawer__label">First Name</Text>}
                                rules={[
                                    { required: true, message: "Please input first name!" },
                                    { min: 2, message: "At least 2 characters!" },
                                    { max: 50, message: "Max 50 characters!" },
                                    { pattern: /^[A-Za-z\s]+$/, message: "Letters only!" },
                                ]}
                                help="Legal first name"
                            >
                                <Input
                                    placeholder="John"
                                    prefix={<UserOutlined style={{ color: "var(--text-muted-2)" }} />}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="lname"
                                label={<Text className="form-drawer__label">Last Name</Text>}
                                rules={[
                                    { required: true, message: "Please input last name!" },
                                    { min: 2, message: "At least 2 characters!" },
                                    { max: 50, message: "Max 50 characters!" },
                                    { pattern: /^[A-Za-z\s]+$/, message: "Letters only!" },
                                ]}
                                help="Legal last name"
                            >
                                <Input placeholder="Doe" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item
                        name="mname"
                        label={<Text className="form-drawer__label">Middle Name</Text>}
                        rules={[
                            { max: 50, message: "Max 50 characters!" },
                            { pattern: /^[A-Za-z\s]*$/, message: "Letters only!" },
                        ]}
                        help="Optional"
                    >
                        <Input placeholder="Michael" />
                    </Form.Item>
                </Card>

                {/* Contact Information */}
                <Card className="form-drawer__section">
                    <Text className="form-drawer__section-title">
                        <MailOutlined /> Contact Information
                    </Text>

                    <Form.Item
                        name="email"
                        label={<Text className="form-drawer__label">Email Address</Text>}
                        rules={[
                            { required: true, message: "Please input email address!" },
                            { type: "email", message: "Enter a valid email!" },
                            { max: 100, message: "Max 100 characters!" },
                        ]}
                        help="Used for login and communication"
                    >
                        <Input
                            placeholder="john.doe@university.edu"
                            prefix={<MailOutlined style={{ color: "var(--text-muted-2)" }} />}
                        />
                    </Form.Item>

                    <Form.Item
                        name="phone"
                        label={<Text className="form-drawer__label">Phone Number</Text>}
                        rules={[
                            { pattern: /^[0-9]{11}$/, message: "Enter a valid 11-digit number!" },
                        ]}
                        help="Optional — 11-digit (e.g. 09123456789)"
                    >
                        <Input
                            placeholder="09123456789"
                            prefix={<PhoneOutlined style={{ color: "var(--text-muted-2)" }} />}
                            maxLength={11}
                            onKeyPress={(e) => { if (!/[0-9]/.test(e.key)) e.preventDefault(); }}
                        />
                    </Form.Item>
                </Card>

                {/* Account Security */}
                <Card className={`form-drawer__security-card${editFaculty ? " form-drawer__security-card--edit" : ""}`}>
                    <Text className="form-drawer__section-title">
                        <SafetyCertificateOutlined /> Account Security
                        {editFaculty && <Tag color="orange" style={{ marginLeft: 8, fontSize: 11 }}>Optional</Tag>}
                    </Text>

                    {editFaculty && (
                        <Alert
                            className="form-drawer__password-alert"
                            message="Password Update (Optional)"
                            description="Leave blank to keep the current password."
                            type="warning"
                            showIcon
                        />
                    )}

                    <Form.Item
                        name="password"
                        label={<Text className="form-drawer__label">{editFaculty ? "New Password" : "Password"}</Text>}
                        rules={[
                            ...(!editFaculty ? [{ required: true, message: "Please input password!" }] : []),
                            { min: 8, message: "At least 8 characters!" },
                            { pattern: /^(?=.*[A-Z])/, message: "Must include an uppercase letter!" },
                            { pattern: /^(?=.*[a-z])/, message: "Must include a lowercase letter!" },
                            { pattern: /^(?=.*\d)/, message: "Must include a number!" },
                            { pattern: /^(?=.*[@$!%*?&])/, message: "Must include a special character!" },
                        ]}
                    >
                        <Input.Password
                            placeholder={editFaculty ? "Enter new password (optional)" : "Create a strong password"}
                            iconRender={(v) => (v ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                        />
                    </Form.Item>

                    <Form.Item
                        name="confirmPassword"
                        label={<Text className="form-drawer__label">{editFaculty ? "Confirm New Password" : "Confirm Password"}</Text>}
                        dependencies={["password"]}
                        rules={[validateConfirmPassword]}
                        help={editFaculty ? "Required only if changing password" : "Re-enter your password"}
                    >
                        <Input.Password
                            autoComplete="new-password"
                            placeholder={editFaculty ? "Confirm new password" : "Confirm your password"}
                            iconRender={(v) => (v ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                        />
                    </Form.Item>
                </Card>
            </Form>

            <Card className="form-drawer__tip-card">
                <Space direction="vertical" size={4}>
                    <Text className="form-drawer__label" style={{ fontSize: 11, letterSpacing: "0.5px", textTransform: "uppercase" }}>
                        <InfoCircleOutlined style={{ marginRight: 6 }} />
                        Quick Tips
                    </Text>
                    <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        • Use official names as they appear in university records
                    </Text>
                    <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        • Provide a valid institutional email for secure communication
                    </Text>
                    {editFaculty ? (
                        <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            • Leave password blank to keep the current one
                        </Text>
                    ) : (
                        <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            • Use a strong password with mixed characters
                        </Text>
                    )}
                </Space>
            </Card>
        </Drawer>
    );
});

export default React.memo(FormFaculty);
