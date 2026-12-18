import React, { useCallback, useEffect, useRef, useState } from "react";
import { Button, Modal, Typography, message } from "antd";
import {
    CloudDownloadOutlined,
    MobileOutlined,
    PlusSquareOutlined,
    ShareAltOutlined,
    ThunderboltOutlined,
    WifiOutlined,
} from "@ant-design/icons";

import { SCHOOL_LOGO } from "~/utils/school";
import "./StudentInstallPrompt.scss";

const { Title, Text } = Typography;

const SNOOZE_KEY = "lcs_pwa_install_snooze";
const INSTALLED_KEY = "lcs_pwa_installed";
const SNOOZE_DAYS = 7;

const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true;

const isIos = () =>
    /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
    (/macintosh/i.test(window.navigator.userAgent) &&
        window.navigator.maxTouchPoints > 1);

const isSnoozed = () => {
    const until = Number(localStorage.getItem(SNOOZE_KEY) || 0);
    return until > Date.now();
};

const BENEFITS = [
    {
        icon: <MobileOutlined />,
        title: "Feels like a real app",
        text: "Opens full screen from its own icon — no browser bars.",
    },
    {
        icon: <ThunderboltOutlined />,
        title: "Faster to open",
        text: "Jump straight to your classes, to-dos, and grades in one tap.",
    },
    {
        icon: <WifiOutlined />,
        title: "Works on weak internet",
        text: "Recently opened pages still load while your connection is slow.",
    },
];

export default function StudentInstallPrompt() {
    const [open, setOpen] = useState(false);
    const [canPrompt, setCanPrompt] = useState(false);
    const deferredPrompt = useRef(null);

    useEffect(() => {
        if (isStandalone() || localStorage.getItem(INSTALLED_KEY)) return;

        let opened = false;
        const timers = [];

        const openOnce = () => {
            if (opened || isSnoozed()) return;
            opened = true;
            timers.push(setTimeout(() => setOpen(true), 1500));
        };

        const onBeforeInstall = (event) => {
            event.preventDefault();
            deferredPrompt.current = event;
            setCanPrompt(true);
            openOnce();
        };

        const onInstalled = () => {
            localStorage.setItem(INSTALLED_KEY, "1");
            deferredPrompt.current = null;
            setOpen(false);
            message.success("App installed! Find it on your home screen. 🎉");
        };

        window.addEventListener("beforeinstallprompt", onBeforeInstall);
        window.addEventListener("appinstalled", onInstalled);

        if (isIos()) openOnce();

        return () => {
            window.removeEventListener("beforeinstallprompt", onBeforeInstall);
            window.removeEventListener("appinstalled", onInstalled);
            timers.forEach(clearTimeout);
        };
    }, []);

    const snooze = useCallback(() => {
        localStorage.setItem(
            SNOOZE_KEY,
            String(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000),
        );
        setOpen(false);
    }, []);

    const install = useCallback(async () => {
        const prompt = deferredPrompt.current;
        if (!prompt) return;
        prompt.prompt();
        const choice = await prompt.userChoice.catch(() => null);
        deferredPrompt.current = null;
        setCanPrompt(false);
        if (choice?.outcome === "accepted") {
            setOpen(false);
        } else {
            snooze();
        }
    }, [snooze]);

    const ios = isIos();

    return (
        <Modal
            open={open}
            onCancel={snooze}
            footer={null}
            centered
            width={400}
            className="pwa-install-modal"
        >
            <div className="pwa-install">
                <div className="pwa-install__hero">
                    <img src={SCHOOL_LOGO} alt="LCS" />
                    <Title level={4}>Install the LCS Portal app</Title>
                    <Text type="secondary">
                        Add the learner portal to your home screen — it&apos;s
                        free, takes seconds, and uses almost no storage.
                    </Text>
                </div>

                <div className="pwa-install__benefits">
                    {BENEFITS.map((benefit) => (
                        <div
                            className="pwa-install__benefit"
                            key={benefit.title}
                        >
                            <span className="pwa-install__benefit-icon">
                                {benefit.icon}
                            </span>
                            <div>
                                <strong>{benefit.title}</strong>
                                <span>{benefit.text}</span>
                            </div>
                        </div>
                    ))}
                </div>

                {ios && !canPrompt ? (
                    <div className="pwa-install__steps">
                        <Text strong>How to install on iPhone/iPad:</Text>
                        <ol>
                            <li>
                                Tap the <ShareAltOutlined /> <b>Share</b>{" "}
                                button in Safari&apos;s toolbar.
                            </li>
                            <li>
                                Scroll down and tap <PlusSquareOutlined />{" "}
                                <b>Add to Home Screen</b>.
                            </li>
                            <li>
                                Tap <b>Add</b> — the LCS icon appears on your
                                home screen.
                            </li>
                        </ol>
                    </div>
                ) : (
                    <div className="pwa-install__steps">
                        <Text strong>How it works:</Text>
                        <ol>
                            <li>
                                Tap <b>Install App</b> below.
                            </li>
                            <li>
                                Confirm on the popup your browser shows.
                            </li>
                            <li>
                                Open the portal anytime from the LCS icon on
                                your home screen.
                            </li>
                        </ol>
                    </div>
                )}

                <div className="pwa-install__actions">
                    {canPrompt && (
                        <Button
                            type="primary"
                            size="large"
                            block
                            icon={<CloudDownloadOutlined />}
                            onClick={install}
                        >
                            Install App
                        </Button>
                    )}
                    <Button type="text" block onClick={snooze}>
                        Maybe later
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
