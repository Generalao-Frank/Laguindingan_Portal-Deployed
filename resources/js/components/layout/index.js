import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Avatar,
    Drawer,
    Dropdown,
    Grid,
    Layout,
    Typography,
} from "antd";
import {
    LogoutOutlined,
    MenuOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import secureLocalStorage from "react-secure-storage";

import SidebarMenuContent from "./SidebarMenuContent";
import StudentShell from "~/pages/student/StudentShell";
import { ProfileDrawer } from "~/pages/shared/profile";
import useProfile from "~/hooks/useProfile";
import useClassroomStore from "~/states/classroomState";
import { PROFILE } from "~/utils/constant";
import { SCHOOL, SCHOOL_LOGO } from "~/utils/school";
import { getStorage } from "~/utils/helper";
import "~/assets/scss/AppShell.scss";

const { Header, Sider, Content } = Layout;
const { useBreakpoint } = Grid;
const { Text } = Typography;

const SIDEBAR_COLLAPSED_KEY = "lcs_sidebar_collapsed";

const ROLE_LABEL = {
    admin: "Administrator",
    faculty: "Teacher",
    student: "Learner",
};

const initials = (name) =>
    (name || "")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("") || "?";

export default function AppShell({ children, breadcrumb }) {
    const history = useHistory();
    const screens = useBreakpoint();
    const isMobile = !screens.lg;

    const { data: profile } = useProfile();
    const { logoutAction } = useClassroomStore();

    const [collapsed, setCollapsed] = useState(
        () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1",
    );
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);

    useEffect(() => {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
    }, [collapsed]);

    useEffect(() => {
        if (!isMobile) setMobileNavOpen(false);
    }, [isMobile]);

    const user = useMemo(
        () => ({
            name:
                [profile?.fname, profile?.lname].filter(Boolean).join(" ") ||
                profile?.name ||
                "User",
            role: ROLE_LABEL[profile?.role] || "User",
            image: profile?.image ? `${PROFILE}${profile.image}` : null,
        }),
        [profile],
    );

    const handleSignOut = useCallback(async () => {
        logoutAction().catch(() => {});
        secureLocalStorage.clear();
        window.localStorage.clear();
        window.location.replace("/login");
    }, [logoutAction]);

    const userMenu = {
        items: [
            {
                key: "profile",
                icon: <UserOutlined />,
                label: "My Profile",
                onClick: () => setProfileOpen(true),
            },
            { type: "divider" },
            {
                key: "signout",
                icon: <LogoutOutlined />,
                label: "Sign out",
                danger: true,
                onClick: handleSignOut,
            },
        ],
    };

    const role = (getStorage("userRole") || profile?.role || "").toLowerCase();
    if (role === "student") {
        return (
            <StudentShell wide>
                {breadcrumb}
                {children}
            </StudentShell>
        );
    }

    const brand = (
        <div className="app-brand" onClick={() => history.push("/")}>
            <img className="app-brand__logo" src={SCHOOL_LOGO} alt={SCHOOL.name} />
            {!collapsed && (
                <div className="app-brand__text">
                    <strong>{SCHOOL.shortName}</strong>
                    <span>{SCHOOL.tagline}</span>
                </div>
            )}
        </div>
    );

    return (
        <>
            <Layout className="app-shell">
                {!isMobile && (
                    <Sider
                        className="app-shell__sider"
                        width={248}
                        collapsedWidth={72}
                        collapsed={collapsed}
                        trigger={null}
                    >
                        {brand}
                        <SidebarMenuContent collapsed={collapsed} />
                    </Sider>
                )}

                <Layout className="app-shell__body">
                    <Header className="app-shell__header">
                        <div className="app-shell__header-left">
                            <button
                                type="button"
                                className="app-shell__icon-btn"
                                aria-label={
                                    isMobile
                                        ? "Open navigation"
                                        : collapsed
                                          ? "Expand sidebar"
                                          : "Collapse sidebar"
                                }
                                onClick={() =>
                                    isMobile
                                        ? setMobileNavOpen(true)
                                        : setCollapsed((c) => !c)
                                }
                            >
                                {isMobile ? (
                                    <MenuOutlined />
                                ) : collapsed ? (
                                    <MenuUnfoldOutlined />
                                ) : (
                                    <MenuFoldOutlined />
                                )}
                            </button>

                            {isMobile && (
                                <span className="app-shell__mobile-title">
                                    {SCHOOL.initials}
                                </span>
                            )}
                        </div>

                        <Dropdown
                            menu={userMenu}
                            trigger={["click"]}
                            placement="bottomRight"
                        >
                            <button type="button" className="app-shell__user">
                                <Avatar
                                    size={32}
                                    src={user.image}
                                    className="app-shell__avatar"
                                >
                                    {initials(user.name)}
                                </Avatar>
                                {!isMobile && (
                                    <span className="app-shell__user-text">
                                        <strong>{user.name}</strong>
                                        <Text type="secondary">{user.role}</Text>
                                    </span>
                                )}
                            </button>
                        </Dropdown>
                    </Header>

                    <Content className="app-shell__content">
                        {breadcrumb}
                        {children}
                    </Content>
                </Layout>
            </Layout>

            <Drawer
                open={mobileNavOpen}
                onClose={() => setMobileNavOpen(false)}
                placement="left"
                width={264}
                closable={false}
                rootClassName="app-shell__drawer"
                styles={{ body: { padding: 0 } }}
            >
                {brand}
                <div onClick={() => setMobileNavOpen(false)}>
                    <SidebarMenuContent collapsed={false} />
                </div>
            </Drawer>

            <ProfileDrawer
                open={profileOpen}
                onClose={() => setProfileOpen(false)}
            />
        </>
    );
}
