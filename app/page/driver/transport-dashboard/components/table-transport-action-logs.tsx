import { Table, Typography } from "antd";
import { ColumnsType, TablePaginationConfig } from "antd/es/table";
import React from "react";
import { TTransportActionDashboard } from "../common";
import dayjs from "dayjs";

export interface props {
  actionData: TTransportActionDashboard[];
  paginationActionData: TablePaginationConfig;
  onChangePaginationActionData: (pagination: TablePaginationConfig) => void;
}

const TableTransportActionLogsPage: React.FC<props> = ({
  actionData,
  paginationActionData,
  onChangePaginationActionData,
}): React.ReactElement => {
  const actionColumns: ColumnsType<TTransportActionDashboard> = [
    {
      title: "รหัส",
      dataIndex: "tradId",
      key: "tradId",
      render: (text) => <Typography.Text code>{text}</Typography.Text>,
    },
    {
      title: "รายละเอียด",
      dataIndex: "remark",
      key: "remark",
      width: "40%",
    },
    {
      title: "สร้างโดย",
      dataIndex: "createdBy",
      key: "createdBy",
    },
    {
      title: "เวลาที่ทำ",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => dayjs(date).format("DD/MM/YYYY HH:mm"),
    },
  ];
  return (
    <div>
      <Table
        columns={actionColumns}
        dataSource={actionData}
        rowKey="id"
        pagination={{ ...paginationActionData, pageSize: 10 }}
        className="custom-table"
        onChange={onChangePaginationActionData}
      />
    </div>
  );
};

export default TableTransportActionLogsPage;
