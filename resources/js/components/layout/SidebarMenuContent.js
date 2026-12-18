import React, { useMemo } from "react";
import { Menu } from "antd";
import { useHistory, useLocation } from "react-router-dom";
import {
    DashboardOutlined,
    FileTextOutlined,
    FolderOpenOutlined,
    QuestionCircleOutlined,
    FileUnknownOutlined,
    TeamOutlined,
    IdcardOutlined,
    MessageOutlined,
    CalendarOutlined,
    BankOutlined,
    ClusterOutlined,
    SolutionOutlined,
    SettingOutlined,
    GroupOutlined,
    BookOutlined,
    BarChartOutlined,
    FileProtectOutlined,
    SafetyCertificateOutlined,
    FileDoneOutlined,
    AlertOutlined,
} from "@ant-design/icons";
import useProfile from "~/hooks/useProfile";
import { getStorage } from "~/utils/helper";

const MENU_ADMIN = [
    {
        key: "/admin-dashboard",
        label: "Dashboard",
        icon: <DashboardOutlined className="menu-icon" />,
    },
    {
        key: "/admin-schoolyear",
        label: "School Year",
        icon: <CalendarOutlined className="menu-icon" />,
    },
    {
        key: "/admin-faculties",
        label: "Teachers",
        icon: <TeamOutlined className="menu-icon" />,
    },
    {
        key: "/admin-students",
        label: "Learners",
        icon: <TeamOutlined className="menu-icon" />,
    },
    {
        key: "/admin-subjects",
        label: "Subjects",
        icon: <SolutionOutlined className="menu-icon" />,
    },
    {
        key: "/admin-grade-approval",
        label: "Grade Approval",
        icon: <FileDoneOutlined className="menu-icon" />,
    },
    {
        key: "/admin-settings",
        label: "Settings",
        icon: <SettingOutlined className="menu-icon" />,
    },
];

const MENU_STUDENT = [
    {
        key: "/student-dashboard",
        label: "Home",
        icon: <DashboardOutlined className="menu-icon" />,
    },
    {
        key: "/classroom",
        label: "Classroom",
        icon: <GroupOutlined className="menu-icon" />,
        // selectedKey logic also matches /classroom-details
    },
    {
        key: "/student-todos",
        label: "To-dos",
        icon: <FileDoneOutlined className="menu-icon" />,
    },
    {
        key: "/archive",
        label: "Archive",
        icon: <FolderOpenOutlined className="menu-icon" />,
    },
    {
        key: "/academic-records",
        label: "Academic Records",
        icon: <FileTextOutlined className="menu-icon" />,
    },
];

// Default (faculty / unknown roles) — keeps the original menu.
const MENU_DEFAULT = [
    { key: "/classroom",  icon: <FileTextOutlined />,         label: "Classroom" },
    { key: "/subjects",   icon: <BookOutlined />,             label: "Subjects" },
    { key: "/archive",    icon: <FolderOpenOutlined />,       label: "Archive" },
    { key: "/questions",  icon: <QuestionCircleOutlined />,   label: "Questions" },
    { key: "/quizzes",    icon: <FileUnknownOutlined />,      label: "Quizzes" },
    // { key: "/users",      icon: <TeamOutlined />,             label: "Users" },
    { key: "/students",   icon: <IdcardOutlined />,           label: "Students" },
    // { key: "/chat",       icon: <MessageOutlined />,           label: "Chat" },
    // { key: "/react-memo",    icon: <MessageOutlined />,           label: "ReactJS Memo" },
];

const getMenuForRole = (role) => {
    switch ((role || "").toLowerCase()) {
        case "admin":
            return MENU_ADMIN;
        case "student":
            return MENU_STUDENT;
        default:
            return MENU_DEFAULT;
    }
};

export default function SidebarMenuContent({
    collapsed = false,
    showAppTitle = false,
}) {
    const history = useHistory();
    const location = useLocation();
    const { data: profileData } = useProfile();

    const role = getStorage("userRole") || profileData?.role || "user";

    const menuItems = useMemo(() => getMenuForRole(role), [role]);

    const selectedKey = useMemo(() => {
        const { pathname } = location;

        if (pathname.startsWith("/classroom-details")) {
            return "/classroom";
        }

        const matchedItem = menuItems.find(
            (item) =>
                pathname === item.key || pathname.startsWith(`${item.key}/`),
        );

        return matchedItem?.key || "";
    }, [location, menuItems]);

    return (
        <>
            <Menu
                mode="inline"
                inlineCollapsed={collapsed}
                selectedKeys={selectedKey ? [selectedKey] : []}
                className="app-menu"
                items={menuItems}
                onClick={({ key }) => history.push(key)}
            />
        </>
    );
}
