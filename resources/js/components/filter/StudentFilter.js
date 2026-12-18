import React, { useState, useEffect } from "react";
import {
    Button,
    Space,
    Input,
    Tooltip,
    Popover,
    Form,
    Select,
} from "antd";
// import ImgCrop from 'antd-img-crop';
import { FilterOutlined, SearchOutlined } from "@ant-design/icons";
import useGradeLevels from "~/hooks/useGradeLevels";
import useSections from "~/hooks/useSections";

const { Option } = Select;

const StudentFilter = React.memo(({ submitForm, clearFilter, loading }) => {
    const [open, setOpen] = useState(false);
    const hide = () => {
        setOpen(false);
    };
    const handleOpenChange = (newOpen) => {
        setOpen(newOpen);
    };

    const [form] = Form.useForm();
    const [requiredMark, setRequiredMarkType] = useState("optional");
    const onRequiredTypeChange = ({ requiredMarkValue }) => {
        setRequiredMarkType(requiredMarkValue);
    };

    const submitForms = (data) => {
        submitForm(data);
    };

    const [gradeLevelId, setGradeLevelId] = useState(null);

    const { data: gradeLevels } = useGradeLevels();
    // Narrow the section list to the chosen grade level, so a teacher isn't
    // scrolling past every section in the school.
    const { data: sections } = useSections(gradeLevelId);

    return (
        <Tooltip placement="top" title="Click to Filter">
            <Popover
                placement="bottomRight"
                content={
                    <div className="filter-div">
                        <Form
                            form={form}
                            layout="vertical"
                            onFinish={(params) => submitForms(params)}
                        >
                            <Form.Item label="Keywords" name="keywords">
                                <Input placeholder="Filter by Keywords" />
                            </Form.Item>
                            <Form.Item label="Grade Level" name="grade_level_id">
                                <Select
                                    allowClear
                                    placeholder="Select a grade level"
                                    onChange={(value) => {
                                        setGradeLevelId(value || null);
                                        form.setFieldValue("section_id", undefined);
                                    }}
                                >
                                    {Array.isArray(gradeLevels) &&
                                        gradeLevels.map((obj) => (
                                            <Option key={obj?.id} value={obj?.id}>
                                                {obj?.name}
                                            </Option>
                                        ))}
                                </Select>
                            </Form.Item>
                            <Form.Item label="Section" name="section_id">
                                <Select
                                    showSearch
                                    allowClear
                                    placeholder="Select a section"
                                    optionFilterProp="children"
                                    filterOption={(input, option) =>
                                        option.children
                                            .toString()
                                            .toLowerCase()
                                            .includes(input.toLowerCase())
                                    }
                                >
                                    {Array.isArray(sections) &&
                                        sections.map((obj) => (
                                            <Option key={obj?.id} value={obj?.id}>
                                                {obj?.grade_level?.name
                                                    ? `${obj.grade_level.name} - ${obj.name}`
                                                    : obj?.name}
                                            </Option>
                                        ))}
                                </Select>
                            </Form.Item>
                            {/* <Form.Item label="Status" >
                                <Radio.Group className="radio-group">
                                    <Radio.Button value="optional">Active</Radio.Button>
                                    <Radio.Button value>Inactive</Radio.Button>
                                </Radio.Group>
                            </Form.Item>*/}
                            <Form.Item className="align-right">
                                <Space>
                                    <Button onClick={() => clearFilter()}>Clear</Button>
                                    <Button
                                        onClick={form.submit}
                                        type="primary"
                                        loading={loading}
                                        disabled={loading}
                                    >
                                        Filter
                                    </Button>
                                </Space>
                            </Form.Item>
                        </Form>
                    </div>
                }
                title="Filter Learners"
                trigger="click"
                open={open}
                onOpenChange={handleOpenChange}
            >
                <Button shape="circle" icon={<FilterOutlined />} />
            </Popover>
        </Tooltip>
    );
});

export default StudentFilter;
