import React from "react";
import { Button, Form, Select, Spin, DatePicker, message } from "antd";
import dayjs from "dayjs";
import { useSchoolYear, useSettings } from "~/hooks";
import { QUARTERS } from "~/utils/constant";
import useSettingsStore from "~/states/settingsState";

const { RangePicker } = DatePicker;

const quarterOptions = QUARTERS.map((q) => ({ value: q.key, label: q.value }));

const FormConfigs = React.memo(() => {
    const { setField, updateSettings , isSubmit} = useSettingsStore();
    const [form] = Form.useForm();
    // Data hooks
    const {
        isLoading: isLoadingYears,
        data: schoolYears,
        isFetching: isFetchingYears,
    } = useSchoolYear();

    const { data: settings } = useSettings();

    // Effects
    React.useEffect(() => {
        if (settings?.sy_id) {
            form.setFieldsValue({
                sy_id: settings.sy_id,
                quarter: settings.quarter,
                date_range:
                    settings.start_date && settings.end_date
                        ? [dayjs(settings.start_date), dayjs(settings.end_date)]
                        : undefined,
            });
        }
    }, [settings, form]);

    // Handlers
    const handleFinishFailed = (errorInfo) => {
        console.error("Form submission failed:", errorInfo);
    };

    // Derived values
    const isLoading = isLoadingYears || isFetchingYears;
    const schoolYearOptions = schoolYears?.map((year) => ({
        value: year.id,
        label: `${year.year}-${year.year2}`,
    }));

    const submitForm = async (values) => {
        setField("isSubmit", true);
        const { date_range, ...rest } = values;
        const payload = {
            ...rest,
            start_date: date_range?.[0]
                ? date_range[0].format("YYYY-MM-DD")
                : null,
            end_date: date_range?.[1]
                ? date_range[1].format("YYYY-MM-DD")
                : null,
        };
        const response = await updateSettings(payload);
        if (response?.status === 200) {
            message.success("Settings updated successfully!");
        }
        setField("isSubmit", false);
    };

    return (
        <Form
            form={form}
            name="student-form"
            layout="vertical"
            onFinish={submitForm}
            onFinishFailed={handleFinishFailed}
            autoComplete="off"
        >
            <SchoolYearSelect loading={isLoading} options={schoolYearOptions} />

            <QuarterSelect options={quarterOptions} />

            <QuarterDateRange />

            <Form.Item>
                <SubmitButton loading={isSubmit} />
            </Form.Item>
        </Form>
    );
});

// Extracted components for better readability and reusability
const SchoolYearSelect = ({ loading, options }) => (
    <Form.Item
        name="sy_id"
        label="School Year"
        rules={[{ required: true, message: "Please select school year!" }]}
    >
        <Select
            placeholder="Select school year"
            loading={loading}
            notFoundContent={loading ? <Spin size="small" /> : null}
            options={options}
        />
    </Form.Item>
);

const QuarterSelect = ({ options }) => (
    <Form.Item
        name="quarter"
        label="Current Quarter"
        rules={[{ required: true, message: "Please select the quarter!" }]}
    >
        <Select placeholder="Select quarter" options={options} />
    </Form.Item>
);

const QuarterDateRange = () => (
    <Form.Item
        name="date_range"
        label="Quarter Date Range"
        extra="Class sessions only appear on the calendar within this range."
    >
        <RangePicker style={{ width: "100%" }} format="YYYY-MM-DD" />
    </Form.Item>
);

const SubmitButton = ({ loading }) => (
    <Button type="primary" htmlType="submit" loading={loading}>
        Submit
    </Button>
);

export default React.memo(FormConfigs);
