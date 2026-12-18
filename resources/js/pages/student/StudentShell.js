import React, { useCallback, useMemo, useState } from "react";
import { Avatar, Dropdown } from "antd";
import {
    BookFilled,
    BookOutlined,
    CarryOutFilled,
    CarryOutOutlined,
    HomeFilled,
    HomeOutlined,
    LogoutOutlined,
    TrophyFilled,
    TrophyOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useHistory, useLocation } from "react-router-dom";
import secureLocalStorage from "react-secure-storage";

import { ProfileDrawer } from "~/pages/shared/profile";
import StudentInstallPrompt from "./StudentInstallPrompt";
import useProfile from "~/hooks/useProfile";
import useClassroomStore from "~/states/classroomState";
import { PROFILE } from "~/utils/constant";
import { SCHOOL, SCHOOL_LOGO } from "~/utils/school";
import "./StudentShell.scss";

const TABS = [
    {
        key: "/student-dashboard",
        label: "Home",
        icon: <HomeOutlined />,
        activeIcon: <HomeFilled />,
    },
    {
        key: "/classroom",
        label: "Classes",
        icon: <BookOutlined />,
        activeIcon: <BookFilled />,
    },
    {
        key: "/student-todos",
        label: "To-dos",
        icon: <CarryOutOutlined />,
        activeIcon: <CarryOutFilled />,
    },
    {
        key: "/academic-records",
        label: "Grades",
        icon: <TrophyOutlined />,
        activeIcon: <TrophyFilled />,
    },
];

const initials = (name) =>
    (name || "")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("") || "?";

export default function StudentShell({ children, title, wide = false }) {
    const history = useHistory();
    const location = useLocation();
    const { data: profile } = useProfile();
    const { logoutAction } = useClassroomStore();
    const [profileOpen, setProfileOpen] = useState(false);

    const user = useMemo(
        () => ({
            name:
                [profile?.fname, profile?.lname].filter(Boolean).join(" ") ||
                profile?.name ||
                "Learner",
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

    // ✅ ITO YUNG MENU NA LALABAS PAGKA-CLICK NG AVATAR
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

    const activeKey = useMemo(() => {
        const { pathname } = location;
        if (
            pathname.startsWith("/classroom") ||
            pathname.startsWith("/archive")
        )
            return "/classroom";
        const match = TABS.find(
            (tab) =>
                pathname === tab.key || pathname.startsWith(`${tab.key}/`),
        );
        return match?.key || "";
    }, [location]);

    return (
        <div className={`student-shell${wide ? " student-shell--wide" : ""}`}>
            <header className="student-shell__header">
                <div
                    className="student-shell__brand"
                    onClick={() => history.push("/student-dashboard")}
                    role="button"
                    tabIndex={0}
                >
                    <img src={SCHOOL_LOGO} alt={SCHOOL.name} />
                    <div className="student-shell__brand-text">
                        <strong>{SCHOOL.shortName || SCHOOL.initials}</strong>
                        <span>{title || "Learner Portal"}</span>
                    </div>
                </div>

                <Dropdown
                    menu={userMenu}
                    trigger={["click"]}
                    placement="bottomRight"
                >
                    <button type="button" className="student-shell__avatar-btn">
                        <Avatar size={36} src={user.image}>
                            {initials(user.name)}
                        </Avatar>
                    </button>
                </Dropdown>
            </header>

            <main className="student-shell__content">{children}</main>

            <nav className="student-shell__tabbar" aria-label="Main navigation">
                <div className="student-shell__tabbar-inner">
                    {TABS.map((tab) => {
                        const isActive = tab.key === activeKey;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`student-shell__tab${isActive ? " is-active" : ""}`}
                                onClick={() => history.push(tab.key)}
                                aria-current={isActive ? "page" : undefined}
                            >
                                <span className="student-shell__tab-icon">
                                    {isActive ? tab.activeIcon : tab.icon}
                                </span>
                                <span className="student-shell__tab-label">
                                    {tab.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </nav>

            <ProfileDrawer
                open={profileOpen}
                onClose={() => setProfileOpen(false)}
            />

            <StudentInstallPrompt />
        </div>
    );
}