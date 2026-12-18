import {
    Alert,
    Badge,
    Button,
    Card,
    Col,
    Drawer,
    Form,
    Input,
    Progress,
    Row,
    Select,
    Space,
    Steps,
    Tabs,
    Tag,
    Tooltip,
    Typography,
    Upload,
    message,
    notification,
} from "antd";

import React, { useEffect, useState } from "react";
import useStudentStore from "~/states/studentState";
import { UploadProfile, ImportPreviewModal } from "~/components";
import useGradeLevels from "~/hooks/useGradeLevels";
import useSections from "~/hooks/useSections";
import { PROFILE } from "~/utils/constant";
import { isArray } from "lodash";
import {
    ApartmentOutlined,
    BankOutlined,
    CameraOutlined,
    CheckCircleFilled,
    CheckCircleOutlined,
    CloseCircleFilled,
    CloudUploadOutlined,
    ClusterOutlined,
    DatabaseOutlined,
    EditOutlined,
    ExclamationCircleFilled,
    EyeInvisibleOutlined,
    EyeTwoTone,
    FileDoneOutlined,
    FileExcelOutlined,
    FileSearchOutlined,
    IdcardOutlined,
    InfoCircleOutlined,
    KeyOutlined,
    LoadingOutlined,
    LockOutlined,
    MailOutlined,
    PhoneOutlined,
    PlusCircleFilled,
    ProfileOutlined,
    QrcodeOutlined,
    SafetyCertificateOutlined,
    SafetyOutlined,
    SecurityScanOutlined,
    SyncOutlined,
    UserOutlined,
    CloseCircleFilled as CloseCircleFilledIcon,
} from "@ant-design/icons";
import axiosConfig from "~/utils/axiosConfig";
import { useQueryClient } from "react-query";
import { useLoadingStore } from "~/states/loadingState";

const { Text } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const FormStudent = React.memo(({ submitForm }) => {
    const queryClient = useQueryClient();
    const [form] = Form.useForm();
    const [imageOld, setImageOld] = useState(null);
    const [profileOld, setProfileOld] = useState(null);
    const [gradeLevelId, setGradeLevelId] = useState(null);
    const [activeTab, setActiveTab] = useState("1");
    const [previewData, setPreviewData] = useState(null);
    const [previewVisible, setPreviewVisible] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [passwordCriteria, setPasswordCriteria] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        special: false,
    });

    const {
        createStudent,
        setCreateStudent,
        editStudent,
        setEdit,
        isSubmit,
        isClear,
        setImage,
        setProfile,
        importStudents,
        setField,
    } = useStudentStore();

    const { data: gradeLevels } = useGradeLevels();
    // Sections are scoped to the chosen grade level.
    const { data: sections } = useSections(gradeLevelId);
    const { showLoading, hideLoading } = useLoadingStore();

    const calculatePasswordStrength = (password) => {
        if (!password) return 0;
        const criteria = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
        };
        setPasswordCriteria(criteria);
        return (Object.values(criteria).filter(Boolean).length / 5) * 100;
    };

    const passwordRules = [
        { required: true, message: "Please input your password!" },
        { min: 8, message: "Password must be at least 8 characters!" },
        {
            validator: (_, value) => {
                if (!value) return Promise.resolve();
                if (!/[A-Z]/.test(value)) return Promise.reject(new Error("Password must contain at least one uppercase letter!"));
                if (!/[a-z]/.test(value)) return Promise.reject(new Error("Password must contain at least one lowercase letter!"));
                if (!/[0-9]/.test(value)) return Promise.reject(new Error("Password must contain at least one number!"));
                if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) return Promise.reject(new Error("Password must contain at least one special character!"));
                return Promise.resolve();
            },
        },
    ];

    const confirmPasswordRules = [
        { required: true, message: "Please confirm your password!" },
        ({ getFieldValue }) => ({
            validator(_, value) {
                if (!value || getFieldValue("password") === value) return Promise.resolve();
                return Promise.reject(new Error("The two passwords that you entered do not match!"));
            },
        }),
    ];

    const uploadProps = {
        name: "file",
        accept: ".xlsx, .xls, .csv",
        customRequest: async ({ file, onSuccess, onError, onProgress }) => {
            setIsUploading(true);
            setUploadProgress(0);
            const key = "upload-progress";
            const formData = new FormData();
            formData.append("file", file);

            message.loading({ content: <span><CloudUploadOutlined spin /> Preparing to upload {file.name}...</span>, key, duration: 0 });

            try {
                const response = await axiosConfig.post("students/import", formData, {
                    onUploadProgress: (progressEvent) => {
                        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setUploadProgress(percent);
                        onProgress({ percent }, file);
                        message.loading({
                            content: (
                                <span>
                                    <SyncOutlined spin /> Uploading {file.name}: {percent}%
                                    <Progress percent={percent} size="small" style={{ marginLeft: 8 }} strokeColor={{ "0%": "#108ee9", "100%": "#87d068" }} />
                                </span>
                            ),
                            key,
                            duration: 0,
                        });
                    },
                });

                message.success({ content: <span><CheckCircleFilled style={{ color: "#52c41a" }} /> {file.name} uploaded successfully!</span>, key, duration: 3 });
                onSuccess(response.data, file);
                setCreateStudent(false);
                setPreviewData(response.data);
                setPreviewVisible(true);
                form.resetFields();
                setIsUploading(false);
            } catch (error) {
                setIsUploading(false);
                message.error({ content: <span><CloseCircleFilled style={{ color: "#ff4d4f" }} /> {file.name} upload failed</span>, key, duration: 3 });
                onError(error);

                let errorMessage = "Upload failed";
                if (error.response?.data?.errors) {
                    errorMessage = (
                        <div>
                            <div style={{ marginBottom: 8 }}><ExclamationCircleFilled style={{ color: "#faad14" }} /> Validation errors found:</div>
                            <ul style={{ margin: 0, paddingLeft: 16 }}>
                                {Object.entries(error.response.data.errors).map(([field, errors]) => (
                                    <li key={field}><strong>{field}:</strong> {errors.join(", ")}</li>
                                ))}
                            </ul>
                        </div>
                    );
                } else {
                    errorMessage = error.response?.data?.message || error.request ? "No response from server. Please check your connection." : "Upload failed";
                }

                notification.error({
                    message: "Upload Error",
                    description: errorMessage,
                    duration: 6,
                    icon: <ExclamationCircleFilled style={{ color: "#ff4d4f" }} />,
                });
            }
        },
        beforeUpload(file) {
            const isExcel = ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "text/csv"].includes(file.type);
            const isLt5M = file.size / 1024 / 1024 < 5;
            if (!isExcel) { message.error("You can only upload Excel/CSV files!"); return Upload.LIST_IGNORE; }
            if (!isLt5M) { message.error("File must be smaller than 5MB!"); return Upload.LIST_IGNORE; }
            return true;
        },
        showUploadList: { showDownloadIcon: true, showRemoveIcon: true },
    };

    useEffect(() => {
        if (editStudent && Object.keys(editStudent).length > 0) {
            const phone = editStudent?.phone && editStudent.phone !== "undefined" ? editStudent.phone : "";
            const mname = editStudent?.mname && editStudent.mname !== "undefined" ? editStudent.mname : "";
            form.setFieldsValue({
                email: editStudent?.email || "",
                fname: editStudent?.fname || "",
                lname: editStudent?.lname || "",
                lrn: editStudent?.lrn || "",
                mname,
                phone,
                grade_level_id: editStudent?.grade_level_id || null,
                section_id: editStudent?.section_id || null,
                gender: editStudent?.gender || null,
                guardian_name: editStudent?.guardian_name || "",
                password: "",
                confirmPassword: "",
            });
            setGradeLevelId(editStudent?.grade_level_id || null);
            if (editStudent?.image) {
                setProfileOld(PROFILE + editStudent.image);
            } else {
                setImageOld(null);
                setProfileOld(null);
            }
        } else {
            form.resetFields();
            setImageOld(null);
            setProfileOld(null);
        }
    }, [editStudent, form]);

    useEffect(() => {
        if (isClear) form.resetFields();
    }, [isClear]);

    const onChangeGradeLevel = (value) => {
        setGradeLevelId(value || null);
        // The old section belongs to the previous grade level.
        form.setFieldsValue({ section_id: null });
    };

    const handleClose = () => {
        setCreateStudent(false);
        setEdit(null);
    };

    const handleConfirmImport = async (rowsToImport) => {
        showLoading("Importing student data...");
        try {
            const response = await importStudents({ students: rowsToImport });
            if (response.status === 200) {
                message.success(`Import successful! ${rowsToImport.length} students added.`);
                queryClient.invalidateQueries("students");
                setTimeout(() => {
                    setField("createStudent", false);
                    setField("isClear", false);
                    setField("isSubmit", false);
                    setPreviewData(null);
                    setPreviewVisible(false);
                    hideLoading();
                }, 500);
            }
        } catch (error) {
            message.error("Import failed");
        } finally {
            hideLoading();
        }
    };

    const importSteps = [
        { title: "Upload File", description: "Select your Excel/CSV file", icon: <CloudUploadOutlined /> },
        { title: "Review Data", description: "Check imported information", icon: <FileSearchOutlined /> },
        { title: "Confirm Import", description: "Finalize the process", icon: <CheckCircleOutlined /> },
    ];

    const isEditMode = editStudent && Object.keys(editStudent).length > 0;

    return (
        <>
            <ImportPreviewModal
                previewData={previewData}
                previewVisible={previewVisible}
                onCancel={() => setPreviewVisible(false)}
                onConfirm={handleConfirmImport}
            />
            <Drawer
                title={
                    <Space>
                        {isEditMode
                            ? <EditOutlined style={{ fontSize: 18, color: "var(--brand-400)" }} />
                            : <UserOutlined style={{ fontSize: 18, color: "var(--brand-400)" }} />
                        }
                        <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text-dark)" }}>
                            {isEditMode ? "Edit Student Information" : "Add New Students"}
                        </span>
                        {isEditMode && <Tag><EditOutlined /> Editing Mode</Tag>}
                    </Space>
                }
                width={800}
                rootClassName="form-drawer-root"
                open={createStudent}
                bodyStyle={{ paddingBottom: 80 }}
                onClose={handleClose}
                footer={
                    activeTab === "1" && (
                        <Row justify="end" gutter={12}>
                            <Col>
                                <Button size="large" onClick={handleClose} disabled={isSubmit} icon={<CloseCircleFilledIcon />}>
                                    Cancel
                                </Button>
                            </Col>
                            <Col>
                                <Button
                                    type="primary"
                                    size="large"
                                    loading={isSubmit}
                                    onClick={form.submit}
                                    icon={isEditMode ? <EditOutlined /> : <PlusCircleFilled />}
                                >
                                    {isEditMode ? "Update Student" : "Create Student"}
                                </Button>
                            </Col>
                        </Row>
                    )
                }
            >
                {!isEditMode ? (
                    <Tabs className="form-drawer__tabs" defaultActiveKey="1" activeKey={activeTab} onChange={setActiveTab} type="card">
                        <TabPane
                            tab={<span><UserOutlined /> Add Manually</span>}
                            key="1"
                        >
                            <StudentForm
                                form={form}
                                imageOld={imageOld}
                                profileOld={profileOld}
                                setImage={setImage}
                                setProfile={setProfile}
                                gradeLevels={gradeLevels}
                                sections={sections}
                                onChangeGradeLevel={onChangeGradeLevel}
                                submitForm={submitForm}
                                passwordStrength={passwordStrength}
                                setPasswordStrength={setPasswordStrength}
                                calculatePasswordStrength={calculatePasswordStrength}
                                passwordCriteria={passwordCriteria}
                                passwordRules={passwordRules}
                                confirmPasswordRules={confirmPasswordRules}
                                isEditMode={isEditMode}
                            />
                        </TabPane>
                        <TabPane
                            tab={
                                <span>
                                    <FileExcelOutlined /> Bulk Import
                                    {isUploading && <LoadingOutlined spin style={{ marginLeft: 8 }} />}
                                </span>
                            }
                            key="2"
                        >
                            <Card className="form-drawer__section">
                                <Text className="form-drawer__section-title">
                                    <DatabaseOutlined /> Bulk Student Import
                                    <Tooltip title="Import process guide">
                                        <InfoCircleOutlined style={{ marginLeft: "auto", color: "var(--text-muted)" }} />
                                    </Tooltip>
                                </Text>

                                <Steps
                                    current={isUploading ? 1 : previewVisible ? 2 : 0}
                                    items={importSteps}
                                    style={{ marginBottom: 24 }}
                                    size="small"
                                />

                                {isUploading && (
                                    <Alert
                                        className="form-drawer__password-alert"
                                        message="Upload in Progress"
                                        description={
                                            <div>
                                                <Progress
                                                    percent={uploadProgress}
                                                    strokeColor={{ "0%": "#108ee9", "100%": "#87d068" }}
                                                    format={(p) => `${p}% Complete`}
                                                />
                                                <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                                    Please wait while we process your file...
                                                </Text>
                                            </div>
                                        }
                                        type="info"
                                        showIcon
                                        icon={<SyncOutlined spin />}
                                        style={{ marginBottom: 16 }}
                                    />
                                )}

                                <Upload.Dragger
                                    {...uploadProps}
                                    multiple={false}
                                    className="form-drawer__upload-dragger"
                                    style={{ marginBottom: 16 }}
                                    disabled={isUploading}
                                >
                                    <p className="ant-upload-drag-icon">
                                        {isUploading
                                            ? <LoadingOutlined style={{ fontSize: 48, color: "var(--brand-400)" }} />
                                            : <CloudUploadOutlined style={{ fontSize: 48, color: "var(--brand-400)" }} />
                                        }
                                    </p>
                                    <p className="ant-upload-text">
                                        {isUploading ? "Uploading..." : "Drag & Drop Excel File Here"}
                                    </p>
                                    <p className="ant-upload-hint">
                                        {isUploading
                                            ? `Processing your file... ${uploadProgress}%`
                                            : <span>or <strong>click to browse</strong> your files</span>
                                        }
                                    </p>
                                    {!isUploading && (
                                        <div style={{ marginTop: 16 }}>
                                            <Tag icon={<FileExcelOutlined />}>.xlsx</Tag>
                                            <Tag icon={<FileExcelOutlined />}>.xls</Tag>
                                            <Tag icon={<FileDoneOutlined />}>.csv</Tag>
                                        </div>
                                    )}
                                </Upload.Dragger>

                                <Alert
                                    className="form-drawer__alert"
                                    message="Import Requirements"
                                    description={
                                        <ul style={{ margin: 0, paddingLeft: 16 }}>
                                            <li>File must be in .xlsx, .xls, or .csv format</li>
                                            <li>Maximum file size: 5MB</li>
                                            <li>Follow the template structure exactly</li>
                                            <li>Required fields: Student ID, First Name, Last Name, Email</li>
                                        </ul>
                                    }
                                    type="info"
                                    showIcon
                                    icon={<SafetyCertificateOutlined />}
                                />
                            </Card>
                        </TabPane>
                    </Tabs>
                ) : (
                    <StudentForm
                        form={form}
                        imageOld={imageOld}
                        profileOld={profileOld}
                        setImage={setImage}
                        setProfile={setProfile}
                        gradeLevels={gradeLevels}
                        sections={sections}
                        onChangeGradeLevel={onChangeGradeLevel}
                        submitForm={submitForm}
                        passwordStrength={passwordStrength}
                        setPasswordStrength={setPasswordStrength}
                        calculatePasswordStrength={calculatePasswordStrength}
                        passwordCriteria={passwordCriteria}
                        passwordRules={passwordRules}
                        confirmPasswordRules={confirmPasswordRules}
                        isEditMode={isEditMode}
                    />
                )}
            </Drawer>
        </>
    );
});

const StudentForm = ({
    form,
    imageOld,
    profileOld,
    setImage,
    setProfile,
    gradeLevels,
    sections,
    onChangeGradeLevel,
    submitForm,
    passwordStrength,
    setPasswordStrength,
    calculatePasswordStrength,
    passwordCriteria,
    passwordRules,
    confirmPasswordRules,
    isEditMode = false,
}) => {
    const getPasswordStrengthColor = (s) => {
        if (s < 40) return "#ff4d4f";
        if (s < 70) return "#faad14";
        return "#52c41a";
    };

    const getPasswordStrengthText = (s) => {
        if (s < 40) return "Weak";
        if (s < 70) return "Medium";
        return "Strong";
    };

    const handleFormSubmit = (params) => {
        const formData = { ...params };

        if (isEditMode) {
            const hasPassword = params.password && params.password.trim() !== "";
            if (!hasPassword) {
                delete formData.password;
                delete formData.confirmPassword;
            } else if (params.password !== params.confirmPassword) {
                message.error("Passwords do not match!");
                return;
            }
        } else {
            if (!params.password || !params.confirmPassword) { message.error("Password is required!"); return; }
            if (params.password !== params.confirmPassword) { message.error("Passwords do not match!"); return; }
        }

        if (formData.confirmPassword) delete formData.confirmPassword;
        submitForm(formData);
    };

    return (
        <Form
            form={form}
            name="form-student"
            layout="vertical"
            onFinish={handleFormSubmit}
            autoComplete="off"
            onFinishFailed={() => message.error("Please fill in all required fields correctly!")}
            scrollToFirstError={{ behavior: "smooth", block: "center" }}
        >
            {/* Profile Images */}
            <Card className="form-drawer__upload-card">
                <Text className="form-drawer__section-title">
                    <CameraOutlined /> Profile Images
                </Text>
                <Row gutter={[16, 16]}>
                    <Col span={12}>
                        <div style={{ textAlign: "center" }}>
                            <Text className="form-drawer__label" style={{ display: "block", marginBottom: 8 }}>
                                <IdcardOutlined /> Attendance Profile
                            </Text>
                            <Form.Item name="image" noStyle>
                                <UploadProfile imageOld={imageOld} updateImage={(img) => setImage(img)} />
                            </Form.Item>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>For facial recognition</Text>
                        </div>
                    </Col>
                    <Col span={12}>
                        <div style={{ textAlign: "center" }}>
                            <Text className="form-drawer__label" style={{ display: "block", marginBottom: 8 }}>
                                <UserOutlined /> Student Profile
                            </Text>
                            <Form.Item name="profile_image" noStyle>
                                <UploadProfile imageOld={profileOld} updateImage={(img) => setProfile(img)} />
                            </Form.Item>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>For identification</Text>
                        </div>
                    </Col>
                </Row>
            </Card>

            {/* Academic Information */}
            <Card className="form-drawer__section">
                <Text className="form-drawer__section-title">
                    <BankOutlined /> Academic Information
                </Text>

                <Row gutter={[16, 0]}>
                    <Col span={12}>
                        <Form.Item
                            label={<Text className="form-drawer__label"><BankOutlined /> Grade Level</Text>}
                            name="grade_level_id"
                            rules={[{ required: true, message: "Please select a grade level!" }]}
                        >
                            <Select
                                placeholder="Select grade level"
                                onChange={onChangeGradeLevel}
                                suffixIcon={<ApartmentOutlined />}
                            >
                                {Array.isArray(gradeLevels) && gradeLevels.map((obj) => (
                                    <Option key={obj?.id} value={obj?.id}>{obj?.name}</Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item
                            label={<Text className="form-drawer__label"><ClusterOutlined /> Section</Text>}
                            name="section_id"
                            rules={[{ required: true, message: "Please select a section!" }]}
                        >
                            <Select
                                showSearch
                                placeholder="Select section"
                                optionFilterProp="children"
                                filterOption={(input, option) =>
                                    option.children?.toString().toLowerCase().includes(input.toLowerCase())
                                }
                                suffixIcon={<ClusterOutlined />}
                            >
                                {Array.isArray(sections) && sections.map((obj) => (
                                    <Option key={obj?.id} value={obj?.id}>{obj?.name}</Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                </Row>

                <Form.Item
                    name="lrn"
                    label={<Text className="form-drawer__label"><IdcardOutlined /> LRN</Text>}
                    rules={[
                        { required: true, message: "Please input the LRN!" },
                        { pattern: /^\d{12}$/, message: "The LRN is exactly 12 digits." },
                    ]}
                    help="Learner Reference Number — 12 digits, follows the learner across schools"
                >
                    <Input
                        maxLength={12}
                        placeholder="e.g. 136000000001"
                        prefix={<QrcodeOutlined style={{ color: "var(--text-muted-2)" }} />}
                    />
                </Form.Item>
            </Card>

            {/* Personal Information */}
            <Card className="form-drawer__section">
                <Text className="form-drawer__section-title">
                    <ProfileOutlined /> Personal Information
                </Text>

                <Row gutter={[16, 0]}>
                    <Col span={8}>
                        <Form.Item
                            name="fname"
                            label={<Text className="form-drawer__label">First Name</Text>}
                            rules={[{ required: true, message: "Please input first name!" }]}
                        >
                            <Input placeholder="First name" prefix={<UserOutlined style={{ color: "var(--text-muted-2)" }} />} />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item
                            name="lname"
                            label={<Text className="form-drawer__label">Last Name</Text>}
                            rules={[{ required: true, message: "Please input last name!" }]}
                        >
                            <Input placeholder="Last name" prefix={<UserOutlined style={{ color: "var(--text-muted-2)" }} />} />
                        </Form.Item>
                    </Col>
                    <Col span={8}>
                        <Form.Item name="mname" label={<Text className="form-drawer__label">Middle Name</Text>}>
                            <Input placeholder="Middle name" prefix={<UserOutlined style={{ color: "var(--text-muted-2)" }} />} />
                        </Form.Item>
                    </Col>
                </Row>

                <Row gutter={[16, 0]}>
                    <Col span={12}>
                        <Form.Item
                            name="email"
                            label={<Text className="form-drawer__label"><MailOutlined /> Email</Text>}
                            rules={[
                                { required: true, message: "Please input email!" },
                                { type: "email", message: "Please enter valid email!" },
                            ]}
                        >
                            <Input placeholder="student@university.edu" prefix={<MailOutlined style={{ color: "var(--text-muted-2)" }} />} />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item
                            name="phone"
                            label={<Text className="form-drawer__label"><PhoneOutlined /> Phone</Text>}
                        >
                            <Input
                                placeholder="Phone number"
                                prefix={<PhoneOutlined style={{ color: "var(--text-muted-2)" }} />}
                                maxLength={11}
                                onKeyPress={(e) => { if (!/[0-9]/.test(e.key)) e.preventDefault(); }}
                            />
                        </Form.Item>
                    </Col>
                </Row>
            </Card>

            {/* Security Information */}
            <Card className={`form-drawer__security-card${isEditMode ? " form-drawer__security-card--edit" : ""}`}>
                <Text className="form-drawer__section-title">
                    <SafetyOutlined /> Security Information
                    {!isEditMode && <Tag style={{ fontSize: 10, fontWeight: "bold" }}>REQUIRED</Tag>}
                    {isEditMode && <Tag style={{ fontSize: 10 }}>Optional</Tag>}
                </Text>

                {isEditMode ? (
                    <Alert
                        className="form-drawer__password-alert"
                        message="Password Update (Optional)"
                        description="Leave password fields blank to keep the current password unchanged."
                        type="warning"
                        showIcon
                    />
                ) : (
                    <Alert
                        className="form-drawer__alert"
                        message="Password Creation (Required)"
                        description="Create a strong password for the student account."
                        type="info"
                        showIcon
                    />
                )}

                <Row gutter={[16, 0]}>
                    <Col span={12}>
                        <Form.Item
                            name="password"
                            label={<Text className="form-drawer__label"><LockOutlined /> {isEditMode ? "New Password" : "Password"}</Text>}
                            rules={isEditMode ? [] : passwordRules}
                        >
                            <Input.Password
                                placeholder={isEditMode ? "Enter new password (optional)" : "Enter password (required)"}
                                prefix={<KeyOutlined style={{ color: "var(--text-muted-2)" }} />}
                                onChange={(e) => {
                                    setPasswordStrength(calculatePasswordStrength(e.target.value));
                                }}
                                iconRender={(v) => (v ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item
                            name="confirmPassword"
                            label={<Text className="form-drawer__label"><SafetyOutlined /> {isEditMode ? "Confirm New Password" : "Confirm Password"}</Text>}
                            rules={
                                isEditMode
                                    ? [({ getFieldValue }) => ({
                                        validator(_, value) {
                                            const pwd = getFieldValue("password");
                                            if (!pwd) return Promise.resolve();
                                            if (!value) return Promise.reject(new Error("Please confirm your password!"));
                                            if (pwd !== value) return Promise.reject(new Error("Passwords do not match!"));
                                            return Promise.resolve();
                                        },
                                    })]
                                    : confirmPasswordRules
                            }
                        >
                            <Input.Password
                                placeholder={isEditMode ? "Confirm new password (optional)" : "Confirm password (required)"}
                                prefix={<SafetyCertificateOutlined style={{ color: "var(--text-muted-2)" }} />}
                                iconRender={(v) => (v ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                            />
                        </Form.Item>
                    </Col>
                </Row>

                {/* Password strength */}
                {passwordStrength > 0 && (
                    <div style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>Password Strength:</Text>
                            <Text strong style={{ fontSize: 12, color: getPasswordStrengthColor(passwordStrength) }}>
                                {getPasswordStrengthText(passwordStrength)}
                            </Text>
                        </div>
                        <Progress percent={passwordStrength} size="small" strokeColor={getPasswordStrengthColor(passwordStrength)} showInfo={false} />
                    </div>
                )}

                {/* Password criteria checklist */}
                <Space direction="vertical" size={2}>
                    {[
                        { key: "length", text: "At least 8 characters", met: passwordCriteria.length },
                        { key: "uppercase", text: "One uppercase letter", met: passwordCriteria.uppercase },
                        { key: "lowercase", text: "One lowercase letter", met: passwordCriteria.lowercase },
                        { key: "number", text: "One number", met: passwordCriteria.number },
                        { key: "special", text: "One special character", met: passwordCriteria.special },
                    ].map((c) => (
                        <div key={c.key} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            {c.met
                                ? <CheckCircleFilled style={{ color: "#52c41a", fontSize: 12 }} />
                                : <CloseCircleFilled style={{ color: "var(--control-border)", fontSize: 12 }} />
                            }
                            <Text style={{ fontSize: 12, color: c.met ? "#52c41a" : "var(--text-muted)" }}>{c.text}</Text>
                        </div>
                    ))}
                </Space>
            </Card>

            {/* Tips */}
            <Card className="form-drawer__tip-card">
                <Space direction="vertical" size={4}>
                    <Text className="form-drawer__section-title">
                        <SecurityScanOutlined />
                        {isEditMode ? "Password Update (Optional)" : "Password Security Tips"}
                        <Badge
                            count={isEditMode ? "Optional" : "Required"}
                            style={{ backgroundColor: isEditMode ? "#fa8c16" : "#52c41a", fontSize: 10 }}
                        />
                    </Text>
                    {isEditMode ? (
                        <>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>• Leave password fields blank to keep the current password</Text>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>• Same password rules apply if you choose to update</Text>
                        </>
                    ) : (
                        <>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>• Use uppercase & lowercase letters</Text>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>• Include numbers & special characters</Text>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>• Avoid using personal information</Text>
                            <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>• Do not reuse previous passwords</Text>
                        </>
                    )}
                </Space>
            </Card>
        </Form>
    );
};

export default React.memo(FormStudent);
