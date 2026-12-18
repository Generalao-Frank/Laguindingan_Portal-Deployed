import { 
    EditOutlined, 
    UserOutlined, 
    PlusOutlined, 
    DeleteOutlined,
    TeamOutlined,
    MoreOutlined,
    EyeOutlined,
    SettingOutlined,
    CalendarOutlined,
    UserAddOutlined,
    CrownOutlined
} from "@ant-design/icons";
import {
    Pagination,
    Space,
    Button,
    message,
    Card,
    Avatar,
    Tooltip,
    Input,
    Dropdown,
    Menu,
    Tag,
    Row,
    Col,
    Typography,
    Modal,
    Badge,
    Popconfirm,
    Divider,
    Grid,
    Empty,
    Statistic
} from "antd";
import React, { useState } from "react";
import { useQueryClient } from "react-query";
import {
    FloatingButton,
    Layout,
    HeaderTitle,
    Breadcrumb,
    UserAvatar,
} from "~/components";

const { Search } = Input;
const { Title, Text, Paragraph } = Typography;
const { confirm } = Modal;
const { useBreakpoint } = Grid;

const GroupPage = () => {
    const queryClient = useQueryClient();
    const screens = useBreakpoint();
    const [searchText, setSearchText] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);

    // Sample data - replace with actual data from API
    const groups = [
        {
            id: '1',
            name: 'Design Team',
            description: 'UI/UX design and prototyping team working on product interfaces',
            members: 8,
            owner: 'John Doe',
            createdAt: '2023-10-15',
            role: 'Admin',
            status: 'active',
            color: '#1890ff',
            membersList: [
                { name: 'John Doe', role: 'Admin', avatar: null },
                { name: 'Jane Smith', role: 'Editor', avatar: null },
                { name: 'Bob Wilson', role: 'Viewer', avatar: null },
                { name: 'Alice Cooper', role: 'Editor', avatar: null },
                { name: 'Mike Johnson', role: 'Viewer', avatar: null },
            ]
        },
        {
            id: '2',
            name: 'Development Team',
            description: 'Frontend and backend development team',
            members: 12,
            owner: 'Alice Johnson',
            createdAt: '2023-09-20',
            role: 'Member',
            status: 'active',
            color: '#52c41a',
            membersList: [
                { name: 'Alice Johnson', role: 'Admin', avatar: null },
                { name: 'Charlie Brown', role: 'Editor', avatar: null },
                { name: 'David Lee', role: 'Editor', avatar: null },
            ]
        },
        {
            id: '3',
            name: 'Marketing Team',
            description: 'Digital marketing and campaigns management',
            members: 5,
            owner: 'Sarah Miller',
            createdAt: '2023-11-05',
            role: 'Viewer',
            status: 'inactive',
            color: '#722ed1',
            membersList: [
                { name: 'Sarah Miller', role: 'Admin', avatar: null },
                { name: 'Tom Harris', role: 'Editor', avatar: null },
            ]
        },
        {
            id: '4',
            name: 'Research & Analysis',
            description: 'Market research and data analysis group',
            members: 6,
            owner: 'Robert Chen',
            createdAt: '2023-12-01',
            role: 'Admin',
            status: 'active',
            color: '#fa8c16',
            membersList: [
                { name: 'Robert Chen', role: 'Admin', avatar: null },
                { name: 'Lisa Wang', role: 'Editor', avatar: null },
            ]
        },
        {
            id: '5',
            name: 'Quality Assurance',
            description: 'Testing and quality control team',
            members: 7,
            owner: 'Michael Brown',
            createdAt: '2023-10-28',
            role: 'Editor',
            status: 'active',
            color: '#f5222d',
            membersList: [
                { name: 'Michael Brown', role: 'Admin', avatar: null },
                { name: 'Emily Davis', role: 'Editor', avatar: null },
            ]
        },
        {
            id: '6',
            name: 'Content Writers',
            description: 'Content creation and documentation',
            members: 4,
            owner: 'Sophia Wilson',
            createdAt: '2023-11-15',
            role: 'Viewer',
            status: 'inactive',
            color: '#13c2c2',
            membersList: [
                { name: 'Sophia Wilson', role: 'Admin', avatar: null },
            ]
        },
    ];

    const getRoleColor = (role) => {
        const colors = {
            'admin': { bg: '#fff1f0', text: '#ff4d4f', border: '#ffccc7' },
            'editor': { bg: '#f0f5ff', text: '#1890ff', border: '#adc6ff' },
            'viewer': { bg: '#f6ffed', text: '#52c41a', border: '#b7eb8f' },
            'member': { bg: '#fff7e6', text: '#fa8c16', border: '#ffd591' }
        };
        return colors[role.toLowerCase()] || colors.viewer;
    };

    const getStatusColor = (status) => {
        return status === 'active' ? 'success' : 'default';
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    };

    const handleDelete = (groupId) => {
        // API call to delete group
        message.success('Group deleted successfully');
        queryClient.invalidateQueries('groups');
    };

    const handleEdit = (groupId) => {
        message.info('Edit group: ' + groupId);
    };

    const handleView = (groupId) => {
        message.info('View group: ' + groupId);
    };

    const handleAddMember = (groupId) => {
        message.info('Add member to: ' + groupId);
    };

    const showDeleteConfirm = (groupId, groupName) => {
        confirm({
            title: `Delete "${groupName}"?`,
            content: 'Are you sure you want to delete this group? All members will be removed.',
            icon: <DeleteOutlined style={{ color: '#ff4d4f' }} />,
            okText: 'Delete',
            okType: 'danger',
            cancelText: 'Cancel',
            okButtonProps: { danger: true },
            onOk() {
                handleDelete(groupId);
            },
        });
    };

    const actionMenu = (record) => (
        <Menu>
            <Menu.Item 
                key="view" 
                icon={<EyeOutlined />}
                onClick={() => handleView(record.id)}
            >
                View Details
            </Menu.Item>
            <Menu.Item 
                key="edit" 
                icon={<EditOutlined />}
                onClick={() => handleEdit(record.id)}
            >
                Edit Group
            </Menu.Item>
            <Menu.Item 
                key="settings" 
                icon={<SettingOutlined />}
                onClick={() => message.info('Group settings: ' + record.id)}
            >
                Settings
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item 
                key="delete" 
                icon={<DeleteOutlined />}
                danger
                onClick={() => showDeleteConfirm(record.id, record.name)}
            >
                Delete Group
            </Menu.Item>
        </Menu>
    );

    const filteredGroups = groups.filter(group =>
        group.name.toLowerCase().includes(searchText.toLowerCase()) ||
        group.description.toLowerCase().includes(searchText.toLowerCase()) ||
        group.owner.toLowerCase().includes(searchText.toLowerCase())
    );

    const paginatedData = filteredGroups.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const cardSpan = screens.xl ? 6 : screens.lg ? 8 : screens.md ? 12 : 24;

    return (
        <Layout breadcrumb={Breadcrumb.Faculty()}>
            <div style={{ padding: '24px' }}>
                {/* Header */}
                <Row 
                    justify="space-between" 
                    align="middle" 
                    style={{ marginBottom: '32px' }}
                    gutter={[16, 16]}
                >
                    <Col>
                        <HeaderTitle title="Groups" />
                        <Text type="secondary">
                            {filteredGroups.length} groups • {groups.reduce((sum, g) => sum + g.members, 0)} total members
                        </Text>
                    </Col>
                    <Col>
                        <Space wrap>
                            <Search
                                placeholder="Search groups..."
                                allowClear
                                onChange={(e) => setSearchText(e.target.value)}
                                style={{ width: 250 }}
                                size="large"
                            />
                            <Button 
                                type="primary" 
                                icon={<PlusOutlined />}
                                size="large"
                                onClick={() => message.info('Create new group')}
                            >
                                New Group
                            </Button>
                        </Space>
                    </Col>
                </Row>

                {/* Groups Grid */}
                {paginatedData.length > 0 ? (
                    <>
                        <Row gutter={[24, 24]}>
                            {paginatedData.map((group) => {
                                const roleColors = getRoleColor(group.role);
                                
                                return (
                                    <Col span={cardSpan} key={group.id}>
                                        <Card
                                            hoverable
                                            style={{
                                                borderRadius: '12px',
                                                height: '100%',
                                                transition: 'all 0.3s',
                                                border: `1px solid #f0f0f0`,
                                                overflow: 'hidden'
                                            }}
                                            bodyStyle={{ padding: '20px' }}
                                            cover={
                                                <div 
                                                    style={{
                                                        height: '60px',
                                                        background: `linear-gradient(135deg, ${group.color}30, ${group.color}10)`,
                                                        borderBottom: `1px solid ${group.color}20`,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        padding: '0 20px'
                                                    }}
                                                >
                                                    <Avatar 
                                                        size={40}
                                                        icon={<TeamOutlined />}
                                                        style={{ 
                                                            backgroundColor: group.color,
                                                            color: '#fff',
                                                            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                                                        }}
                                                    />
                                                </div>
                                            }
                                        >
                                            {/* Card Header */}
                                            <div style={{ marginBottom: '16px' }}>
                                                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                                                    <Row justify="space-between" align="middle">
                                                        <Col flex="auto">
                                                            <Title level={5} style={{ margin: 0 }}>
                                                                {group.name}
                                                            </Title>
                                                        </Col>
                                                        <Col>
                                                            <Dropdown overlay={actionMenu(group)} trigger={['click']}>
                                                                <Button 
                                                                    type="text" 
                                                                    icon={<MoreOutlined />}
                                                                    size="small"
                                                                    shape="circle"
                                                                />
                                                            </Dropdown>
                                                        </Col>
                                                    </Row>
                                                    <Paragraph 
                                                        type="secondary" 
                                                        style={{ 
                                                            margin: 0,
                                                            fontSize: '13px',
                                                            lineHeight: 1.5,
                                                            minHeight: '40px'
                                                        }}
                                                        ellipsis={{ rows: 2 }}
                                                    >
                                                        {group.description}
                                                    </Paragraph>
                                                </Space>
                                            </div>

                                            {/* Stats */}
                                            <Space 
                                                size={16} 
                                                style={{ 
                                                    marginBottom: '16px',
                                                    width: '100%'
                                                }}
                                            >
                                                <Statistic 
                                                    title="Members"
                                                    value={group.members}
                                                    prefix={<UserOutlined />}
                                                    valueStyle={{ fontSize: '16px' }}
                                                />
                                                <div style={{ flex: 1 }}>
                                                    <Text type="secondary" style={{ fontSize: '12px' }}>
                                                        Created
                                                    </Text>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                        <CalendarOutlined style={{ fontSize: '12px' }} />
                                                        <Text style={{ fontSize: '14px' }}>
                                                            {formatDate(group.createdAt)}
                                                        </Text>
                                                    </div>
                                                </div>
                                            </Space>

                                            {/* Owner & Role */}
                                            <div style={{ marginBottom: '16px' }}>
                                                <Row justify="space-between" align="middle">
                                                    <Col>
                                                        <Space>
                                                            <Avatar 
                                                                size="small" 
                                                                icon={<CrownOutlined />}
                                                                style={{ 
                                                                    backgroundColor: '#fff3e0',
                                                                    color: '#ff9800'
                                                                }}
                                                            />
                                                            <Text strong style={{ fontSize: '13px' }}>
                                                                {group.owner}
                                                            </Text>
                                                        </Space>
                                                    </Col>
                                                    <Col>
                                                        <Tag
                                                            style={{
                                                                backgroundColor: roleColors.bg,
                                                                color: roleColors.text,
                                                                borderColor: roleColors.border,
                                                                borderRadius: '12px',
                                                                margin: 0,
                                                                fontWeight: 500
                                                            }}
                                                        >
                                                            {group.role}
                                                        </Tag>
                                                    </Col>
                                                </Row>
                                            </div>

                                            {/* Member Avatars */}
                                            <div style={{ marginBottom: '20px' }}>
                                                <Text type="secondary" style={{ fontSize: '12px', marginBottom: '8px', display: 'block' }}>
                                                    Members
                                                </Text>
                                                <Space size={-8}>
                                                    {group.membersList.slice(0, 5).map((member, index) => (
                                                        <Tooltip 
                                                            key={index} 
                                                            title={`${member.name} (${member.role})`}
                                                        >
                                                            <Avatar 
                                                                size="small" 
                                                                icon={<UserOutlined />}
                                                                style={{ 
                                                                    border: '2px solid #fff',
                                                                    backgroundColor: getRoleColor(member.role).bg,
                                                                    color: getRoleColor(member.role).text
                                                                }}
                                                            />
                                                        </Tooltip>
                                                    ))}
                                                    {group.membersList.length > 5 && (
                                                        <Avatar 
                                                            size="small" 
                                                            style={{ 
                                                                backgroundColor: '#f0f0f0',
                                                                color: '#8c8c8c',
                                                                fontSize: '11px'
                                                            }}
                                                        >
                                                            +{group.membersList.length - 5}
                                                        </Avatar>
                                                    )}
                                                </Space>
                                            </div>

                                            {/* Actions */}
                                            <Divider style={{ margin: '16px 0' }} />
                                            <Row justify="space-between">
                                                <Col>
                                                    <Button 
                                                        type="text" 
                                                        icon={<EyeOutlined />}
                                                        size="small"
                                                        onClick={() => handleView(group.id)}
                                                    >
                                                        View
                                                    </Button>
                                                </Col>
                                                <Col>
                                                    <Space>
                                                        <Tooltip title="Edit">
                                                            <Button 
                                                                type="text" 
                                                                icon={<EditOutlined />}
                                                                size="small"
                                                                onClick={() => handleEdit(group.id)}
                                                            />
                                                        </Tooltip>
                                                        <Tooltip title="Add Member">
                                                            <Button 
                                                                type="text" 
                                                                icon={<UserAddOutlined />}
                                                                size="small"
                                                                onClick={() => handleAddMember(group.id)}
                                                            />
                                                        </Tooltip>
                                                        <Tooltip title="Delete">
                                                            <Popconfirm
                                                                title="Delete this group?"
                                                                description="This action cannot be undone."
                                                                onConfirm={() => showDeleteConfirm(group.id, group.name)}
                                                                okText="Delete"
                                                                okType="danger"
                                                            >
                                                                <Button 
                                                                    type="text" 
                                                                    icon={<DeleteOutlined />}
                                                                    size="small"
                                                                    danger
                                                                />
                                                            </Popconfirm>
                                                        </Tooltip>
                                                    </Space>
                                                </Col>
                                            </Row>
                                        </Card>
                                    </Col>
                                );
                            })}
                        </Row>

                        {/* Pagination */}
                        <div style={{ 
                            marginTop: '48px', 
                            display: 'flex', 
                            justifyContent: 'center' 
                        }}>
                            <Pagination
                                current={currentPage}
                                pageSize={pageSize}
                                total={filteredGroups.length}
                                onChange={(page, size) => {
                                    setCurrentPage(page);
                                    setPageSize(size);
                                }}
                                showSizeChanger
                                showQuickJumper
                                showTotal={(total, range) => 
                                    `Showing ${range[0]}-${range[1]} of ${total} groups`
                                }
                                pageSizeOptions={['12', '24', '36', '48']}
                            />
                        </div>
                    </>
                ) : (
                    <Card style={{ borderRadius: '12px' }}>
                        <Empty
                            description={
                                <Space direction="vertical" size={16}>
                                    <Text style={{ fontSize: '16px' }}>
                                        No groups found
                                    </Text>
                                    <Text type="secondary">
                                        {searchText ? 'Try a different search term' : 'Create your first group to get started'}
                                    </Text>
                                </Space>
                            }
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                        >
                            <Button 
                                type="primary" 
                                icon={<PlusOutlined />}
                                onClick={() => message.info('Create new group')}
                                size="large"
                            >
                                Create New Group
                            </Button>
                        </Empty>
                    </Card>
                )}

                <FloatingButton
                    onClick={() => message.info('Create new group')}
                    tooltip="Create New Group"
                />
            </div>

            <style jsx global>{`
                .ant-card-cover {
                    border-radius: 12px 12px 0 0 !important;
                }
                
                .ant-card-hoverable:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 8px 24px rgba(0,0,0,0.12);
                    border-color: #d9d9d9;
                }
                
                .ant-avatar-group .ant-avatar {
                    border: 2px solid #fff;
                }
                
                .ant-statistic-title {
                    font-size: 12px;
                    color: rgba(0, 0, 0, 0.45);
                }
                
                .ant-statistic-content {
                    font-size: 20px;
                    font-weight: 600;
                }
            `}</style>
        </Layout>
    );
};

export default React.memo(GroupPage);