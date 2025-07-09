"use client";

import { Table, Card, Avatar, Badge } from "antd";
import type { ColumnsType } from "antd/es/table";
import { CrownFilled } from "@ant-design/icons";
import { motion } from "framer-motion";
import React from "react";

interface RankData {
  key: number;
  name: string;
  score: number;
  avatar: string;
}

const getMedal = (rank: number) => {
  switch (rank) {
    case 1:
      return <CrownFilled className="text-yellow-500 text-xl animate-bounce" />;
    case 2:
      return <CrownFilled className="text-gray-400 text-xl" />;
    case 3:
      return <CrownFilled className="text-orange-400 text-xl" />;
    default:
      return rank;
  }
};

const createColumns = (): ColumnsType<RankData> => [
  {
    title: "Rank",
    dataIndex: "key",
    key: "key",
    render: (text) => <div className="text-center">{getMedal(text)}</div>,
  },
  {
    title: "Name",
    dataIndex: "name",
    key: "name",
    render: (text, record) => (
      <div className="flex items-center gap-2">
        <Avatar src={record.avatar} />
        <span className="font-semibold">{text}</span>
      </div>
    ),
  },
  {
    title: "Score",
    dataIndex: "score",
    key: "score",
    render: (score) => (
      <Badge
        count={score}
        style={{ backgroundColor: "#52c41a" }}
        className="text-base"
      />
    ),
  },
];

const AnimatedTable = ({ data }: { data: RankData[] }) => {
  const columns = createColumns();

  return (
    <Table
      columns={columns}
      dataSource={data}
      pagination={false}
      rowKey="key"
      components={{
        body: {
          row: ({ children, ...props }: any) => (
            <motion.tr
              {...props}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: props["data-row-key"] * 0.1 }}
              className="transition-all"
            >
              {children}
            </motion.tr>
          ),
        },
      }}
    />
  );
};

const data1: RankData[] = [
  {
    key: 1,
    name: "Alice",
    score: 98,
    avatar: "https://i.pravatar.cc/100?img=1",
  },
  { key: 2, name: "Bob", score: 93, avatar: "https://i.pravatar.cc/100?img=2" },
  {
    key: 3,
    name: "Charlie",
    score: 88,
    avatar: "https://i.pravatar.cc/100?img=3",
  },
];

const data2: RankData[] = [
  {
    key: 1,
    name: "Diana",
    score: 95,
    avatar: "https://i.pravatar.cc/100?img=4",
  },
  {
    key: 2,
    name: "Ethan",
    score: 90,
    avatar: "https://i.pravatar.cc/100?img=5",
  },
  {
    key: 3,
    name: "Fiona",
    score: 85,
    avatar: "https://i.pravatar.cc/100?img=6",
  },
];

const data3: RankData[] = [
  {
    key: 1,
    name: "George",
    score: 92,
    avatar: "https://i.pravatar.cc/100?img=7",
  },
  {
    key: 2,
    name: "Hannah",
    score: 89,
    avatar: "https://i.pravatar.cc/100?img=8",
  },
  { key: 3, name: "Ian", score: 84, avatar: "https://i.pravatar.cc/100?img=9" },
];
export default function WallBoardPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 to-blue-200 py-10 px-6">
      <h1 className="text-4xl font-bold text-center text-blue-800 mb-12">
        🌟 Team Rankings Wallboard
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card
          title={
            <span className="text-xl font-semibold text-blue-700">
              🏅 Top Sales
            </span>
          }
          bordered={false}
          className="shadow-xl rounded-2xl"
        >
          <AnimatedTable data={data1} />
        </Card>

        <Card
          title={
            <span className="text-xl font-semibold text-blue-700">
              🤝 Customer Service
            </span>
          }
          bordered={false}
          className="shadow-xl rounded-2xl"
        >
          <AnimatedTable data={data2} />
        </Card>

        <Card
          title={
            <span className="text-xl font-semibold text-blue-700">
              ⚙️ Productivity
            </span>
          }
          bordered={false}
          className="shadow-xl rounded-2xl"
        >
          <AnimatedTable data={data3} />
        </Card>
      </div>
    </div>
  );
}
