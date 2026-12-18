import React, { useState, useEffect } from "react";
import {
    Alert,
    Badge,
    Button,
    Card,
    Col,
    Collapse,
    Drawer,
    Empty,
    Input,
    Popconfirm,
    Progress,
    Row,
    Space,
    Statistic,
    Steps,
    Switch,
    Table,
    Tabs,
    Tag,
    Timeline,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    ApartmentOutlined,
    BarChartOutlined,
    BugFilled,
    BugOutlined,
    CheckCircleFilled,
    CheckCircleOutlined,
    CloseCircleFilled,
    CloudUploadOutlined,
    ClusterOutlined,
    DeleteFilled,
    DeleteOutlined,
    DownloadOutlined,
    EyeOutlined,
    FileExcelOutlined,
    FileSearchOutlined,
    FilterOutlined,
    IdcardOutlined,
    InfoCircleOutlined,
    MailOutlined,
    QrcodeOutlined,
    ReloadOutlined,
    RocketFilled,
    SafetyCertificateOutlined,
    SearchOutlined,
    ThunderboltFilled,
    ToolOutlined,
    UserAddOutlined,
    UserOutlined,
    UserSwitchOutlined,
    WarningFilled,
} from "@ant-design/icons";

const { Text } = Typography;
const { Panel } = Collapse;
const { TabPane } = Tabs;
const { Search } = Input;

const ImportPreviewModal = ({ previewData, previewVisible, onCancel, onConfirm }) => {
    const [rows, setRows] = useState([]);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [filterStatus, setFilterStatus] = useState("all");
    const [searchText, setSearchText] = useState("");
    const [showOnlyErrors, setShowOnlyErrors] = useState(false);
    const [activeTab, setActiveTab] = useState("preview");

    useEffect(() => {
        if (previewData?.data?.rows) {
            const rowsWithKeys = previewData.data.rows.map((row) => ({
                ...row,
                key: row.row_number,
            }));
            setRows(rowsWithKeys);
            const validKeys = rowsWithKeys
                .filter((row) => row.status !== "error")
                .map((row) => row.key);
            setSelectedRowKeys(validKeys);
        }
    }, [previewData]);

    const handleRemove = (key) => {
        setRows((prev) => prev.filter((r) => r.key !== key));
        setSelectedRowKeys((prev) => prev.filter((k) => k !== key));
    };

    const handleRemoveSelected = () => {
        setRows((prev) => prev.filter((r) => !selectedRowKeys.includes(r.key)));
        setSelectedRowKeys([]);
    };

    const handleSelectAllValid = () => {
        setSelectedRowKeys(rows.filter((r) => r.status !== "error").map((r) => r.key));
    };

    const handleDeselectAll = () => setSelectedRowKeys([]);

    const filteredRows = rows.filter((row) => {
        const matchesSearch =
            searchText === "" ||
            Object.values(row).some((v) =>
                v?.toString().toLowerCase().includes(searchText.toLowerCase()),
            );
        const matchesStatus = filterStatus === "all" || row.status === filterStatus;
        const matchesErrorFilter = !showOnlyErrors || row.status === "error";
        return matchesSearch && matchesStatus && matchesErrorFilter;
    });

    const summaryStats = {
        total: rows.length,
        valid: rows.filter((r) => r.status !== "error").length,
        errors: rows.filter((r) => r.status === "error").length,
        would_create: rows.filter((r) => r.status === "would_create").length,
        would_update: rows.filter((r) => r.status === "would_update").length,
        selected: selectedRowKeys.length,
    };

    const successPercent =
        summaryStats.total > 0
            ? Math.round((summaryStats.valid / summaryStats.total) * 100)
            : 0;
    const errorPercent =
        summaryStats.total > 0
            ? Math.round((summaryStats.errors / summaryStats.total) * 100)
            : 0;

    const importSteps = [
        { title: "File Uploaded", description: "Data extracted", icon: <CloudUploadOutlined />, status: "finish" },
        {
            title: "Validation",
            description: `${summaryStats.valid} valid, ${summaryStats.errors} errors`,
            icon: <SafetyCertificateOutlined />,
            status: summaryStats.errors > 0 ? "error" : "finish",
        },
        { title: "Ready to Import", description: "Review and confirm", icon: <CheckCircleOutlined />, status: "wait" },
    ];

    const columns = [
        {
            title: <Tooltip title="Row number in the original file"><span># <InfoCircleOutlined style={{ fontSize: 12 }} /></span></Tooltip>,
            dataIndex: "row_number",
            key: "row_number",
            width: 70,
            fixed: "left",
            align: "center",
            render: (text) => <Badge count={text} style={{ backgroundColor: "#87d068" }} />,
        },
        {
            title: <span><QrcodeOutlined /> LRN</span>,
            dataIndex: "lrn",
            key: "lrn",
            width: 140,
            render: (text) => <Tag icon={<IdcardOutlined />}>{text}</Tag>,
        },
        {
            title: <span><UserOutlined /> Name</span>,
            key: "name",
            width: 180,
            render: (_, record) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{record.fname} {record.lname}</div>
                    {record.mname && <Text type="secondary" style={{ fontSize: 12 }}>{record.mname}</Text>}
                </div>
            ),
        },
        {
            title: <span><MailOutlined /> Email</span>,
            dataIndex: "email",
            key: "email",
            width: 200,
            render: (email) => (
                <Tooltip title={email}>
                    <Text code style={{ fontSize: 12 }}>{email}</Text>
                </Tooltip>
            ),
        },
        {
            title: <span><ApartmentOutlined /> Grade Level</span>,
            dataIndex: "grade_level",
            key: "grade_level",
            width: 150,
            render: (level) => level || <Text type="secondary">N/A</Text>,
        },
        {
            title: <span><SafetyCertificateOutlined /> Status</span>,
            dataIndex: "status",
            key: "status",
            width: 130,
            filters: [
                { text: "New Records", value: "would_create" },
                { text: "Updates", value: "would_update" },
                { text: "Errors", value: "error" },
            ],
            onFilter: (value, record) => record.status === value,
            render: (status) => {
                const cfg = {
                    would_create: { icon: <UserAddOutlined />, color: "green", text: "New Record", desc: "Will be created" },
                    would_update: { icon: <UserSwitchOutlined />, color: "blue", text: "Update", desc: "Will be updated" },
                    error: { icon: <BugOutlined />, color: "red", text: "Error", desc: "Contains errors" },
                }[status];
                return (
                    <Tooltip title={cfg.desc}>
                        <Tag icon={cfg.icon}>{cfg.text}</Tag>
                    </Tooltip>
                );
            },
        },
        {
            title: <span><InfoCircleOutlined /> Validation</span>,
            dataIndex: "message",
            key: "message",
            width: 200,
            render: (text, record) => (
                <Tooltip title={text}>
                    <div style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {record.status === "error" ? (
                            <Text type="danger" style={{ fontSize: 12 }}><CloseCircleFilled /> {text}</Text>
                        ) : (
                            <Text type="success" style={{ fontSize: 12 }}><CheckCircleFilled /> {text || "Valid record"}</Text>
                        )}
                    </div>
                </Tooltip>
            ),
        },
        {
            title: <span><ToolOutlined /> Actions</span>,
            key: "action",
            width: 100,
            fixed: "right",
            render: (_, record) => (
                <Space>
                    <Tooltip title="View details">
                        <Button size="small" icon={<EyeOutlined />} />
                    </Tooltip>
                    <Popconfirm
                        title="Remove this record?"
                        description="This will remove the record from the import list"
                        onConfirm={() => handleRemove(record.key)}
                        okText="Yes"
                        cancelText="No"
                    >
                        <Tooltip title="Remove record">
                            <Button danger size="small" icon={<DeleteOutlined />} disabled={record.status !== "error"} />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    const rowSelection = {
        selectedRowKeys,
        onChange: (keys) => setSelectedRowKeys(keys),
        getCheckboxProps: (record) => ({ disabled: record.status === "error" }),
        selections: [
            Table.SELECTION_ALL,
            Table.SELECTION_INVERT,
            Table.SELECTION_NONE,
            { key: "valid", text: "Select All Valid", onSelect: handleSelectAllValid },
        ],
    };

    const errorDetails = rows.filter((r) => r.status === "error");

    return (
        <Drawer
            title={
                <Space>
                    <FileExcelOutlined style={{ fontSize: 18, color: "var(--brand-400)" }} />
                    <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text-dark)" }}>
                        Import Preview
                    </span>
                    <Badge count={summaryStats.total} showZero style={{ backgroundColor: "var(--brand-400)" }} />
                    {summaryStats.errors > 0 && (
                        <Badge count={summaryStats.errors} style={{ backgroundColor: "#ff4d4f" }} />
                    )}
                </Space>
            }
            open={previewVisible}
            width={"90%"}
            rootClassName="form-drawer-root"
            onClose={onCancel}
            footer={
                <Row justify="space-between" align="middle" gutter={12}>
                    <Col>
                        <Text style={{ color: "var(--text-muted)" }}>
                            {summaryStats.selected} of {summaryStats.valid} valid records selected
                        </Text>
                    </Col>
                    <Col>
                        <Space>
                            <Button
                                danger
                                onClick={handleRemoveSelected}
                                disabled={selectedRowKeys.length === 0}
                                icon={<DeleteFilled />}
                            >
                                Remove Selected
                            </Button>
                            <Button onClick={onCancel} icon={<CloseCircleFilled />}>
                                Cancel
                            </Button>
                            <Button
                                type="primary"
                                size="large"
                                onClick={() =>
                                    onConfirm(rows.filter((r) => selectedRowKeys.includes(r.key)))
                                }
                                disabled={summaryStats.selected === 0}
                                icon={<RocketFilled />}
                            >
                                Confirm Import ({summaryStats.selected} records)
                            </Button>
                        </Space>
                    </Col>
                </Row>
            }
        >
            {/* Steps + Progress */}
            <Card className="form-drawer__section" style={{ marginBottom: 16 }}>
                <Steps current={1} items={importSteps} size="small" style={{ marginBottom: 20 }} />

                <Row gutter={[8, 8]} align="middle">
                    <Col flex="auto">
                        <Progress
                            percent={successPercent}
                            strokeColor={{ "0%": "#108ee9", "100%": "#87d068" }}
                            format={(p) => `${p}% Valid`}
                        />
                    </Col>
                    {errorPercent > 0 && (
                        <Col>
                            <Progress
                                type="circle"
                                percent={errorPercent}
                                size={56}
                                strokeColor="#ff4d4f"
                                format={(p) => `${p}%`}
                            />
                        </Col>
                    )}
                </Row>
            </Card>

            {/* Statistics */}
            <Row gutter={[8, 8]} style={{ marginBottom: 16 }}>
                {[
                    { title: "Total", value: summaryStats.total, icon: <FileExcelOutlined />, color: "var(--brand-400)", suffix: `/ ${previewData?.data?.total_rows || summaryStats.total}` },
                    { title: "Valid", value: summaryStats.valid, icon: <CheckCircleFilled />, color: "#52c41a" },
                    { title: "Errors", value: summaryStats.errors, icon: <CloseCircleFilled />, color: "#f5222d" },
                    { title: "New", value: summaryStats.would_create, icon: <UserAddOutlined />, color: "#13c2c2" },
                    { title: "Updates", value: summaryStats.would_update, icon: <UserSwitchOutlined />, color: "#722ed1" },
                    { title: "Selected", value: summaryStats.selected, icon: <CheckCircleOutlined />, color: "#fa8c16", suffix: `/ ${summaryStats.valid}` },
                ].map((stat, i) => (
                    <Col key={i} xs={12} sm={8} md={4}>
                        <Card className="form-drawer__stat" style={{ textAlign: "center", borderTop: `3px solid ${stat.color}` }} bodyStyle={{ padding: "12px 8px" }}>
                            <Statistic
                                title={
                                    <Text style={{ fontSize: 11, color: stat.color, fontWeight: 600 }}>
                                        {stat.icon} {stat.title}
                                    </Text>
                                }
                                value={stat.value}
                                valueStyle={{ color: stat.color, fontSize: 18, fontWeight: "bold" }}
                                suffix={stat.suffix}
                            />
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* Toolbar */}
            <Card className="form-drawer__section" style={{ marginBottom: 16 }}>
                <Row gutter={[16, 12]} align="middle">
                    <Col xs={24} sm={12} md={8}>
                        <Search
                            placeholder="Search records..."
                            allowClear
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            prefix={<SearchOutlined />}
                        />
                    </Col>
                    <Col xs={12} sm={6} md={4}>
                        <Switch
                            checked={showOnlyErrors}
                            onChange={setShowOnlyErrors}
                            checkedChildren="Errors Only"
                            unCheckedChildren="All Records"
                        />
                    </Col>
                    <Col xs={12} sm={6} md={4}>
                        <Button icon={<FilterOutlined />} onClick={() => { setFilterStatus("all"); setShowOnlyErrors(false); setSearchText(""); }}>
                            Clear Filters
                        </Button>
                    </Col>
                    <Col xs={24} sm={24} md={8}>
                        <Space>
                            <Text className="form-drawer__label">Quick:</Text>
                            <Button size="small" onClick={handleSelectAllValid} icon={<CheckCircleFilled />}>
                                Select Valid
                            </Button>
                            <Button size="small" onClick={handleDeselectAll} icon={<CloseCircleFilled />}>
                                Deselect All
                            </Button>
                        </Space>
                    </Col>
                </Row>
            </Card>

            {/* Main Tabs */}
            <Tabs className="form-drawer__tabs" activeKey={activeTab} onChange={setActiveTab} type="card">
                <TabPane
                    tab={
                        <span>
                            <FileSearchOutlined /> Data Preview{" "}
                            <Badge count={filteredRows.length} offset={[10, -5]} size="small" />
                        </span>
                    }
                    key="preview"
                >
                    {filteredRows.length === 0 ? (
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No records found" />
                    ) : (
                        <Table
                            rowSelection={rowSelection}
                            columns={columns}
                            dataSource={filteredRows}
                            pagination={{
                                pageSize: 10,
                                showSizeChanger: true,
                                showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} records`,
                            }}
                            scroll={{ x: 1300, y: 420 }}
                            rowClassName={(record) =>
                                record.status === "error"
                                    ? "error-row"
                                    : record.status === "would_create"
                                    ? "new-row"
                                    : "update-row"
                            }
                            bordered
                            size="middle"
                        />
                    )}
                </TabPane>

                <TabPane
                    tab={
                        <span>
                            <BugOutlined /> Error Details{" "}
                            {summaryStats.errors > 0 && (
                                <Badge count={summaryStats.errors} offset={[10, -5]} style={{ backgroundColor: "#ff4d4f" }} />
                            )}
                        </span>
                    }
                    key="errors"
                >
                    {errorDetails.length === 0 ? (
                        <Alert
                            className="form-drawer__alert"
                            message="No Errors Found"
                            description="All records passed validation successfully!"
                            type="success"
                            showIcon
                            icon={<CheckCircleFilled />}
                        />
                    ) : (
                        <Collapse>
                            {errorDetails.map((error, index) => (
                                <Panel
                                    key={index}
                                    header={
                                        <Space>
                                            <CloseCircleFilled style={{ color: "#ff4d4f" }} />
                                            <Text strong>Row {error.row_number}: {error.message}</Text>
                                        </Space>
                                    }
                                    extra={<Tag>Error</Tag>}
                                >
                                    <pre style={{ margin: 0, fontSize: 12, color: "var(--text-body)" }}>
                                        {JSON.stringify(error, null, 2)}
                                    </pre>
                                </Panel>
                            ))}
                        </Collapse>
                    )}
                </TabPane>

                <TabPane tab={<span><BarChartOutlined /> Summary</span>} key="summary">
                    <Row gutter={[16, 16]}>
                        <Col span={12}>
                            <Card className="form-drawer__section">
                                <Text className="form-drawer__section-title">
                                    <BarChartOutlined /> Import Statistics
                                </Text>
                                <Timeline>
                                    <Timeline.Item color="green"><Text strong>Valid Records:</Text> {summaryStats.valid}</Timeline.Item>
                                    <Timeline.Item color="red"><Text strong>Errors:</Text> {summaryStats.errors}</Timeline.Item>
                                    <Timeline.Item color="blue"><Text strong>New Records:</Text> {summaryStats.would_create}</Timeline.Item>
                                    <Timeline.Item color="purple"><Text strong>Updates:</Text> {summaryStats.would_update}</Timeline.Item>
                                </Timeline>
                            </Card>
                        </Col>
                        <Col span={12}>
                            <Card className="form-drawer__section">
                                <Text className="form-drawer__section-title">
                                    <ToolOutlined /> Quick Actions
                                </Text>
                                <Space direction="vertical" style={{ width: "100%" }}>
                                    <Button block icon={<DownloadOutlined />} onClick={() => message.info("Exporting error report...")}>
                                        Export Error Report
                                    </Button>
                                    <Button block icon={<ReloadOutlined />} onClick={handleSelectAllValid}>
                                        Select All Valid Records
                                    </Button>
                                    <Button block danger icon={<DeleteFilled />} onClick={handleRemoveSelected} disabled={selectedRowKeys.length === 0}>
                                        Remove Selected Records
                                    </Button>
                                </Space>
                            </Card>
                        </Col>
                    </Row>
                </TabPane>
            </Tabs>

            {/* Bottom Alerts */}
            {summaryStats.errors > 0 && (
                <Alert
                    className="form-drawer__alert"
                    message={`${summaryStats.errors} records contain validation errors and will be skipped`}
                    description="Review error details in the 'Error Details' tab before proceeding."
                    type="warning"
                    showIcon
                    icon={<WarningFilled />}
                    style={{ marginTop: 16 }}
                    action={
                        <Button size="small" type="primary" onClick={() => setActiveTab("errors")}>
                            View Errors
                        </Button>
                    }
                />
            )}

            {summaryStats.selected > 0 && (
                <Alert
                    className="form-drawer__alert"
                    message={`Ready to import ${summaryStats.selected} records`}
                    description={`${summaryStats.would_create} new students will be created and ${summaryStats.would_update} existing records will be updated.`}
                    type="success"
                    showIcon
                    icon={<RocketFilled />}
                    style={{ marginTop: 16 }}
                />
            )}
        </Drawer>
    );
};

export default ImportPreviewModal;
