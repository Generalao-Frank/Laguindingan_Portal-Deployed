import {
    EditOutlined,
    EyeOutlined,
    FileExcelOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
} from "@ant-design/icons";
import {
    Badge,
    Button,
    Input,
    Space,
    Table,
    Tag,
    Tooltip,
    Typography,
    message,
} from "antd";
import React, { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "react-query";
import { useHistory } from "react-router-dom";
import { Layout, Breadcrumb } from "~/components";
import { useSchoolYear } from "~/hooks";
import { useSchoolYearStore } from "~/states/schoolYearState";
import { ERROR_MESSAGE, QUARTERS } from "~/utils/constant";
import { exportWorkbook } from "~/utils/exportExcel";
import { FormAddSY } from "./index";

const { Title, Text } = Typography;

/** The three grading periods of the school year, keyed by `quarter` value. */
const QUARTER_LABELS = Object.fromEntries(
    QUARTERS.map((q) => [q.key, q.value]),
);

const passColor = (p) =>
    p == null ? "#94a3b8" : p >= 80 ? "#22c55e" : p >= 60 ? "#f59e0b" : "#ef4444";

const SYPage = () => {
    const history = useHistory();
    const queryClient = useQueryClient();
    const {
        setCreateSY,
        createNewSY,
        editSY,
        setEdit,
        setSubmit,
        setClear,
        setPrefill,
    } = useSchoolYearStore();

    const { isLoading, data: schoolyear, isFetching, refetch } = useSchoolYear();

    const [search, setSearch] = useState("");

    const mutation = useMutation(createNewSY, {
        onSuccess: (data) => {
            setSubmit(false);
            if (data.data === "exist") {
                message.error("School Year exists.");
            } else if (data?.error) {
                message.error(data?.message ?? ERROR_MESSAGE);
            } else {
                setClear(true);
                setCreateSY(false);
                setEdit(null);
                queryClient.invalidateQueries("schoolyear");
                message.success(
                    data.data === "updated"
                        ? "School Year updated successfully!"
                        : "New School Year successfully created!",
                );
            }
        },
    });

    const yearList = useMemo(() => {
        const arr = Array.isArray(schoolyear) ? schoolyear : [];
        return arr.map((item, index) => ({
            key: item.id ?? index,
            id: item.id,
            year: Number(item.year),
            year2: Number(item.year2),
            schoolYear: `${item.year} – ${item.year2}`,
            isCurrent: Boolean(item.is_current),
            currentQuarter: item.current_quarter ?? null,
            classes: item.class_count ?? 0,
            faculty: item.faculty_count ?? 0,
            students: item.student_count ?? 0,
            graded: item.graded ?? 0,
            passed: item.passed ?? 0,
            failed: item.failed ?? 0,
            passRate: item.pass_rate ?? null,
            avgRating: item.avg_rating ?? null,
            quarters: Array.isArray(item.quarters) ? item.quarters : [],
            data: item,
        }));
    }, [schoolyear]);

    const view = useMemo(() => {
        const q = search.trim().toLowerCase();
        const rows = q
            ? yearList.filter((y) => y.schoolYear.toLowerCase().includes(q))
            : [...yearList];
        return rows.sort((a, b) => b.year - a.year);
    }, [yearList, search]);

    const openCreate = () => {
        setEdit(null);
        setPrefill(null);
        setCreateSY(true);
    };
    const openEdit = (record) => {
        setPrefill(null);
        setEdit(record.data);
        setCreateSY(true);
    };
    const goDetails = (id) => history.push(`/admin-schoolyear/${id}`);

    const handleExport = () => {
        if (!yearList.length) {
            message.info("No school years to export.");
            return;
        }
        const subtitle = `Generated ${new Date().toLocaleDateString()}`;
        const yearRows = [...yearList]
            .sort((a, b) => b.year - a.year)
            .map((y) => ({
                "School Year": y.schoolYear,
                Status: y.isCurrent ? "Current" : "Archived",
                "Current Quarter":
                    y.isCurrent && y.currentQuarter
                        ? QUARTER_LABELS[y.currentQuarter]
                        : "",
                Classes: y.classes,
                Faculty: y.faculty,
                Students: y.students,
                Graded: y.graded,
                Passed: y.passed,
                Failed: y.failed,
                "Pass Rate %": y.passRate ?? "",
                "Avg Rating": y.avgRating ?? "",
            }));
        const semRows = [];
        [...yearList]
            .sort((a, b) => b.year - a.year)
            .forEach((y) => {
                y.quarters.forEach((s) =>
                    semRows.push({
                        "School Year": y.schoolYear,
                        Quarter: s.label,
                        Current: s.is_current ? "Yes" : "",
                        Classes: s.classes,
                        Faculty: s.faculty,
                        Students: s.students,
                        Passed: s.passed ?? 0,
                        Failed: s.failed ?? 0,
                        "Pass Rate %": s.pass_rate ?? "",
                        "Avg Rating": s.avg_rating ?? "",
                    }),
                );
            });
        exportWorkbook("School-Years", [
            {
                name: "School Years",
                title: "School Years",
                subtitle,
                rows: yearRows,
            },
            {
                name: "Quarters",
                title: "Quarter Breakdown",
                subtitle,
                rows: semRows,
            },
        ]);
    };

    const columns = [
        {
            title: "School Year",
            dataIndex: "schoolYear",
            render: (value, record) => (
                <Space size={8}>
                    <Text strong>{value}</Text>
                    {record.isCurrent && <Tag color="blue">Current</Tag>}
                </Space>
            ),
        },
        {
            title: "Quarter",
            dataIndex: "currentQuarter",
            responsive: ["md"],
            render: (quarter, record) =>
                record.isCurrent && quarter ? (
                    QUARTER_LABELS[quarter]
                ) : (
                    <Text type="secondary">—</Text>
                ),
        },
        {
            title: "Classes",
            dataIndex: "classes",
            align: "center",
            width: 100,
        },
        {
            title: "Faculty",
            dataIndex: "faculty",
            align: "center",
            width: 100,
            responsive: ["md"],
        },
        {
            title: "Students",
            dataIndex: "students",
            align: "center",
            width: 100,
        },
        {
            title: "Pass Rate",
            dataIndex: "passRate",
            align: "center",
            width: 110,
            render: (rate) =>
                rate == null ? (
                    <Text type="secondary">—</Text>
                ) : (
                    <strong style={{ color: passColor(rate) }}>{rate}%</strong>
                ),
        },
        {
            title: "",
            key: "actions",
            align: "right",
            width: 140,
            render: (_, record) => (
                <Space size={8}>
                    <Tooltip title="Edit">
                        <Button
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() => openEdit(record)}
                        />
                    </Tooltip>
                    <Button
                        size="small"
                        type="primary"
                        icon={<EyeOutlined />}
                        onClick={() => goDetails(record.id)}
                    >
                        View
                    </Button>
                </Space>
            ),
        },
    ];

    return (
        <Layout breadcrumb={Breadcrumb.SY()}>
            <div className="global-page-background app-page-board">
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${yearList.length} records`}
                            className="app-page-badge"
                        />
                        <Title level={2}>School Year</Title>
                        <Text type="secondary">
                            Manage academic school years. The current period is
                            set on the Settings page.
                        </Text>
                    </div>

                    <div className="app-page-tools">
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => refetch()}
                            loading={isFetching}
                        >
                            Refresh
                        </Button>
                        <Button
                            icon={<FileExcelOutlined />}
                            onClick={handleExport}
                        >
                            Export
                        </Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={openCreate}
                        >
                            Add School Year
                        </Button>
                    </div>
                </div>

                <Input
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder="Search school year…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ maxWidth: 280, marginBottom: 16 }}
                />

                <Table
                    columns={columns}
                    dataSource={view}
                    loading={isLoading}
                    pagination={{ pageSize: 10, hideOnSinglePage: true }}
                    scroll={{ x: "max-content" }}
                />

                <FormAddSY
                    submitForm={(params) => {
                        mutation.mutate({
                            id: editSY?.id ?? null,
                            year: params.year_1,
                            year2: params.year_2,
                        });
                        setSubmit(true);
                        setClear(true);
                    }}
                />
            </div>
        </Layout>
    );
};

export default React.memo(SYPage);
