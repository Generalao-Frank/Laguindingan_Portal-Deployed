import React from "react";
import { Modal, Form, Input, Select, message, Button, Space } from "antd";
import { useMutation, useQueryClient } from "react-query";
import axiosConfig from "~/utils/axiosConfig";
import useGradeLevels from "~/hooks/useGradeLevels";

const { Option } = Select;

const FormAddSection = ({ open, onClose, onCreated }) => {
    const [form] = Form.useForm();
    const queryClient = useQueryClient();
    const { data: gradeLevels, isFetching: levelsLoading } = useGradeLevels();

    const mutation = useMutation(
        (values) => axiosConfig.post("sections", values),
        {
            onSuccess: (response) => {
                const newSection = response.data?.section;
                const msg = response.data?.message || "Section created!";

                message.success(msg);

                // ✅ Invalidate lahat ng section-list variants (partial match)
                queryClient.invalidateQueries(["section-list"]);

                form.resetFields();
                if (onCreated && newSection) onCreated(newSection);
                onClose();
            },
            onError: (error) => {
                message.error(
                    error?.response?.data?.message ||
                        "Failed to create section. Please try again.",
                );
            },
        },
    );

    const handleClose = () => {
        form.resetFields();
        onClose();
    };

    return (
        <Modal
            title="Add New Section"
            open={open}
            onCancel={handleClose}
            footer={null}
            destroyOnClose
            width={480}
            centered
            className="form-add-section-modal"
        >
            <Form
                form={form}
                layout="vertical"
                onFinish={(values) => mutation.mutate(values)}
                style={{ marginTop: 8 }}
            >
                <Form.Item
                    name="grade_level_id"
                    label="Grade Level"
                    rules={[
                        { required: true, message: "Please select a grade level!" },
                    ]}
                >
                    <Select
                        placeholder="Select grade level"
                        loading={levelsLoading}
                        showSearch
                        optionFilterProp="children"
                        size="large"
                    >
                        {Array.isArray(gradeLevels) &&
                            gradeLevels.map((g) => (
                                <Option key={g.id} value={g.id}>
                                    {g.name}
                                </Option>
                            ))}
                    </Select>
                </Form.Item>

                <Form.Item
                    name="name"
                    label="Section Name"
                    rules={[
                        { required: true, message: "Please enter section name!" },
                        { max: 60, message: "Section name is too long." },
                    ]}
                >
                    <Input
                        placeholder="e.g., Sampaguita, Rizal, Mabini"
                        maxLength={60}
                        showCount
                        size="large"
                    />
                </Form.Item>

                {/* ✅ Custom footer — maayos na layout */}
                <div className="form-add-section-modal__footer">
                    <Space size={12}>
                        <Button
                            onClick={handleClose}
                            size="large"
                            disabled={mutation.isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            onClick={form.submit}
                            loading={mutation.isLoading}
                            size="large"
                        >
                            Create Section
                        </Button>
                    </Space>
                </div>
            </Form>
        </Modal>
    );
};

export default React.memo(FormAddSection);