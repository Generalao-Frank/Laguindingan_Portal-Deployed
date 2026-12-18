import React from 'react';
import { Modal, Descriptions, Tag, Divider, List, Table, Typography } from 'antd';

const { Text } = Typography;

const ViewQuestionModal = ({ visible, onCancel, question }) => {
  if (!question) return null;

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 'green';
      case 'medium': return 'orange';
      case 'hard': return 'red';
      default: return 'gray';
    }
  };

  const rubric = (() => {
    if (!question.rubric) return null;
    try {
      const parsed = typeof question.rubric === 'string'
        ? JSON.parse(question.rubric)
        : question.rubric;
      return Array.isArray(parsed) && parsed.length ? parsed : null;
    } catch {
      return null;
    }
  })();

  const renderOptions = () => {
    if (question.type === 'multiple-choice') {
      const options = [
        { letter: 'A', value: question.options?.[0] },
        { letter: 'B', value: question.options?.[1] },
        { letter: 'C', value: question.options?.[2] },
        { letter: 'D', value: question.options?.[3] },
      ].filter(opt => opt.value);

      return (
        <List
          size="small"
          dataSource={options}
          renderItem={item => {
            const isCorrect = question.correctAnswer === item.value;
            return (
              <List.Item
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: isCorrect ? 'rgba(82,196,26,0.07)' : undefined,
                  border: isCorrect ? '1px solid rgba(82,196,26,0.3)' : '1px solid transparent',
                  marginBottom: 4,
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ display: 'flex', gap: 10, width: '100%', alignItems: 'flex-start' }}>
                  <span style={{
                    minWidth: 26,
                    fontWeight: 700,
                    color: isCorrect ? '#52c41a' : undefined,
                    lineHeight: '22px',
                  }}>
                    {item.letter}
                  </span>
                  <span style={{ flex: 1, wordBreak: 'break-word', lineHeight: '22px' }}>
                    {item.value}
                  </span>
                  {isCorrect && (
                    <Tag color="green" style={{ marginLeft: 'auto', flexShrink: 0 }}>Correct</Tag>
                  )}
                </div>
              </List.Item>
            );
          }}
        />
      );
    }

    if (question.type === 'short-answer') {
      return (
        <>
          <div style={{
            padding: '12px 16px',
            borderRadius: 10,
            background: 'rgba(24,144,255,0.06)',
            border: '1px solid rgba(24,144,255,0.2)',
            marginBottom: rubric ? 16 : 0,
          }}>
            <Text type="secondary" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
              Model / Expected Answer
            </Text>
            <Text style={{ display: 'block', wordBreak: 'break-word', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
              {question.correctAnswer || <Text type="secondary">Not set</Text>}
            </Text>
          </div>
          {rubric && (
            <>
              <Divider orientation="left" style={{ marginTop: 16, marginBottom: 12 }}>Rubric</Divider>
              <Table
                size="small"
                pagination={false}
                dataSource={rubric.map((r, i) => ({ ...r, key: i }))}
                columns={[
                  {
                    title: 'Criterion',
                    dataIndex: 'criterion',
                    width: '30%',
                    render: v => <Text strong style={{ wordBreak: 'break-word' }}>{v}</Text>,
                  },
                  {
                    title: 'Description',
                    dataIndex: 'description',
                    render: v => <Text style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{v}</Text>,
                  },
                  {
                    title: 'Pts',
                    dataIndex: 'points',
                    width: 52,
                    align: 'center',
                    render: v => <Tag color="blue">{v}</Tag>,
                  },
                ]}
              />
            </>
          )}
        </>
      );
    }

    // true/false or other types
    return (
      <div style={{
        padding: '10px 16px',
        borderRadius: 8,
        background: 'rgba(82,196,26,0.07)',
        border: '1px solid rgba(82,196,26,0.25)',
      }}>
        <Text><strong>Correct Answer: </strong></Text>
        <Text style={{ wordBreak: 'break-word' }}>{question.correctAnswer}</Text>
      </div>
    );
  };

  return (
    <Modal
      title="Question Details"
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={680}
    >
      <Descriptions bordered column={1} size="small">
        <Descriptions.Item label="Question" labelStyle={{ width: 110, verticalAlign: 'top' }}>
          <span style={{ display: 'block', wordBreak: 'break-word', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
            {question.question}
          </span>
        </Descriptions.Item>
        <Descriptions.Item label="Type">
          <Tag color={question.type === 'multiple-choice' ? 'blue' : question.type === 'short-answer' ? 'purple' : 'cyan'}>
            {(question.type || '').replace(/-/g, ' ').toUpperCase()}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Difficulty">
          <Tag color={getDifficultyColor(question.difficulty)}>
            {(question.difficulty || '').toUpperCase()}
          </Tag>
        </Descriptions.Item>
        {question.category && (
          <Descriptions.Item label="Category">
            <span style={{ wordBreak: 'break-word' }}>{question.category}</span>
          </Descriptions.Item>
        )}
      </Descriptions>

      <Divider orientation="left" style={{ marginBottom: 12 }}>Answer Details</Divider>
      {renderOptions()}
    </Modal>
  );
};

export default ViewQuestionModal;