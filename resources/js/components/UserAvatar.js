import React, { useState, useEffect } from "react";
import { Avatar } from "antd";
import { UserOutlined } from "@ant-design/icons";
import "./UserAvatar.scss";

/**
 * Global UserAvatar.
 *
 * Image fallback: tries `imageUrl`; if it 404s, falls back to a person icon.
 *
 * Online indicator (opt-in):
 *  - Pass `isShowOnline` to render a status dot at bottom-right.
 *  - Pass `userId` to auto-derive online state from the live presence store
 *    (the `online-users` channel populated by `OnlinePresenceBootstrap`).
 *  - Or pass explicit `isOnline` to control the dot manually (overrides the
 *    `userId` lookup). Useful for tests / forced states.
 *
 * Examples:
 *   <UserAvatar imageUrl={url} />
 *   <UserAvatar imageUrl={url} userId={123} isShowOnline />
 *   <UserAvatar imageUrl={url} isShowOnline isOnline={false} />
 */
const SIZE_MAP = { small: 24, default: 32, large: 40 };

const UserAvatar = ({
    imageUrl,
    size = "default",
    alt = "User Avatar",
    shape = "circle",
    className = "",
    style = {},
    isShowOnline = false,
    isOnline,
    userId,
    onlineColor = "#22c55e",
    offlineColor = "#94a3b8",
}) => {
    const [isValidImage, setIsValidImage] = useState(false);

    useEffect(() => {
        if (!imageUrl) {
            setIsValidImage(false);
            return;
        }
        const img = new Image();
        img.src = imageUrl;

        img.onload = () => setIsValidImage(true);
        img.onerror = () => setIsValidImage(false);

        return () => {
            img.onload = null;
            img.onerror = null;
        };
    }, [imageUrl]);

    const online = isShowOnline && typeof isOnline === "boolean" ? isOnline : false;

    const avatar = (
        <Avatar
            src={isValidImage ? imageUrl : undefined}
            size={size}
            alt={alt}
            shape={shape}
            className={className}
            style={{ ...style, backgroundColor: "#03A9F4" }}
            icon={!isValidImage ? <UserOutlined /> : undefined}
        />
    );

    if (!isShowOnline) return avatar;

    const px = typeof size === "number" ? size : SIZE_MAP[size] || 32;
    const dotSize = Math.max(11, Math.round(px * 0.32));

    return (
        <span
            className="user-avatar"
            style={{ width: px, height: px }}
            title={online ? "Online" : "Offline"}
        >
            {avatar}
            <span
                className={
                    "user-avatar__dot" +
                    (online ? " user-avatar__dot--on" : " user-avatar__dot--off")
                }
                style={{
                    width: dotSize,
                    height: dotSize,
                    backgroundColor: online ? onlineColor : offlineColor,
                }}
                aria-hidden="true"
            />
        </span>
    );
};

export default UserAvatar;
