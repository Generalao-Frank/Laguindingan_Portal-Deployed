import React, { useEffect, useState } from "react";
import { SCHOOL } from "~/utils/school";
import { Progress, Spin, Typography } from "antd";
import {
    LoadingOutlined,
    SafetyCertificateOutlined,
} from "@ant-design/icons";
import { getStorage } from "../../utils/helper";
import { SCHOOL_LOGO } from "~/utils/school";
import "./MainPage.scss";

const { Title, Text } = Typography;

const loadingTips = [
    "Organizing student records and class data...",
    "Preparing your grading workspace...",
    "Syncing academic insights and updates...",
    "Finalizing your dashboard experience...",
];

const redirectPaths = {
    admin: "/admin-dashboard",
    student: "/student-dashboard",
    faculty: "/classroom",
    teacher: "/classroom",
    instructor: "/classroom",
};

const roleGreetings = {
    admin: "Preparing your academic overview.",
    student: "Opening your learner portal.",
    faculty: "Setting up your grading dashboard.",
    teacher: "Preparing your teaching workspace.",
    instructor: "Loading your course overview.",
};

const MainPage = () => {
    const [loadingProgress, setLoadingProgress] = useState(18);
    const [currentTip, setCurrentTip] = useState(0);

    useEffect(() => {
        const progressInterval = setInterval(() => {
            setLoadingProgress((prev) => {
                if (prev >= 96) {
                    return 96;
                }

                const increment = Math.max(3, (100 - prev) * 0.12);
                return Math.min(prev + increment, 96);
            });
        }, 380);

        const tipInterval = setInterval(() => {
            setCurrentTip((prev) => (prev + 1) % loadingTips.length);
        }, 2200);

        const redirectTimer = setTimeout(() => {
            const userRole = getStorage("userRole");

            setLoadingProgress(100);
            window.location.href = redirectPaths[userRole] || "/login";
        }, 3600);

        return () => {
            clearInterval(progressInterval);
            clearInterval(tipInterval);
            clearTimeout(redirectTimer);
        };
    }, []);

    const userRole = getStorage("userRole");
    const greeting =
        roleGreetings[userRole] ||
        `Preparing your ${SCHOOL.initials} workspace.`;

    return (
        <div className="main-loading">
            <div className="main-loading__card">
                <div className="main-loading__hero">
                    <div className="main-loading__logo">
                        <img src={SCHOOL_LOGO} alt={SCHOOL.name} />
                    </div>
                    <span className="main-loading__kicker">
                        {SCHOOL.initials} Portal
                    </span>
                    <Title level={4} className="main-loading__title">
                        {SCHOOL.name}
                    </Title>
                    <Text className="main-loading__greeting">{greeting}</Text>
                </div>

                <div className="main-loading__status">
                    <div className="main-loading__tip">
                        <Spin
                            indicator={
                                <LoadingOutlined
                                    spin
                                    className="main-loading__spinner"
                                />
                            }
                        />
                        <Text>{loadingTips[currentTip]}</Text>
                    </div>

                    <Progress
                        percent={Math.round(loadingProgress)}
                        showInfo={false}
                        strokeColor={{ from: "#2e3192", to: "#4a4fc4" }}
                        trailColor="#e8ebfb"
                        strokeWidth={8}
                    />
                    <div className="main-loading__meta">
                        <Text>Loading your portal</Text>
                        <Text>{Math.round(loadingProgress)}%</Text>
                    </div>
                </div>

                <div className="main-loading__footer">
                    <SafetyCertificateOutlined />
                    <Text>Securely connecting to the school portal.</Text>
                </div>
            </div>
        </div>
    );
};

export default React.memo(MainPage);
