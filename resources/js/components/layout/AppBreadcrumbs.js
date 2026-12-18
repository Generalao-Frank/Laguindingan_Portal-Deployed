import React, { useMemo } from "react";
import { Breadcrumb } from "antd";
import { HomeOutlined } from "@ant-design/icons";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "react-query";
import axiosConfig from "~/utils/axiosConfig";
import { getStorage } from "~/utils/helper";

// Friendly labels for known path segments. Anything not listed falls back to a
// title-cased version of the segment, so new routes still render sensibly.
const ROUTE_LABELS = {
    dashboard: "Dashboard",
    "admin-dashboard": "Dashboard",
    classroom: "Classrooms",
    "classroom-details": "Classroom",
    archive: "Archived Classes",
    questions: "Question Bank",
    quizzes: "Quizzes",
    "create-quiz": "Create Quiz",
    "document-viewer": "Document Viewer",
    "document-viewer-test": "Document Viewer",
    groups: "Groups",
    profile: "My Profile",
    users: "Users",
    students: "Learners",
    submission: "Submission",
    "admin-schoolyear": "School Year",
    "admin-students": "Learners",
    "admin-faculties": "Teachers",
    "admin-settings": "Settings",
    "admin-subjects": "Subjects",
    admin: "Admin",
    employees: "Employees",
    attendance: "Attendance",
};

// Where the "Home" crumb points, per role.
const HOME_ROUTE = {
    admin: "/admin-dashboard",
    faculty: "/classroom",
    student: "/classroom",
};

const toTitle = (value = "") =>
    String(value)
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());

// Treat numeric ids and long hash/uuid-like slugs as id segments (skipped/resolved).
const isIdSegment = (seg) =>
    /^\d+$/.test(seg) || /^[0-9a-f]{16,}$/i.test(seg) || /^[0-9a-f-]{32,}$/i.test(seg);

const AppBreadcrumbs = () => {
    const { pathname } = useLocation();
    const role = getStorage("userRole");

    const segments = useMemo(
        () => pathname.split("/").filter(Boolean),
        [pathname],
    );

    // Resolve the classroom id for `classroom-details/:id` (and the
    // `classroom-details/submission/:id` variant) so we can show its name.
    const classroomId = useMemo(() => {
        const i = segments.indexOf("classroom-details");
        if (i === -1) return null;
        const next = segments[i + 1];
        if (!next || next === "submission") return null;
        return next;
    }, [segments]);

    const { data: classroom } = useQuery(
        ["classroom-settings", classroomId],
        async () => {
            const { data } = await axiosConfig.get(
                `faculties/classroom-settings/${classroomId}`,
            );
            return data || null;
        },
        { enabled: !!classroomId, keepPreviousData: true, staleTime: 60000 },
    );

    const classroomName =
        classroom?.class_name ||
        classroom?.subject?.subject_name ||
        "Classroom";

    const items = useMemo(() => {
        const homeRoute = HOME_ROUTE[role] || "/classroom";
        const crumbs = [
            {
                title: (
                    <Link to={homeRoute}>
                        <HomeOutlined /> Home
                    </Link>
                ),
            },
        ];

        if (segments.length === 0) return crumbs;

        // Classroom detail routes always carry the clickable "Classrooms"
        // listing as the second level, e.g.
        //   classroom-details/:id            => Home / Classrooms / <Classroom Name>
        //   classroom-details/submission/:id => Home / Classrooms / Submission
        if (segments[0] === "classroom-details") {
            const isSubmission = segments[1] === "submission";

            crumbs.push({
                title: <Link to="/classroom">Classrooms</Link>,
            });
            crumbs.push({
                title: isSubmission ? "Submission" : classroomName,
            });
            return crumbs;
        }

        // Generic routes: map each non-id segment, linking all but the last.
        let accPath = "";
        segments.forEach((seg, idx) => {
            accPath += `/${seg}`;
            if (isIdSegment(seg)) return;

            const label = ROUTE_LABELS[seg] || toTitle(seg);
            const isLast = idx === segments.length - 1;

            crumbs.push({
                title: isLast ? (
                    label
                ) : (
                    <Link to={accPath}>{label}</Link>
                ),
            });
        });

        return crumbs;
    }, [segments, role, classroomName]);

    // Nothing meaningful to show beyond Home (e.g. the landing page).
    if (items.length <= 1) return null;

    return <Breadcrumb className="app-breadcrumbs" items={items} />;
};

export default AppBreadcrumbs;
