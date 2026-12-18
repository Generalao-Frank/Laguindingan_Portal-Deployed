import React from "react";
import { Alert, Form, Input, Typography } from "antd";
import {
    EyeInvisibleOutlined,
    EyeTwoTone,
    LockOutlined,
    MailOutlined,
} from "@ant-design/icons";
import shallow from "zustand/shallow";
import { useLoginStore } from "~/states/loginState";
import { Button } from "./index";
import { VERSION } from "~/utils/constant";
import { SCHOOL, SCHOOL_LOGO } from "~/utils/school";
import "./FormLogin.scss";

const { Title, Text } = Typography;

const Formlogin = () => {
    const [error, isSubmit, submitForm] = useLoginStore(
        (state) => [state.error, state.isSubmit, state.checkLogin],
        shallow,
    );

    return (
        <section className="login">
            <div className="login__card">
                <header className="login__head">
                    <img
                        className="login__logo"
                        src={SCHOOL_LOGO}
                        alt={SCHOOL.name}
                    />
                    <Title level={4} className="login__school">
                        {SCHOOL.name}
                    </Title>
                    <Text className="login__tagline">{SCHOOL.tagline}</Text>
                </header>

                <div className="login__body">
                    <Title level={5} className="login__heading">
                        Sign in
                    </Title>
                    <Text type="secondary" className="login__sub">
                        Use the account issued by the school.
                    </Text>

                    {error && (
                        <Alert
                            className="login__error"
                            type="error"
                            showIcon
                            message={error}
                        />
                    )}

                    <Form
                        name="login"
                        onFinish={submitForm}
                        layout="vertical"
                        size="large"
                        className="login__form"
                        requiredMark={false}
                    >
                        <Form.Item
                            name="email"
                            label="Email"
                            rules={[
                                {
                                    required: true,
                                    message: "Enter your email address.",
                                },
                                {
                                    type: "email",
                                    message: "Enter a valid email address.",
                                },
                            ]}
                        >
                            <Input
                                prefix={<MailOutlined />}
                                placeholder="name@school.edu.ph"
                                autoComplete="username"
                            />
                        </Form.Item>

                        <Form.Item
                            name="password"
                            label="Password"
                            rules={[
                                {
                                    required: true,
                                    message: "Enter your password.",
                                },
                            ]}
                        >
                            <Input.Password
                                prefix={<LockOutlined />}
                                placeholder="Password"
                                autoComplete="current-password"
                                iconRender={(visible) =>
                                    visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
                                }
                            />
                        </Form.Item>

                        <Form.Item className="login__submit-wrap">
                            <Button
                                type="primary"
                                htmlType="submit"
                                loading={isSubmit}
                                label={isSubmit ? "Signing in..." : "Sign in"}
                                className="login__submit"
                            />
                        </Form.Item>
                    </Form>

                    <p className="login__help">
                        Forgot your password? Ask the school administrator to
                        reset it.
                    </p>
                </div>

                <footer className="login__foot">
                    <span>
                        Est. {SCHOOL.established} · {SCHOOL.initials} Learning
                        Management System
                    </span>
                    <span>{VERSION}</span>
                </footer>
            </div>
        </section>
    );
};

export default Formlogin;
