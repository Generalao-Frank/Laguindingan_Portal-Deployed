import React from "react";
import { Empty, Typography } from "antd";
import { InboxOutlined } from "@ant-design/icons";

const { Text } = Typography;

export default function GlobalEmpty({
    description = "Empty",
    detail = null,
    image,
    icon,
    action = null,
    size = "md",
    compact = false,
    animated = true,
    className = "",
    ...props
}) {
    const modifiers = [
        size !== "md" && `app-empty--${size}`,
        compact && "app-empty--compact",
        animated && "app-empty--animated",
    ].filter(Boolean);

    return (
        <Empty
            {...props}
            className={["app-empty", ...modifiers, className]
                .filter(Boolean)
                .join(" ")}
            image={
                image || (
                    <div className="app-empty__art">
                        <div className="app-empty__orb app-empty__orb--one" />
                        <div className="app-empty__orb app-empty__orb--two" />
                        <div className="app-empty__icon-wrap">
                            {icon || (
                                <InboxOutlined className="app-empty__icon" />
                            )}
                        </div>
                    </div>
                )
            }
            description={
                <span className="app-empty__content">
                    <Text className="app-empty__title">{description}</Text>
                    {detail && (
                        <Text className="app-empty__detail">{detail}</Text>
                    )}
                    {action && (
                        <span className="app-empty__action">{action}</span>
                    )}
                </span>
            }
        />
    );
}
