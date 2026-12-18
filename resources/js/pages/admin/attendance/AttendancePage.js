import { EditOutlined } from "@ant-design/icons";
import queryString from "query-string";
import { useHistory, useParams } from "react-router-dom";
import {
    Pagination,
    Table,
    Tooltip,
    Button,
    message,
    Space,
    Card,
    Avatar,
    Tag,
    Select,
    Modal,
    Form,
    Input,
    Spin,
    Empty
} from "antd";
import React from "react";
import shallow from "zustand/shallow";
import {
    Layout,
    FloatingButton,
    HeaderTitle,
    Breadcrumb,
    GroupsAvatar,
} from "~/components";
import { ERROR_MESSAGE, PER_PAGE, DIR_LOCATION } from "~/utils/constant";
import { useQuery, useMutation, useQueryClient } from "react-query";
import { getStorage } from "~/utils/helper";
import { CheckCircleTwoTone, CloseCircleTwoTone } from "@ant-design/icons";
import axios from "axios";

const { Option } = Select;

const AttendancePage = (props) => {
    const history = useHistory();
    const { classSlug } = useParams(); // Get class slug from URL
    let params = queryString.parse(props.location.search);
    const queryClient = useQueryClient();
    const [page, setPage] = React.useState(0);
    const [perPage, setPerPage] = React.useState(PER_PAGE);
    const [statusFilter, setStatusFilter] = React.useState('pending');
    const [isModalVisible, setIsModalVisible] = React.useState(false);
    const [selectedExcuse, setSelectedExcuse] = React.useState(null);
    const [form] = Form.useForm();

    // Fetch attendance excuses from API
    const { data: attendanceData, isLoading, error } = useQuery(
        ['attendance-excuses', classSlug, statusFilter],
        async () => {
            const token = getStorage('token'); // Get auth token
            const response = await axios.get(
                `/api/faculties/attendance-excuses/${classSlug}`,
                {
                    params: { status: statusFilter },
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json'
                    }
                }
            );
            return response.data;
        },
        {
            enabled: !!classSlug,
            onError: (error) => {
                message.error(error.response?.data?.message || 'Failed to load attendance data');
            },
            retry: 1
        }
    );

    // Extract data from API response
    const excuses = attendanceData?.excuses || [];
    const pendingCount = attendanceData?.pending_count || 0;
    const totalCount = attendanceData?.total_count || 0;

    // Process excuses to get fullNames and dates
    const fullNames = React.useMemo(() => {
        return excuses.map(excuse => [
            excuse.student?.user?.name || 'Unknown Student',
            excuse.student?.id || ''
        ]);
    }, [excuses]);

    const dates = React.useMemo(() => {
        const uniqueDates = [...new Set(excuses.map(excuse => 
            excuse.attendance_date?.split(' ')[0] || ''
        ))];
        return uniqueDates.filter(Boolean).sort();
    }, [excuses]);

    // Review mutation
    const reviewMutation = useMutation(
        async ({ id, action, remarks }) => {
            const token = getStorage('token');
            const response = await axios.post(
                `/api/faculties/attendance-excuses/${id}/review`,
                { action, remarks },
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    }
                }
            );
            return response.data;
        },
        {
            onSuccess: (data) => {
                message.success(data.message || 'Excuse reviewed successfully');
                queryClient.invalidateQueries(['attendance-excuses', classSlug, statusFilter]);
                setIsModalVisible(false);
                setSelectedExcuse(null);
                form.resetFields();
            },
            onError: (error) => {
                message.error(error.response?.data?.message || 'Failed to review excuse');
            }
        }
    );

    const getAttendance = () => Math.random() > 0.5;

    const onChange = (page, pageSize) => {
        setPage(page - 1);
    };

    const handleReview = (excuse, action) => {
        setSelectedExcuse(excuse);
        if (action === 'approve') {
            reviewMutation.mutate({
                id: excuse.id,
                action: 'approve',
                remarks: ''
            });
        } else {
            setIsModalVisible(true);
        }
    };

    const handleModalSubmit = () => {
        form.validateFields().then(values => {
            reviewMutation.mutate({
                id: selectedExcuse.id,
                action: 'reject',
                remarks: values.remarks || ''
            });
        });
    };

    // Create data source for table
    const dataSource = React.useMemo(() => {
        if (fullNames.length === 0 || dates.length === 0) return [];

        return fullNames.map(([firstName, lastName], index) => {
            const attendance = {};
            dates.forEach((date) => {
                // Find excuse for this student and date
                const excuseForDate = excuses.find(e => 
                    e.student?.id === lastName && 
                    e.attendance_date?.split(' ')[0] === date
                );
                
                // If there's an approved excuse, mark as present (excused)
                if (excuseForDate && excuseForDate.status === 'approved') {
                    attendance[date] = true; // Present/Excused
                } else if (excuseForDate && excuseForDate.status === 'pending') {
                    attendance[date] = 'pending'; // Pending status
                } else {
                    attendance[date] = getAttendance(); // Random attendance
                }
            });
            
            return {
                key: index,
                name: firstName,
                studentId: lastName,
                ...attendance,
                excuseData: excuses.filter(e => e.student?.id === lastName)
            };
        });
    }, [fullNames, dates, excuses]);

    // Define columns
    const columns = React.useMemo(() => {
        const baseColumns = [
            {
                title: "Student Name",
                dataIndex: "name",
                key: "name",
                fixed: "left",
                width: 180,
                render: (text, record) => (
                    <div>
                        <strong>{text}</strong>
                        {record.excuseData?.some(e => e.status === 'pending') && (
                            <Tag color="gold" style={{ marginLeft: 8 }}>Pending</Tag>
                        )}
                    </div>
                )
            }
        ];

        const dateColumns = dates.map((date) => ({
            title: date,
            dataIndex: date,
            key: date,
            align: "center",
            width: 80,
            render: (value) => {
                if (value === 'pending') {
                    return <Tag color="gold">Pending</Tag>;
                }
                return value ? (
                    <CheckCircleTwoTone twoToneColor="#52c41a" style={{ fontSize: '18px' }} />
                ) : (
                    <CloseCircleTwoTone twoToneColor="#ff4d4f" style={{ fontSize: '18px' }} />
                );
            }
        }));

        const actionColumn = {
            title: "Actions",
            key: "actions",
            fixed: "right",
            width: 160,
            render: (_, record) => {
                const pendingExcuses = record.excuseData?.filter(e => e.status === 'pending') || [];
                if (pendingExcuses.length === 0) {
                    return <Tag color="default">No pending</Tag>;
                }
                
                return (
                    <Space>
                        <Button 
                            type="primary" 
                            size="small"
                            onClick={() => handleReview(pendingExcuses[0], 'approve')}
                            loading={reviewMutation.isLoading}
                            disabled={reviewMutation.isLoading}
                        >
                            Approve
                        </Button>
                        <Button 
                            danger 
                            size="small"
                            onClick={() => handleReview(pendingExcuses[0], 'reject')}
                            loading={reviewMutation.isLoading}
                            disabled={reviewMutation.isLoading}
                        >
                            Reject
                        </Button>
                    </Space>
                );
            }
        };

        return [...baseColumns, ...dateColumns, actionColumn];
    }, [dates, reviewMutation.isLoading]);

    // Handle loading and error states
    if (isLoading) {
        return (
            <Layout breadcrumb={Breadcrumb.Group()}>
                <HeaderTitle title="Attendance Page" />
                <div className="tabled">
                    <Card bordered={false} className="card-table">
                        <div style={{ textAlign: 'center', padding: '40px 0' }}>
                            <Spin size="large" tip="Loading attendance data..." />
                        </div>
                    </Card>
                </div>
            </Layout>
        );
    }

    if (error) {
        return (
            <Layout breadcrumb={Breadcrumb.Group()}>
                <HeaderTitle title="Attendance Page" />
                <div className="tabled">
                    <Card bordered={false} className="card-table">
                        <Empty 
                            description={
                                <div>
                                    <p style={{ color: 'red' }}>Failed to load attendance data</p>
                                    <Button onClick={() => queryClient.refetchQueries(['attendance-excuses', classSlug, statusFilter])}>
                                        Retry
                                    </Button>
                                </div>
                            }
                        />
                    </Card>
                </div>
            </Layout>
        );
    }

    return (
        <Layout breadcrumb={Breadcrumb.Group()}>
            <HeaderTitle title="Attendance Page" />
            <div className="tabled">
                <Card
                    title={
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                            <span>Student Attendance List</span>
                            <div>
                                <Tag color="blue">Pending: {pendingCount}</Tag>
                                <Tag color="green">Approved: {excuses.filter(e => e.status === 'approved').length}</Tag>
                                <Tag color="red">Rejected: {excuses.filter(e => e.status === 'rejected').length}</Tag>
                                <Select
                                    defaultValue="pending"
                                    style={{ width: 120, marginLeft: 10 }}
                                    onChange={setStatusFilter}
                                    size="small"
                                >
                                    <Option value="pending">Pending</Option>
                                    <Option value="approved">Approved</Option>
                                    <Option value="rejected">Rejected</Option>
                                    <Option value="all">All</Option>
                                </Select>
                            </div>
                        </div>
                    }
                    bordered={false}
                    className="card-table"
                >
                    <div className="table-responsive">
                        {dataSource.length > 0 ? (
                            <Table
                                dataSource={dataSource}
                                columns={columns}
                                bordered
                                pagination={{
                                    current: page + 1,
                                    pageSize: perPage,
                                    total: dataSource.length,
                                    onChange: onChange,
                                    showSizeChanger: true,
                                    showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} students`
                                }}
                                scroll={{ x: 'max-content', y: 500 }}
                                size="middle"
                            />
                        ) : (
                            <Empty 
                                description={
                                    <div>
                                        <p>No attendance records found</p>
                                        {statusFilter !== 'all' && (
                                            <p style={{ color: '#999' }}>
                                                Try changing the status filter or check if there are any {statusFilter} excuses
                                            </p>
                                        )}
                                    </div>
                                }
                            />
                        )}
                    </div>
                </Card>
            </div>

            {/* Reject Modal */}
            <Modal
                title="Reject Excuse"
                open={isModalVisible}
                onOk={handleModalSubmit}
                onCancel={() => {
                    setIsModalVisible(false);
                    setSelectedExcuse(null);
                    form.resetFields();
                }}
                confirmLoading={reviewMutation.isLoading}
                okText="Reject"
                okButtonProps={{ danger: true }}
            >
                <div style={{ marginBottom: 16 }}>
                    <p><strong>Student:</strong> {selectedExcuse?.student?.user?.name}</p>
                    <p><strong>Date:</strong> {selectedExcuse?.attendance_date}</p>
                    <p><strong>Reason:</strong> {selectedExcuse?.reason}</p>
                </div>
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="remarks"
                        label="Remarks"
                        rules={[{ required: true, message: 'Please provide remarks for rejection' }]}
                    >
                        <Input.TextArea rows={4} placeholder="Why is this excuse being rejected?" />
                    </Form.Item>
                </Form>
            </Modal>
        </Layout>
    );
};

export default React.memo(AttendancePage);