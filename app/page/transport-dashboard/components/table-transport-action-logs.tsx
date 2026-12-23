import { tr } from "@/app/lib/pif/i18n";
import { Table, Typography } from "antd";
import { ColumnsType, TablePaginationConfig } from "antd/es/table";
import React from "react";
import { TTransportActionDashboard } from "../common";
import dayjs from "dayjs";

export interface props {
  actionData: {
    data: TTransportActionDashboard[];
    count: number;
  };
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
      title: tr("สายขนส่ง"),
      dataIndex: "transportName",
      key: "transportName",
      render: (text) => <Typography.Text code>{text}</Typography.Text>,
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "remark",
      key: "remark",
      width: "40%",
    },
    {
      title: tr("สร้างโดย"),
      dataIndex: "createdBy",
      key: "createdBy",
    },
    {
      title: tr("เวลาที่ทำ"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => dayjs(date).format("DD/MM/YYYY HH:mm"),
    },
  ];
  return (
    <div>
      <Table scroll={{ x: "max-content" }}
        columns={actionColumns}
        dataSource={actionData.data}
        rowKey="id"
        pagination={{
          ...paginationActionData,
          pageSize: 10,
          total: actionData.count,
        }}
        className="custom-table"
        onChange={onChangePaginationActionData}
      />
    </div>
  );
};

export default TableTransportActionLogsPage;
