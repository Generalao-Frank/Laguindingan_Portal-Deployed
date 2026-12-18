import React, { useState } from "react";
import { Avatar } from "antd";
import { UserOutlined } from "@ant-design/icons";

/**
 * ThemeAvatar - Global avatar component with theme support and fallback handling
 *
 * @param {Object} props
 * @param {string} props.src - Image source URL
 * @param {number} props.size - Avatar size (default: 44)
 * @param {string} props.name - User name for tooltip
 * @param {string} props.alt - Alt text
 * @param {boolean} props.showBorder - Show themed border (default: false)
 * @param {function} props.onClick - Click handler
 * @param {string} props.style - Additional styles
 * @param {string} props.className - Additional classes
 */
function ThemeAvatar({
    src,
    size = 44,
    name,
    alt,
    showBorder = false,
    onClick,
    style = {},
    className = "",
}) {
    const [imageError, setImageError] = useState(false);

    const handleImageError = () => {
        setImageError(true);
    };

    const baseStyle = {
        backgroundColor: "var(--avatar-bg, #0a66c2)",
        color: "#fff",
        fontSize: size / 2,
        cursor: onClick ? "pointer" : "default",
        ...style,
    };

    const borderStyle = showBorder
        ? {
              border: "2px solid rgba(0, 0, 0, 0.1)",
          }
        : {};

    const combinedStyle = { ...baseStyle, ...borderStyle };

    const shouldShowFallback = !src || imageError;

    return (
        <Avatar
            size={size}
            src={shouldShowFallback ? null : src}
            icon={<UserOutlined />}
            alt={alt || name || "User"}
            title={name}
            onClick={onClick}
            style={combinedStyle}
            className={`theme-avatar ${className}`}
            onError={handleImageError}
        />
    );
}

export default ThemeAvatar;
