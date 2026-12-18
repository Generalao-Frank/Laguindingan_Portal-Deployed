import {
    EditOutlined,
    MailOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Empty,
    Input,
    Table,
    Tag,
    Tooltip,
    Typography,
    message,
} from "antd";
import React, { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "react-query";
import { Layout, Breadcrumb, UserAvatar } from "~/components";
import { useFaculties } from "~/hooks";
import { useFacultiesStore } from "~/states/facultiesState";
import { FormFaculty } from "./index";
import { ERROR_MESSAGE, PROFILE } from "~/utils/constant";

const { Title, Text } = Typography;

const getFullName = (f) =>
    [f?.fname, f?.mname ? `${f.mname}.` : "", f?.lname].filter(Boolean).join(" ");

const FacultyPage = () => {
    const queryClient = useQueryClient();
    const {
        setCreateStudent,
        createNewFaculty,
        setEdit,
        editFaculty,
        setSubmit,
        perPage,
        setClear,
        image,
        search,
        setSearch,
        page,
        setPage,
        createStudent,
    } = useFacultiesStore();

    const [searchText, setSearchText] = useState(search || "");

    const { isLoading, data, isFetching, refetch } = useFaculties(page, perPage, search);

    const mutation = useMutation(createNewFaculty, {
        onSuccess: (res) => {
            setSubmit(false);
            if (res?.error) {
                message.error(res?.message ?? ERROR_MESSAGE);
                return;
            }
            queryClient.invalidateQueries("faculties");
            setClear(true);
            setCreateStudent(false);
            message.success(
                res?.data === "updated"
                    ? "Faculty updated successfully!"
                    : "New faculty successfully created!",
            );
        },
    });

    const facultyList = useMemo(() => {
        const arr = Array.isArray(data?.faculties) ? data.faculties : [];
        return arr.map((item, index) => ({
            key: index,
            id: item.id,
            fullName: getFullName(item),
            email: item.email,
            phone: item.phone,
            image: item.image,
            data: item,
        }));
    }, [data?.faculties]);

    const total = Number(data?.total) || 0;
    const withEmail = facultyList.filter((f) => Boolean(f.email)).length;

    const handleSearch = (value) => {
        setSearch(value);
        setPage(0);
        queryClient.invalidateQueries("faculties");
    };

    const columns = [
        {
            title: "Faculty",
            dataIndex: "fullName",
            key: "name",
            render: (name, record) => (
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <UserAvatar imageUrl={record.image ? `${PROFILE}${record.image}` : null} />
                    <Text style={{ color: "var(--text-body)", fontWeight: 600 }}>{name || "—"}</Text>
                </span>
            ),
        },
        {
            title: "Email",
            dataIndex: "email",
            key: "email",
            render: (email) => (
                <Text style={{ color: "var(--text-muted)" }}>
                    {email || <span style={{ color: "var(--text-muted-2)" }}>—</span>}
                </Text>
            ),
        },
        {
            title: "Phone",
            dataIndex: "phone",
            key: "phone",
            width: 150,
            render: (phone) => (
                <Text style={{ color: "var(--text-muted)" }}>
                    {phone && phone !== "undefined" ? phone : <span style={{ color: "var(--text-muted-2)" }}>—</span>}
                </Text>
            ),
        },
        {
            title: "Action",
            key: "action",
            width: 100,
            align: "center",
            render: (_, record) => (
                <Tooltip title="Edit">
                    <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => {
                            setCreateStudent(true);
                            setEdit(record.data);
                        }}
                    />
                </Tooltip>
            ),
        },
    ];

    return (
        <Layout breadcrumb={Breadcrumb.Faculty()}>
            <div className="global-page-background app-page-board">

                {/* ── Header ── */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${total} faculty`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Faculty</Title>
                        <Text>
                            Manage faculty accounts — create, update, and track all registered faculty members.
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
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => {
                                setEdit(null);
                                setCreateStudent(true);
                            }}
                        >
                            Add Faculty
                        </Button>
                    </div>
                </div>

                {/* ── Stats ── */}
                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <TeamOutlined />
                        <div>
                            <strong>{total}</strong>
                            <span>Total Faculty</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <MailOutlined />
                        <div>
                            <strong>{withEmail}</strong>
                            <span>With Email</span>
                        </div>
                    </div>
                </div>

                {/* ── Table Card ── */}
                <Card
                    className="data-list-card"
                    title="Faculty List"
                    extra={
                        <Text className="data-list-card__count">
                            {total} record{total !== 1 ? "s" : ""}
                        </Text>
                    }
                >
                    {/* Toolbar */}
                    <div className="data-toolbar">
                        <Input
                            allowClear
                            size="large"
                            placeholder="Search by name, email or phone…"
                            prefix={<SearchOutlined />}
                            className="data-search"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            onPressEnter={() => handleSearch(searchText)}
                            onClear={() => handleSearch("")}
                        />
                    </div>

                    {/* Meta */}
                    <div className="data-meta">
                        <Text className="data-meta__text">
                            Showing {facultyList.length} of {total} faculty
                        </Text>
                        <Text className="data-meta__text">Sorted by ID</Text>
                    </div>

                    <Table
                        loading={isLoading || isFetching}
                        columns={columns}
                        dataSource={facultyList}
                        rowKey="id"
                        scroll={{ x: 640 }}
                        pagination={{
                            current: page + 1,
                            pageSize: perPage,
                            total,
                            showSizeChanger: true,
                            pageSizeOptions: ["10", "20", "50"],
                            onChange: (p) => setPage(p - 1),
                            showTotal: (t, range) =>
                                `${range[0]}–${range[1]} of ${t} faculty`,
                        }}
                        locale={{
                            emptyText: <Empty description="No faculty records found." />,
                        }}
                    />
                </Card>

                <FormFaculty
                    submitForm={(params) => {
                        params.id = editFaculty?.id ?? null;
                        params.user_id = editFaculty?.user_id;
                        params.image = image;
                        mutation.mutate(params);
                        setSubmit(true);
                    }}
                />
            </div>
        </Layout>
    );
};

export default React.memo(FacultyPage);
