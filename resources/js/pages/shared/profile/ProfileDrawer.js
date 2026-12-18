import React, { useEffect, useMemo, useState } from "react";
import {
    Avatar,
    Button,
    Col,
    Drawer,
    Form,
    Input,
    Row,
    Space,
    Spin,
    Tag,
    Typography,
    Upload,
    message,
} from "antd";
import {
    CameraOutlined,
    EnvironmentOutlined,
    IdcardOutlined,
    MailOutlined,
    PhoneOutlined,
    SafetyCertificateOutlined,
    SaveOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useQueryClient } from "react-query";
import axiosConfig from "~/utils/axiosConfig";
import useProfile from "~/hooks/useProfile";
import { PROFILE } from "~/utils/constant";

const { Text, Title } = Typography;

const pick = (...v) => v.find((x) => x !== undefined && x !== null && x !== "");

const ProfileDrawer = ({ open, onClose }) => {
    const queryClient = useQueryClient();
    const { data, isFetching } = useProfile();
    const [form] = Form.useForm();

    const profile = data?.profile || {};
    const user = data?.user || {};
    const role = pick(user.role, data?.role, "user");

    const [saving, setSaving] = useState(false);
    const [imageFile, setImageFile] = useState(null);     // pending File
    const [imagePreview, setImagePreview] = useState(null); // object URL

    const savedImageUrl = user.image ? `${PROFILE}${user.image}` : null;
    const avatarSrc = imagePreview || savedImageUrl;

    const fullName = useMemo(() => {
        const f = pick(profile.fname, profile.first_name, "");
        const m = pick(profile.mname, profile.middle_name, "");
        const l = pick(profile.lname, profile.last_name, "");
        return [f, m, l].filter(Boolean).join(" ") || "Your Profile";
    }, [profile]);

    const initials = useMemo(() => {
        const f = pick(profile.fname, profile.first_name) || "";
        const l = pick(profile.lname, profile.last_name) || "";
        return `${f.charAt(0) || ""}${l.charAt(0) || ""}`.toUpperCase() || "U";
    }, [profile]);

    // Hydrate the form whenever the drawer opens or data changes.
    useEffect(() => {
        if (!open) return;
        form.setFieldsValue({
            fname: pick(profile.fname, profile.first_name, ""),
            lname: pick(profile.lname, profile.last_name, ""),
            mname: pick(profile.mname, profile.middle_name, ""),
            phone: pick(profile.phone, profile.contact_no, ""),
            address: pick(profile.address, ""),
            email: pick(profile.email, user.email, ""),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, data]);

    // Clean up the preview object URL.
    useEffect(() => {
        return () => {
            if (imagePreview) URL.revokeObjectURL(imagePreview);
        };
    }, [imagePreview]);

    const handlePickImage = (file) => {
        const isImage = file.type?.startsWith("image/");
        if (!isImage) {
            message.error("Please choose an image file.");
            return Upload.LIST_IGNORE;
        }
        if (file.size / 1024 / 1024 > 5) {
            message.error("Image must be smaller than 5MB.");
            return Upload.LIST_IGNORE;
        }
        if (imagePreview) URL.revokeObjectURL(imagePreview);
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        return false; // prevent auto-upload
    };

    const handleClose = () => {
        if (imagePreview) URL.revokeObjectURL(imagePreview);
        setImageFile(null);
        setImagePreview(null);
        onClose?.();
    };

    const handleSubmit = async (values) => {
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append("fname", values.fname || "");
            fd.append("lname", values.lname || "");
            fd.append("mname", values.mname || "");
            fd.append("phone", values.phone || "");
            fd.append("address", values.address || "");
            if (imageFile) fd.append("image", imageFile);

            const res = await axiosConfig.post("/update-my-profile", fd, {
                headers: { "Content-Type": "multipart/form-data" },
                transformRequest: (d) => d,
            });

            if (res?.data?.result) {
                message.success("Profile updated");
                queryClient.invalidateQueries(["profile"]);
                if (imagePreview) URL.revokeObjectURL(imagePreview);
                setImageFile(null);
                setImagePreview(null);
                onClose?.();
            } else {
                message.error(res?.data?.message || "Could not update profile");
            }
        } catch (e) {
            message.error(e?.response?.data?.message || "Could not update profile");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Drawer
            title={
                <Space>
                    <UserOutlined style={{ color: "var(--brand-400)" }} />
                    <span style={{ fontWeight: 700 }}>My Profile</span>
                </Space>
            }
            width={460}
            rootClassName="form-drawer-root"
            open={open}
            onClose={handleClose}
            bodyStyle={{ paddingBottom: 88 }}
            footer={
                <Row justify="end" gutter={12}>
                    <Col>
                        <Button onClick={handleClose}>Cancel</Button>
                    </Col>
                    <Col>
                        <Button
                            type="primary"
                            icon={<SaveOutlined />}
                            loading={saving}
                            onClick={form.submit}
                        >
                            Save Changes
                        </Button>
                    </Col>
                </Row>
            }
        >
            <Spin spinning={isFetching && !data}>
                {/* Identity header with editable avatar */}
                <div className="profile-drawer__hero">
                    <Upload
                        showUploadList={false}
                        accept="image/*"
                        beforeUpload={handlePickImage}
                    >
                        <div className="profile-drawer__avatar-wrap">
                            <Avatar
                                size={92}
                                src={avatarSrc}
                                icon={<UserOutlined />}
                            >
                                {!avatarSrc && initials}
                            </Avatar>
                            <span className="profile-drawer__avatar-edit">
                                <CameraOutlined />
                            </span>
                        </div>
                    </Upload>
                    <Title level={4} style={{ margin: "10px 0 2px" }}>
                        {fullName}
                    </Title>
                    <Space size={6} wrap style={{ justifyContent: "center" }}>
                        <Tag color="blue" bordered={false}>
                            <SafetyCertificateOutlined />{" "}
                            {String(role).charAt(0).toUpperCase() + String(role).slice(1)}
                        </Tag>
                        {pick(profile.email, user.email) && (
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                <MailOutlined /> {pick(profile.email, user.email)}
                            </Text>
                        )}
                    </Space>
                    <div className="profile-drawer__hint">
                        Tap the photo to change your picture
                    </div>
                </div>

                <Form
                    form={form}
                    layout="vertical"
                    name="profile-drawer-form"
                    onFinish={handleSubmit}
                    onFinishFailed={() =>
                        message.error("Please complete the required fields.")
                    }
                    style={{ marginTop: 12 }}
                >
                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item
                                name="fname"
                                label={<Text className="form-drawer__label">First Name</Text>}
                                rules={[{ required: true, message: "First name is required" }]}
                            >
                                <Input prefix={<UserOutlined />} placeholder="First name" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="lname"
                                label={<Text className="form-drawer__label">Last Name</Text>}
                                rules={[{ required: true, message: "Last name is required" }]}
                            >
                                <Input prefix={<UserOutlined />} placeholder="Last name" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item
                        name="mname"
                        label={<Text className="form-drawer__label">Middle Name</Text>}
                    >
                        <Input prefix={<UserOutlined />} placeholder="Middle name (optional)" />
                    </Form.Item>

                    <Form.Item
                        name="email"
                        label={<Text className="form-drawer__label"><MailOutlined /> Email</Text>}
                        extra="Email is managed by your administrator."
                    >
                        <Input disabled />
                    </Form.Item>

                    <Form.Item
                        name="phone"
                        label={<Text className="form-drawer__label"><PhoneOutlined /> Phone</Text>}
                    >
                        <Input
                            prefix={<PhoneOutlined />}
                            placeholder="Phone number"
                            maxLength={11}
                            onKeyPress={(e) => {
                                if (!/[0-9]/.test(e.key)) e.preventDefault();
                            }}
                        />
                    </Form.Item>

                    <Form.Item
                        name="address"
                        label={<Text className="form-drawer__label"><EnvironmentOutlined /> Address</Text>}
                    >
                        <Input.TextArea
                            rows={2}
                            placeholder="Home / office address"
                            autoSize={{ minRows: 2, maxRows: 4 }}
                        />
                    </Form.Item>

                    {pick(profile.student_id, profile.employee_id, profile.faculty_id) && (
                        <Form.Item label={<Text className="form-drawer__label"><IdcardOutlined /> ID Number</Text>}>
                            <Input
                                value={pick(profile.student_id, profile.employee_id, profile.faculty_id)}
                                disabled
                            />
                        </Form.Item>
                    )}
                </Form>
            </Spin>
        </Drawer>
    );
};

export default ProfileDrawer;
