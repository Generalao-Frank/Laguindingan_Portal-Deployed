import {
    BookOutlined,
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
    TagOutlined,
} from "@ant-design/icons";
import {
    Badge,
    Button,
    Card,
    Input,
    Pagination,
    Space,
    Table,
    Tag,
    Tooltip,
    Typography,
    message,
} from "antd";
import React from "react";
import { useMutation, useQueryClient } from "react-query";
import { Breadcrumb, Layout } from "~/components";
import { useSubject } from "~/hooks";
import { useSubjectStore } from "~/states/subjectState";
import { ERROR_MESSAGE } from "~/utils/constant";
import { FormSubject } from "./index";

const { Text, Title } = Typography;
const { Search } = Input;

const SubjectPage = () => {
    const queryClient = useQueryClient();
    const {
        page,
        setPage,
        storeSubject,
        setEdit,
        perPage,
        search,
        setSearch,
        setField,
    } = useSubjectStore();

    const { isLoading, data, isFetching, refetch } = useSubject(page, perPage, search);

    const mutation = useMutation(storeSubject, {
        onMutate: () => setField("isSubmit", true),
        onSuccess: (data) => {
            if (data?.error) {
                message.error(ERROR_MESSAGE);
            } else {
                queryClient.invalidateQueries("subjects");
                setField("visible", false);
                setField("isSubmit", false);
                setField("isClear", true);
                setField("shouldClearForm", true);
                setField("editData", null);
                if (data.data === "created") message.success("New subject successfully created!");
                if (data.data === "updated") message.success("Subject updated successfully!");
            }
        },
        onSettled: () => {
            setField("isSubmit", false);
            setField("shouldClearForm", true);
            setField("editData", null);
        },
    });

    const columns = [
        {
            title: "Subject Name",
            dataIndex: "subject_name",
            key: "subject_name",
            render: (name) => (
                <Space>
                    <BookOutlined style={{ color: "var(--brand-400)" }} />
                    {name}
                </Space>
            ),
        },
        {
            title: "Subject Code",
            dataIndex: "subject_code",
            key: "subject_code",
            render: (code) =>
                code ? (
                    <Tag icon={<TagOutlined />} color="blue">
                        {code}
                    </Tag>
                ) : (
                    <Text type="secondary">—</Text>
                ),
        },
        {
            title: "Class Record Weights",
            key: "weights",
            width: 240,
            render: (_, row) => (
                <Space size={4} wrap>
                    <Tag color="blue">WW {row.ww_weight}%</Tag>
                    <Tag color="purple">PT {row.pt_weight}%</Tag>
                    <Tag color="orange">QA {row.qa_weight}%</Tag>
                </Space>
            ),
        },
        {
            title: "Action",
            key: "action",
            width: 100,
            align: "center",
            render: (value) => (
                <Tooltip title="Edit">
                    <Button
                        shape="circle"
                        icon={<EditOutlined />}
                        onClick={() => {
                            setField("visible", true);
                            setField("editData", value?.data);
                        }}
                    />
                </Tooltip>
            ),
        },
    ];

    const list_array = Array.isArray(data?.subjects) ? data.subjects : [];
    const list = !isLoading
        ? list_array.map((item, index) => ({
              key: index,
              id: item.id,
              subject_name: item.subject_name,
              subject_code: item.subject_code,
              ww_weight: item.ww_weight ?? 40,
              pt_weight: item.pt_weight ?? 40,
              qa_weight: item.qa_weight ?? 20,
              data: item,
          }))
        : [];

    return (
        <Layout breadcrumb={Breadcrumb.College()}>
            <div className="global-page-background app-page-board">
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${data?.total || 0} records`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Subjects</Title>
                        <Text type="secondary">
                            Manage all academic subjects and their course codes
                        </Text>
                    </div>
                    <div className="app-page-tools">
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => refetch()}
                            loading={isFetching}
                        >
                            Refresh
                        </Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setField("visible", true)}
                        >
                            Add Subject
                        </Button>
                    </div>
                </div>

                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <BookOutlined />
                        <div>
                            <strong>{data?.total || 0}</strong>
                            <span>Total Subjects</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <TagOutlined />
                        <div>
                            <strong>{list.length}</strong>
                            <span>This Page</span>
                        </div>
                    </div>
                </div>

                <Card className="data-list-card" bordered={false}>
                    <div className="data-toolbar">
                        <Search
                            className="data-search"
                            placeholder="Search subjects..."
                            allowClear
                            onSearch={(value) => {
                                setSearch(value);
                                queryClient.invalidateQueries("subjects");
                            }}
                            onChange={(e) => {
                                if (!e.target.value) {
                                    setSearch("");
                                    queryClient.invalidateQueries("subjects");
                                }
                            }}
                        />
                    </div>

                    <div className="data-meta">
                        <Text className="data-meta__text">
                            Showing {list.length} of {data?.total || 0} subjects
                        </Text>
                    </div>

                    <Table
                        loading={isFetching}
                        pagination={false}
                        columns={columns}
                        dataSource={list}
                        className="data-list"
                        scroll={{ x: "max-content" }}
                    />

                    <div className="data-pagination">
                        {!isLoading && (
                            <Pagination
                                current={page + 1}
                                total={data?.total || 0}
                                pageSize={perPage}
                                showSizeChanger={false}
                                onChange={(p) => setPage(p - 1)}
                                showTotal={(total, range) =>
                                    `${range[0]}–${range[1]} of ${total} subjects`
                                }
                            />
                        )}
                    </div>
                </Card>
            </div>

            <FormSubject onSubmit={(params) => mutation.mutate(params)} />
        </Layout>
    );
};

export default React.memo(SubjectPage);
