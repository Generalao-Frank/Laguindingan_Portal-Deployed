import React, { useMemo, useState } from "react";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Dropdown,
    Empty,
    Input,
    Pagination,
    Select,
    Tag,
    Typography,
} from "antd";
import {
    BookOutlined,
    CheckCircleOutlined,
    MailOutlined,
    MoreOutlined,
    PlusOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { Breadcrumb, Layout } from "~/components";
import { useFacultyList, useStudentList } from "~/hooks";
import { PROFILE } from "~/utils/constant";
import "./UserListStyle.scss";

const { Option } = Select;
const { Title, Text } = Typography;

const getFullName = (item) =>
    [item?.fname, item?.mname ? `${item.mname.charAt(0)}.` : "", item?.lname]
        .filter(Boolean)
        .join(" ");

const getStatusColor = (status) => {
    const map = {
        Active: "green",
        Invited: "blue",
        Suspended: "red",
        Inactive: "default",
    };
    return map[status] ?? "default";
};

const getRoleVariant = (role) =>
    role === "Faculty" ? "amber" : "violet";

export default function UserListPage() {
    const [searchText, setSearchText]   = useState("");
    const [roleFilter, setRoleFilter]   = useState("All");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize]       = useState(9);

    const { data: facultyList = [] } = useFacultyList();
    const { data: studentList = [] } = useStudentList();

    const usersData = useMemo(() => {
        const facultyUsers = Array.isArray(facultyList)
            ? facultyList.map((item, index) => ({
                  id: `faculty-${item?.id ?? index}`,
                  name: getFullName(item) || "Faculty Member",
                  email: item?.email || "No email provided",
                  role: "Faculty",
                  status: "Active",
                  affiliation: "Teacher",
                  image: item?.image || null,
              }))
            : [];

        const studentUsers = Array.isArray(studentList)
            ? studentList.map((item, index) => ({
                  id: `student-${item?.id ?? item?.lrn ?? index}`,
                  name: getFullName(item) || "Student",
                  email: item?.email || "No email provided",
                  role: "Student",
                  status: "Active",
                  affiliation: [item?.grade_level, item?.section].filter(Boolean).join(" · ") || "Learner",
                  image: item?.image || null,
              }))
            : [];

        return [...facultyUsers, ...studentUsers];
    }, [facultyList, studentList]);

    const filteredUsers = useMemo(() => {
        const kw = searchText.toLowerCase();
        return usersData.filter((user) => {
            const matchesSearch =
                user.name.toLowerCase().includes(kw) ||
                user.email.toLowerCase().includes(kw) ||
                user.affiliation.toLowerCase().includes(kw) ||
                user.role.toLowerCase().includes(kw);
            const matchesRole =
                roleFilter === "All" || user.role === roleFilter;
            return matchesSearch && matchesRole;
        });
    }, [roleFilter, searchText, usersData]);

    const paginatedUsers = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredUsers.slice(start, start + pageSize);
    }, [currentPage, filteredUsers, pageSize]);

    const stats = useMemo(
        () => ({
            total:    usersData.length,
            active:   usersData.filter((u) => u.status === "Active").length,
            faculty:  usersData.filter((u) => u.role === "Faculty").length,
            students: usersData.filter((u) => u.role === "Student").length,
        }),
        [usersData],
    );

    const handleSearchChange = (e) => {
        setSearchText(e.target.value);
        setCurrentPage(1);
    };

    const handleRoleChange = (value) => {
        setRoleFilter(value);
        setCurrentPage(1);
    };

    const userMenuItems = [
        { key: "view",    label: "View profile" },
        { key: "edit",    label: "Edit user" },
        { key: "suspend", label: "Suspend account", danger: true },
    ];

    return (
        <Layout breadcrumb={Breadcrumb.Faculty("Users")}>
            <div className="user-directory global-page-background app-page-board">

                {/* ── Header ── */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${stats.total} users`}
                            className="app-page-badge"
                        />
                        <Title level={2}>User Directory</Title>
                        <Text>
                            Manage member access, roles, and account activity
                            — faculty and students in one shared directory.
                        </Text>
                    </div>

                    <div className="app-page-tools">
                        <Button icon={<MailOutlined />}>
                            Send Invite
                        </Button>
                        <Button type="primary" icon={<PlusOutlined />}>
                            Add User
                        </Button>
                    </div>
                </div>

                {/* ── Stats ── */}
                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <TeamOutlined />
                        <div>
                            <strong>{stats.total}</strong>
                            <span>Total Users</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <CheckCircleOutlined />
                        <div>
                            <strong>{stats.active}</strong>
                            <span>Active</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--amber">
                        <UserOutlined />
                        <div>
                            <strong>{stats.faculty}</strong>
                            <span>Faculty</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--violet">
                        <BookOutlined />
                        <div>
                            <strong>{stats.students}</strong>
                            <span>Students</span>
                        </div>
                    </div>
                </div>

                {/* ── User List Card ── */}
                <Card
                    className="user-directory-card"
                    title="User Management"
                    extra={
                        <Text className="user-directory-card__count">
                            {filteredUsers.length} user
                            {filteredUsers.length !== 1 ? "s" : ""}
                        </Text>
                    }
                >
                    {/* Toolbar */}
                    <div className="user-directory__toolbar">
                        <Input
                            allowClear
                            size="large"
                            placeholder="Search by name, email, section, role…"
                            prefix={<SearchOutlined />}
                            value={searchText}
                            onChange={handleSearchChange}
                            className="user-directory__search"
                        />

                        <div className="user-directory__toolbar-actions">
                            <Select
                                size="large"
                                value={roleFilter}
                                onChange={handleRoleChange}
                                className="user-directory__filter"
                            >
                                <Option value="All">All Types</Option>
                                <Option value="Faculty">Faculty</Option>
                                <Option value="Student">Student</Option>
                            </Select>
                            <Button>Export</Button>
                        </div>
                    </div>

                    {/* Meta bar */}
                    <div className="user-directory__meta">
                        <Text className="user-directory__meta-text">
                            Showing {paginatedUsers.length} of{" "}
                            {filteredUsers.length} user
                            {filteredUsers.length !== 1 ? "s" : ""}
                        </Text>
                        <Text className="user-directory__meta-text">
                            Sorted by recent activity
                        </Text>
                    </div>

                    {/* User rows */}
                    {paginatedUsers.length ? (
                        <>
                            <div className="user-directory__list">
                                {paginatedUsers.map((user) => (
                                    <div
                                        className="user-row"
                                        key={user.id}
                                    >
                                        <Avatar
                                            size={46}
                                            className={`user-row__avatar user-row__avatar--${getRoleVariant(user.role)}`}
                                            src={
                                                user.image
                                                    ? `${PROFILE}${user.image}`
                                                    : undefined
                                            }
                                            icon={<UserOutlined />}
                                        />

                                        <div className="user-row__body">
                                            <div className="user-row__top">
                                                <Text className="user-row__name">
                                                    {user.name}
                                                </Text>
                                                <Text className="user-row__email">
                                                    {user.email}
                                                </Text>
                                            </div>

                                            <div className="user-row__meta">
                                                <span>
                                                    <TeamOutlined />
                                                    {user.affiliation}
                                                </span>
                                                <span>
                                                    <UserOutlined />
                                                    {user.role}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="user-row__aside">
                                            <Tag
                                                color={getStatusColor(user.status)}
                                                bordered={false}
                                                className="user-row__status"
                                            >
                                                {user.status}
                                            </Tag>
                                            <Dropdown
                                                menu={{ items: userMenuItems }}
                                                trigger={["click"]}
                                                placement="bottomRight"
                                            >
                                                <Button
                                                    type="text"
                                                    className="user-row__more-btn"
                                                    icon={<MoreOutlined />}
                                                />
                                            </Dropdown>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="user-directory__pagination">
                                <Pagination
                                    current={currentPage}
                                    pageSize={pageSize}
                                    total={filteredUsers.length}
                                    onChange={(page, size) => {
                                        setCurrentPage(page);
                                        setPageSize(size);
                                    }}
                                    showSizeChanger
                                    pageSizeOptions={["9", "18", "36"]}
                                    showTotal={(total, range) =>
                                        `${range[0]}–${range[1]} of ${total} users`
                                    }
                                />
                            </div>
                        </>
                    ) : (
                        <Empty
                            description="No users found for the selected filters."
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                        />
                    )}
                </Card>
            </div>
        </Layout>
    );
}
