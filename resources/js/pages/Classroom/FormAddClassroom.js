import {
    Button,
    Form,
    Input,
    Select,
    Drawer,
    TimePicker,
    message,
    Space,
    Row,
    Col,
    Typography,
    Alert,
    Modal,
} from "antd";

import {
    ClockCircleOutlined,
    EnvironmentOutlined,
    BookOutlined,
    CalendarOutlined,
    PlusOutlined,
} from "@ant-design/icons";

import { useQuery, useQueryClient } from "react-query";

import axiosConfig from "~/utils/axiosConfig";

import useSections from "~/hooks/useSections";

import React, { useEffect, useState, useMemo, useCallback } from "react";

import useClassroomStore from "~/states/classroomState";

import dayjs from "dayjs";

import useSubjects from "~/hooks/useSubjects";


const { Option } = Select;
const { RangePicker } = TimePicker;
const { Text } = Typography;

const daysOfWeek = [
    { label: "Monday", value: "Monday", short: "Mon" },
    { label: "Tuesday", value: "Tuesday", short: "Tue" },
    { label: "Wednesday", value: "Wednesday", short: "Wed" },
    { label: "Thursday", value: "Thursday", short: "Thu" },
    { label: "Friday", value: "Friday", short: "Fri" },
    { label: "Saturday", value: "Saturday", short: "Sat" },
    { label: "Sunday", value: "Sunday", short: "Sun" },
];

const FormAddClassroom = React.memo(({ submitForm }) => {
    const { isLoading, data: subjects, refetch, isFetching } = useSubjects();
    const { isClear, isSubmit, formClassroom, setField, classroom } =
        useClassroomStore();
    const [form] = Form.useForm();
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedSection, setSelectedSection] = useState("");
    const [selectedDays, setSelectedDays] = useState([]);
    const [generatedClassName, setGeneratedClassName] = useState("");

    // Create a map for quick subject lookup
    const subjectMap = useMemo(() => {
        if (!subjects) return {};
        return subjects.reduce((acc, subject) => {
            acc[subject.id] = subject;
            return acc;
        }, {});
    }, [subjects]);

    // Auto-generate class name based on subject and section
    const generateClassName = useCallback(() => {
        if (!selectedSubject || !selectedSection.trim()) {
            return "";
        }

        // Get subject code and name
        const subjectCode = selectedSubject.subject_code || "";
        const section = selectedSection.trim().toUpperCase();

        // Format: Section - SubjectCode
        const className = `${section} - ${subjectCode}`;

        return className;
    }, [selectedSubject, selectedSection]);

    // Update generated class name when dependencies change
    useEffect(() => {
        const className = generateClassName();
        setGeneratedClassName(className);

        // Update form field if not in edit mode
        if (className && !classroom) {
            form.setFieldsValue({ class_name: className });
        }
    }, [generateClassName, form, classroom]);

    // Handle subject change
    const handleSubjectChange = useCallback(
        (value) => {
            const subject = subjectMap[value];
            setSelectedSubject(subject);

            // Update course code field
            form.setFieldsValue({
                course_code: subject?.subject_code || "",
            });

            // Trigger class name generation
            const className = generateClassName();
            if (className && !classroom) {
                form.setFieldsValue({ class_name: className });
            }
        },
        [subjectMap, form, generateClassName, classroom]
    );

    // Handle section change
    const handleSectionChange = useCallback(
        (e) => {
            const value = e.target.value;
            setSelectedSection(value);

            // Trigger class name generation
            const className = generateClassName();
            if (className && !classroom) {
                form.setFieldsValue({ class_name: className });
            }
        },
        [generateClassName, form, classroom]
    );

    // Handle days change
    const handleDaysChange = useCallback((values) => {
        setSelectedDays(values || []);

        // Format days display
        if (values && values.length > 0) {
            const dayLabels = values.map(
                (day) =>
                    daysOfWeek.find((d) => d.value === day)?.short ||
                    day.substring(0, 3)
            );
            const daysString = dayLabels.join(", ");
            message.info(`Selected: ${daysString}`, 2);
        }
    }, []);

    // Format time display
    const formatTimeRange = useCallback((times) => {
        if (!times || times.length < 2) return "";
        return `${dayjs(times[0]).format("h:mm A")} - ${dayjs(times[1]).format(
            "h:mm A"
        )}`;
    }, []);

    // Handle form submission
    const handleFinish = useCallback(
        (values) => {
            // Format schedule data for backend
            const formattedValues = {
                ...values,
                time_in: values.schedule?.[0]?.format("HH:mm:ss") || "",
                time_out: values.schedule?.[1]?.format("HH:mm:ss") || "",
                // Keep day as array for backend
                day: values.day,
                // Remove schedule from values since we extracted time_in/time_out
                schedule: undefined,
            };

            submitForm(formattedValues);
        },
        [submitForm]
    );

    // Reset form
    const handleReset = useCallback(() => {
        form.resetFields();
        setSelectedSubject(null);
        setSelectedSection("");
        setSelectedDays([]);
        setGeneratedClassName("");
    }, [form]);

    // Preview section
    const renderPreview = useCallback(() => {
        if (!selectedSubject && !selectedSection && !selectedDays.length) {
            return null;
        }

        const formValues = form.getFieldsValue();
        const timeRange = formatTimeRange(formValues.schedule);

        return (
            <Alert
                type="info"
                message="Class Preview"
                description={
                    <div style={{ marginTop: 8 }}>
                        {selectedSubject && (
                            <Row gutter={[8, 4]}>
                                <Col span={8}>
                                    <Text strong>Class:</Text>
                                </Col>
                                <Col span={16}>
                                    <Text>{generatedClassName || "N/A"}</Text>
                                </Col>

                                <Col span={8}>
                                    <Text strong>Subject:</Text>
                                </Col>
                                <Col span={16}>
                                    <Text>{selectedSubject.subject_name}</Text>
                                </Col>

                                {selectedSection && (
                                    <>
                                        <Col span={8}>
                                            <Text strong>Section:</Text>
                                        </Col>
                                        <Col span={16}>
                                            <Text>
                                                {selectedSection.toUpperCase()}
                                            </Text>
                                        </Col>
                                    </>
                                )}

                                {formValues.room && (
                                    <>
                                        <Col span={8}>
                                            <Text strong>Room:</Text>
                                        </Col>
                                        <Col span={16}>
                                            <Text>{formValues.room}</Text>
                                        </Col>
                                    </>
                                )}

                                {selectedDays.length > 0 && (
                                    <>
                                        <Col span={8}>
                                            <Text strong>Days:</Text>
                                        </Col>
                                        <Col span={16}>
                                            <Text>
                                                {selectedDays
                                                    .map(
                                                        (d) =>
                                                            daysOfWeek.find(
                                                                (day) =>
                                                                    day.value ===
                                                                    d
                                                            )?.short ||
                                                            d.substring(0, 3)
                                                    )
                                                    .join(", ")}
                                            </Text>
                                        </Col>
                                    </>
                                )}

                                {timeRange && (
                                    <>
                                        <Col span={8}>
                                            <Text strong>Time:</Text>
                                        </Col>
                                        <Col span={16}>
                                            <Text>{timeRange}</Text>
                                        </Col>
                                    </>
                                )}
                            </Row>
                        )}
                    </div>
                }
                style={{ marginBottom: 16 }}
                showIcon
            />
        );
    }, [
        selectedSubject,
        selectedSection,
        selectedDays,
        form,
        generatedClassName,
        formatTimeRange,
    ]);

    // Reset form when isClear changes
    useEffect(() => {
        if (isClear) handleReset();
    }, [isClear, handleReset]);

    // Initialize form for edit mode
    useEffect(() => {
        if (classroom && subjects) {
            const subject = subjectMap[classroom.subject_id];
            setSelectedSubject(subject);
            setSelectedSection(classroom.section || "");
            setSelectedDays(classroom.day || []);

            // Generate class name for preview
            if (subject && classroom.section) {
                const className = `${classroom.section.toUpperCase()} - ${
                    subject.subject_code
                }`;
                setGeneratedClassName(className);
            }

            form.setFieldsValue({
                class_name: classroom?.class_name || "",
                section: classroom?.section || "",
                subject_id: classroom?.subject_id || "",
                course_code:
                    subject?.subject_code || classroom?.course_code || "",
                room: classroom?.room || "",
                day: classroom?.day || [],
                schedule:
                    classroom?.time_in && classroom?.time_out
                        ? [
                              dayjs(classroom.time_in, "HH:mm:ss"),
                              dayjs(classroom.time_out, "HH:mm:ss"),
                          ]
                        : undefined,
            });
        } else if (!classroom) {
            handleReset();
        }
    }, [classroom, subjects, subjectMap, form, handleReset]);

    // Custom filter function for subject search
    const filterSubjectOption = useCallback(
        (input, option) => {
            const subject = subjectMap[option.value];
            if (subject) {
                const searchText =
                    `${subject.subject_name} ${subject.subject_code}`.toLowerCase();
                return searchText.includes(input.toLowerCase());
            }
            return false;
        },
        [subjectMap]
    );

    return (
        <Drawer
            title={
                <div>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                        {classroom ? "Edit Classroom" : "Create New Classroom"}
                    </Typography.Title>
                    <Text type="secondary">
                        {classroom
                            ? "Update classroom information"
                            : "Fill in the details to create a new classroom"}
                    </Text>
                </div>
            }
            width={520}
            open={formClassroom}
            onClose={() => {
                handleReset();
                setField("formClassroom", false);
            }}
            footer={
                <Row justify="space-between" align="middle">
                    <Col>
                        <Text type="secondary">
                            {generatedClassName &&
                                `Class: ${generatedClassName}`}
                        </Text>
                    </Col>
                    <Col>
                        <Space>
                            <Button
                                onClick={() => {
                                    handleReset();
                                    setField("formClassroom", false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                key="submit"
                                type="primary"
                                loading={isSubmit}
                                disabled={
                                    isSubmit ||
                                    !selectedSubject ||
                                    !selectedSection
                                }
                                onClick={form.submit}
                            >
                                {classroom ? "Update" : "Create"}
                            </Button>
                        </Space>
                    </Col>
                </Row>
            }
            bodyStyle={{ paddingBottom: 80 }}
            headerStyle={{ borderBottom: "1px solid #f0f0f0" }}
        >
            <Form
                layout="vertical"
                form={form}
                name="form-classroom"
                onFinish={handleFinish}
                onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        form.submit();
                    }
                }}
                onFinishFailed={() => {
                    message.error("Please check the form and fix errors.");
                }}
            >
                {renderPreview()}

                <Form.Item
                    name="section"
                    label={
                        <Space>
                            <CalendarOutlined />
                            <span>Section</span>
                        </Space>
                    }
                    rules={[
                        {
                            required: true,
                            message: "Please enter section!",
                        },
                        {
                            pattern: /^[A-Za-z0-9\s\-]+$/,
                            message:
                                "Only letters, numbers, spaces and hyphens allowed!",
                        },
                    ]}
                    extra="Will be used in class name generation"
                >
                    <Input
                        placeholder="e.g., 1A, BSIT-2024, CS 101"
                        onChange={handleSectionChange}
                        allowClear
                        value={selectedSection}
                    />
                </Form.Item>

                <Form.Item
                    name="subject_id"
                    label={
                        <Space>
                            <BookOutlined />
                            <span>Subject</span>
                        </Space>
                    }
                    rules={[
                        {
                            required: true,
                            message: "Please select a subject!",
                        },
                    ]}
                >
                    <Select
                        showSearch
                        placeholder="Search and select subject"
                        allowClear
                        loading={isLoading || isFetching}
                        onChange={handleSubjectChange}
                        filterOption={filterSubjectOption}
                        optionLabelProp="label"
                        value={selectedSubject?.id}
                    >
                        {Array.isArray(subjects) &&
                            subjects.map((subject) => (
                                <Option
                                    key={subject.id}
                                    value={subject.id}
                                    label={`${subject.subject_name}`}
                                >
                                    <div>
                                        <div>{subject.subject_name}</div>
                                        <div
                                            style={{
                                                fontSize: "12px",
                                                color: "#888",
                                            }}
                                        >
                                            {subject.subject_code}
                                        </div>
                                    </div>
                                </Option>
                            ))}
                    </Select>
                </Form.Item>

                <Form.Item
                    name="class_name"
                    label="Class Name"
                    rules={[
                        { required: true, message: "Please enter class name!" },
                    ]}
                    extra={
                        <Space direction="vertical" size={2}>
                            <Text type="secondary">
                                Auto-generated from section and subject
                            </Text>
                            {generatedClassName && !classroom && (
                                <Text type="success" style={{ fontSize: 12 }}>
                                    <small>
                                        Auto-filled. You can modify if needed.
                                    </small>
                                </Text>
                            )}
                        </Space>
                    }
                >
                    <Input
                        placeholder="e.g., BSIT 1A - CS101"
                        suffix={
                            generatedClassName && !classroom ? (
                                <Text type="success" style={{ fontSize: 12 }}>
                                    Auto
                                </Text>
                            ) : null
                        }
                    />
                </Form.Item>

                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item name="course_code" label="Course Code">
                            <Input
                                placeholder="Auto-filled from subject"
                                readOnly
                            />
                        </Form.Item>
                    </Col>

                    <Col span={12}>
                        <Form.Item
                            name="room"
                            label={
                                <Space>
                                    <EnvironmentOutlined />
                                    <span>Room No.</span>
                                </Space>
                            }
                            rules={[
                                {
                                    required: true,
                                    message: "Please enter room details!",
                                },
                            ]}
                        >
                            <Input placeholder="e.g., Bldg. A, Room 203" />
                        </Form.Item>
                    </Col>
                </Row>

                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item
                            name="day"
                            label="Class Days"
                            rules={[
                                {
                                    required: true,
                                    message: "Please select at least one day!",
                                },
                            ]}
                        >
                            <Select
                                mode="multiple"
                                placeholder="Select days"
                                allowClear
                                onChange={handleDaysChange}
                                maxTagCount={2}
                                maxTagTextLength={3}
                                value={selectedDays}
                            >
                                {daysOfWeek.map((day) => (
                                    <Option key={day.value} value={day.value}>
                                        {day.label}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>

                    <Col span={12}>
                        <Form.Item
                            name="schedule"
                            label={
                                <Space>
                                    <ClockCircleOutlined />
                                    <span>Time Schedule</span>
                                </Space>
                            }
                            rules={[
                                {
                                    required: true,
                                    message: "Please select a time range!",
                                },
                            ]}
                        >
                            <RangePicker
                                format="h:mm A"
                                minuteStep={30}
                                use12Hours
                                allowClear={false}
                                style={{ width: "100%" }}
                                placeholder={["Start Time", "End Time"]}
                                disabledTime={() => ({
                                    disabledHours: () => [...Array(6).keys()],
                                })}
                            />
                        </Form.Item>
                    </Col>
                </Row>
            </Form>
        </Drawer>
    );
});

export default FormAddClassroom;
