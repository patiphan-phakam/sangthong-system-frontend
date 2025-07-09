import { Avatar, Badge, Card, Table } from "antd";
import { ColumnsType } from "antd/es/table";
import { motion } from "framer-motion";
import React from "react";
import { IWallboardType, RankData } from "../common";
import { getMedal } from "../utils";

export interface props {
  data: IWallboardType[];
}

export const TableEfficiency: React.FC<props> = ({
  data,
}): React.ReactElement => {
  const createColumns = (): ColumnsType<IWallboardType> => [
    {
      title: "อันดับ",
      dataIndex: "key",
      key: "key",
      width: 80,
      align: "center",
      render: (text) => <div className="text-center">{getMedal(text)}</div>,
    },
    {
      title: "ชื่อ",
      dataIndex: "fullName",
      key: "fullName",
      render: (text, record) => (
        <div className="flex items-center gap-3">
          {/* <Avatar
            src={record.avatar}
            size={40}
            className="border-2 border-green-200 shadow-sm"
          /> */}
          <span className="font-medium text-gray-800">{text}</span>
        </div>
      ),
    },
    {
      title: "คะแนน",
      dataIndex: "itemCount",
      key: "itemCount",
      width: 100,
      render: (score) => (
        <div className="flex justify-center">
          <Badge
            count={score}
            style={{
              backgroundColor: "linear-gradient(135deg, #10b981, #059669)",
              boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)",
            }}
            className="text-base font-semibold"
          />
        </div>
      ),
    },
  ];

  const AnimatedTable = ({ data }: { data: IWallboardType[] }) => {
    const columns = createColumns();
    return (
      <Table
        columns={columns}
        dataSource={data}
        pagination={false}
        rowKey="key"
        size="middle"
        className="modern-table"
        components={{
          body: {
            row: ({ children, ...props }: any) => (
              <motion.tr
                {...props}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.5,
                  delay: props["data-row-key"] * 0.1,
                }}
                className="hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 transition-all duration-300 border-b border-green-100"
              >
                {children}
              </motion.tr>
            ),
          },
        }}
      />
    );
  };

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
      >
        <Card
          title={
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xl">🤝</span>
              </div>
              <span className="text-xl font-bold text-gray-800">
                {`เช็คของ`}
              </span>
            </div>
          }
          bordered={false}
          className="shadow-2xl rounded-3xl border-0 overflow-hidden bg-white/80 backdrop-blur-sm hover:shadow-3xl transition-all duration-300"
          headStyle={{
            background: "linear-gradient(135deg, #f0fdf4, #dcfce7)",
            borderBottom: "1px solid #d1fae5",
          }}
        >
          <AnimatedTable data={data} />
        </Card>
      </motion.div>
    </div>
  );
};
