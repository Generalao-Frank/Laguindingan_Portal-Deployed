import "antd-css-utilities/utility.min.css";
import { ConfigProvider, theme as antdTheme, Grid } from "antd";
import React from "react";
import ReactDOM from "react-dom";
import { QueryClient, QueryClientProvider } from "react-query";
//import "../css/app.css";
import { BrowserRouter as Router, Route, Switch, useLocation } from "react-router-dom";
// import "./assets/scss/app.scss";
// import "./assets/styles/main.css";
// import "./assets/styles/responsive.css";
import "~/assets/scss/AppPortal.scss";
import NoLayout from "./components/NoLayout";
import GlobalEmpty from "./components/shared/GlobalEmpty";
import Pages404 from "./pages/ErrorPages/Pages404";
import { useLoader } from "./components/shared/Loader";
import { PipContainer } from "react-ui-pip";

import {
    adminRoutes,
    authRoutes,
    noLayoutRoutes,
    facultyRoutes,
    studentRoutes,
} from "./routes";

const NonAuthmiddleware = ({
    component: Component,
    layout: Layout,
    ...rest
}) => (
    <Route
        {...rest}
        render={(props) => {
            const LayoutToUse = Layout || NoLayout; // Default to NoLayout if no layout is provided
            return (
                <LayoutToUse>
                    <Component {...props} />
                </LayoutToUse>
            );
        }}
    />
);

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            refetchOnMount: false,
            refetchOnReconnect: false,
            retry: false,
            staleTime: 5 * 60 * 1000,
        },
    },
});

const LCS_THEME = {
    algorithm: antdTheme.defaultAlgorithm,
    token: {
        colorPrimary: "#2e3192",
        colorInfo: "#2e3192",
        colorSuccess: "#16a34a",
        colorWarning: "#d97706",
        colorError: "#ed1c24",
        colorLink: "#2e3192",
        colorTextBase: "#1a1d2e",
        colorText: "#374151",
        colorTextSecondary: "#6b7280",
        colorTextTertiary: "#9ca3af",
        colorBgBase: "#ffffff",
        colorBgLayout: "#f4f5f9",
        colorBgContainer: "#ffffff",
        colorBgElevated: "#ffffff",
        colorBorder: "#d5d8e0",
        colorBorderSecondary: "#e5e7eb",
        borderRadius: 8,
        borderRadiusLG: 10,
        fontSize: 14,
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)",
        boxShadowSecondary: "0 1px 2px rgba(15, 23, 42, 0.06)",
    },
    components: {
        Button: {
            borderRadius: 8,
            controlHeight: 38,
            controlHeightLG: 44,
            fontWeight: 600,
            primaryShadow: "none",
            defaultShadow: "none",
        },
        Input: { borderRadius: 8, controlHeight: 38, controlHeightLG: 44 },
        InputNumber: { borderRadius: 8, controlHeight: 38 },
        Select: { borderRadius: 8, controlHeight: 38 },
        DatePicker: { borderRadius: 8, controlHeight: 38 },
        Card: { borderRadiusLG: 10, boxShadowTertiary: "none" },
        Table: { headerBg: "#f4f5f9", headerColor: "#1a1d2e", borderRadiusLG: 10 },
        Menu: { itemBorderRadius: 8 },
        Tabs: { inkBarColor: "#2e3192", itemSelectedColor: "#2e3192" },
        Modal: { borderRadiusLG: 12 },
        Drawer: { borderRadiusLG: 12 },
    },
};

function Main() {
    useLoader();
    const screens = Grid.useBreakpoint();
    const isMobile = !screens.md;

    return (
        <QueryClientProvider client={queryClient}>
            <ConfigProvider
                theme={LCS_THEME}
                renderEmpty={() => <GlobalEmpty />}
            >
                <Router>
                    <Switch>
                        {/* Auth Routes */}
                        {authRoutes.map((route, idx) => (
                            <NonAuthmiddleware
                                path={route.path}
                                layout={route.layout || NoLayout} // Apply layout dynamically
                                component={route.component}
                                key={idx}
                                exact
                            />
                        ))}

                        {/* Admin Routes */}
                        {adminRoutes.map((route, idx) => (
                            <NonAuthmiddleware
                                path={route.path}
                                layout={route.layout}
                                component={route.component}
                                key={idx}
                                exact
                            />
                        ))}

                        {/* Faculty Routes */}
                        {facultyRoutes.map((route, idx) => (
                            <NonAuthmiddleware
                                path={route.path}
                                layout={route.layout || NoLayout}
                                component={route.component}
                                key={idx}
                                exact
                            />
                        ))}

                        {/* Student Routes */}
                        {studentRoutes.map((route, idx) => (
                            <NonAuthmiddleware
                                path={route.path}
                                layout={route.layout || NoLayout}
                                component={route.component}
                                key={idx}
                                exact
                            />
                        ))}

                        {/* Routes with no layout */}
                        {noLayoutRoutes.map((route, idx) => (
                            <NonAuthmiddleware
                                path={route.path}
                                layout={route.layout || NoLayout}
                                component={route.component}
                                key={idx}
                                exact
                            />
                        ))}

                        {/* Catch-all 404 Page */}
                        <Route component={Pages404} />
                    </Switch>
                </Router>
                <PipContainer />
            </ConfigProvider>
        </QueryClientProvider>
    );
}

export default Main;

if (document.getElementById("app")) {
    ReactDOM.render(<Main />, document.getElementById("app"));
}
