import React, { useState, useEffect } from "react";
import {
    Card,
    Button,
    List,
    Typography,
    Tag,
    Space,
    Empty,
    Modal,
    Form,
    Input,
    Upload,
    message,
    Popconfirm,
    Spin
} from "antd";
import {
    CloudUploadOutlined,
    FilePdfOutlined,
    FileTextOutlined,
    DeleteOutlined,
    DownloadOutlined,
    EyeOutlined,
} from "@ant-design/icons";
import { getStorage } from "~/utils/helper";
import { useParams } from "react-router-dom";
import axios from "axios"; 

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const StudyMaterialsTab = () => {
    const { id: classSlug } = useParams(); 
    const [materials, setMaterials] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [form] = Form.useForm();
    const [fileList, setFileList] = useState([]);
    
    const role = getStorage("userRole");
    const isFaculty = role === "faculty";

    // ✅ ITO ANG SECRET: Hahanapin niya lahat ng posibleng pangalan ng token
    const getToken = () => {
        return getStorage("token") || 
               getStorage("access_token") || 
               getStorage("auth_token") || 
               getStorage("jwt") || 
               getStorage("auth") || 
               getStorage("user")?.token; // Sakaling nasa loob ng user object
    };

    // 1. KUNIN ANG MGA MATERIALS
    const fetchMaterials = async () => {
        setLoading(true);
        try {
            const token = getToken();
            const res = await axios.get(`/api/study-materials/${classSlug}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            
            if (Array.isArray(res.data)) {
                setMaterials(res.data);
            } else {
                setMaterials([]);
                console.error("Unexpected response from API:", res.data);
            }
        } catch (error) {
            console.error("Fetch Error:", error.response?.data || error.message);
            message.error(error.response?.data?.message || "Failed to load study materials.");
            setMaterials([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (classSlug) {
            fetchMaterials();
        }
    }, [classSlug]);

    // 2. MAG-UPLOAD NG MATERIAL
    const handleUpload = async (values) => {
        if (fileList.length === 0) {
            message.error("Please attach a file.");
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append("title", values.title);
        formData.append("description", values.description || "");
        formData.append("file", fileList[0]);

        try {
            const token = getToken();
            await axios.post(`/api/study-materials/${classSlug}`, formData, {
                headers: { 
                    Authorization: token ? `Bearer ${token}` : undefined,
                    "Content-Type": "multipart/form-data" 
                }
            });
            message.success("Study material sent to students successfully!");
            setIsModalVisible(false);
            form.resetFields();
            setFileList([]);
            fetchMaterials(); 
        } catch (error) {
            console.error("Upload Error:", error.response?.data || error.message);
            message.error(error.response?.data?.message || "Upload failed.");
        } finally {
            setUploading(false);
        }
    };

    // 3. BURAHIN ANG MATERIAL
    const handleDelete = async (id) => {
        try {
            const token = getToken();
            await axios.delete(`/api/study-materials/${classSlug}/${id}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            message.success("Material deleted.");
            fetchMaterials(); 
        } catch (error) {
            console.error("Delete Error:", error.response?.data || error.message);
            message.error("Failed to delete material.");
        }
    };

    const getFileIcon = (type) => {
        if (!type) return <FileTextOutlined style={{ color: "#faad14", fontSize: 24 }} />;
        if (type.includes("pdf")) return <FilePdfOutlined style={{ color: "#ff4d4f", fontSize: 24 }} />;
        if (type.includes("png") || type.includes("jpg") || type.includes("jpeg")) return <EyeOutlined style={{ color: "#1890ff", fontSize: 24 }} />;
        return <FileTextOutlined style={{ color: "#faad14", fontSize: 24 }} />;
    };

    return (
        <div style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
                <div>
                    <Title level={3} style={{ margin: 0 }}>
                        {isFaculty ? "Study Materials" : "My Reviewers"}
                    </Title>
                    <Paragraph type="secondary">
                        {isFaculty
                            ? "Upload and send reviewers, PDFs, and notes to your students."
                            : "Download or view reviewers and materials sent by your teacher."}
                    </Paragraph>
                </div>
                {isFaculty && (
                    <Button
                        type="primary"
                        icon={<CloudUploadOutlined />}
                        onClick={() => setIsModalVisible(true)}
                        size="large"
                    >
                        Upload Material
                    </Button>
                )}
            </div>

            <Card bordered={false} style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
                {loading ? (
                    <div style={{ textAlign: "center", padding: 50 }}>
                        <Spin size="large" />
                    </div>
                ) : materials.length === 0 ? (
                    <Empty description={isFaculty ? "You haven't uploaded any materials yet." : "No study materials available yet."} />
                ) : (
                    <List
                        itemLayout="horizontal"
                        dataSource={Array.isArray(materials) ? materials.filter(m => m.title && m.file_name) : []}
                        renderItem={(item) => (
                            <List.Item
                                actions={[
                                    <Button
                                        type="link"
                                        icon={<EyeOutlined />}
                                        href={item.file_url}
                                        target="_blank"
                                    >
                                        View
                                    </Button>,
                                    <Button
                                        type="link"
                                        icon={<DownloadOutlined />}
                                        href={item.file_url}
                                        download={item.file_name}
                                    >
                                        Download
                                    </Button>,
                                    isFaculty && (
                                        <Popconfirm
                                            title="Are you sure you want to delete this material?"
                                            onConfirm={() => handleDelete(item.id)}
                                            okText="Yes"
                                            cancelText="No"
                                        >
                                            <Button type="link" danger icon={<DeleteOutlined />}>
                                                Delete
                                            </Button>
                                        </Popconfirm>
                                    ),
                                ]}
                            >
                                                              <List.Item.Meta
                                    avatar={
                                        <div style={{ background: "#f0f2f5", padding: 12, borderRadius: 8 }}>
                                            {getFileIcon(item.file_type)}
                                        </div>
                                    }
                                    title={
                                        <Space>
                                            <Text strong>{item.title}</Text>
                                            {/* 👇 IDINAGDAG NA DATE TAG 👇 */}
                                            <Tag color="blue" style={{ marginLeft: 8 }}>
                                                Uploaded: {item.uploaded_date || new Date(item.created_at).toLocaleDateString()}
                                            </Tag>
                                        </Space>
                                    }
                                    description={
                                        <>
                                            <div style={{ marginBottom: 8 }}>
                                                {item.description}
                                            </div>
                                            <Space size="middle">
                                                <Text type="secondary">
                                                    <FileTextOutlined /> {item.file_name}
                                                </Text>
                                            </Space>
                                        </>
                                    }
                                />
                            </List.Item>
                        )}
                    />
                )}
            </Card>

                     {/* Upload Modal for Teacher */}
            {isFaculty && (
                <Modal
                    title="Upload Study Material"
                    open={isModalVisible}
                    onCancel={() => setIsModalVisible(false)}
                    confirmLoading={uploading}
                  
                    footer={[
                        <Button key="back" onClick={() => setIsModalVisible(false)}>
                            Cancel
                        </Button>,
                        <Button key="submit" type="primary" loading={uploading} onClick={() => form.submit()}>
                            Send to Students
                        </Button>,
                    ]}
                     styles={{
                        footer: {
                            display: "flex",
                            justifyContent: "flex-end",
                            background: "transparent", // Pinapawala ang puting background
                            boxShadow: "none",         // Pinapawala ang anumang shadow
                            padding: "16px 0 0 0",     // Inaayos ang space sa taas
                            borderTop: "none",         // Pinapawala ang border line sa taas
                        }
                         }}
                >
                    <Form form={form} layout="vertical" onFinish={handleUpload}>
                        <Form.Item
                            name="title"
                            label="Material Title"
                            rules={[{ required: true, message: "Please enter a title" }]}
                        >
                            <Input placeholder="e.g., 1st Quarter Reviewer in Math" />
                        </Form.Item>
                        <Form.Item name="description" label="Instructions / Description (Optional)">
                            <TextArea rows={3} placeholder="Read this for the upcoming exam..." />
                        </Form.Item>
                        <Form.Item label="Attachment" required style={{ marginBottom: 0 }}>
                            <Upload
                                beforeUpload={(file) => {
                                    setFileList([file]);
                                    return false; 
                                }}
                                onRemove={() => setFileList([])}
                                fileList={fileList}
                                maxCount={1}
                                accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.xls,.xlsx,.ppt,.pptx"
                            >
                                <Button icon={<CloudUploadOutlined />} block>
                                    Click to select PDF, DOCX, TXT, or Image
                                </Button>
                            </Upload>
                            <Text type="secondary" style={{ fontSize: 12, marginTop: 8, display: "block" }}>
                                Students can view and download this file immediately.
                            </Text>
                        </Form.Item>
                    </Form>
                </Modal>
            )}
        </div>
    );
};

export default StudyMaterialsTab;