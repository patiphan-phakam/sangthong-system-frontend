import { tr } from "@/app/lib/pif/i18n";
import { Space, Table, Tag, Typography } from "antd";
import { ColumnsType, TablePaginationConfig } from "antd/es/table";
import React from "react";
import { TTransportDashboard } from "../common";
import { ShopOutlined, TruckOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

export interface props {
  transportData: {
    data: TTransportDashboard[];
    count: number;
  };
  paginationTransportData: TablePaginationConfig;
  onChangePaginationTransportData: (pagination: TablePaginationConfig) => void;
}

const TableTransportPage: React.FC<props> = ({
  transportData,
  paginationTransportData,
  onChangePaginationTransportData,
}): React.ReactElement => {
  const transportColumns: ColumnsType<TTransportDashboard> = [
    {
      title: tr("สายขนส่ง"),
      dataIndex: "tarnsportName",
      key: "tarnsportName",
      render: (text) => (
        <Space>
          <TruckOutlined className="text-green-600" />
          <Typography.Text strong>{text}</Typography.Text>
        </Space>
      ),
    },
    {
      title: tr("ผู้ขนส่ง"),
      dataIndex: "userId",
      key: "userId",
    },
    {
      title: tr("เวลาเริ่ม"),
      dataIndex: "startDate",
      key: "startDate",
      render: (date) => dayjs(date).format("HH:mm"),
    },
    {
      title: tr("เวลาสิ้นสุด"),
      dataIndex: "endDate",
      key: "endDate",
      render: (date) => dayjs(date).format("HH:mm"),
    },
    {
      title: tr("ร้านทั้งหมด"),
      dataIndex: "totalStores",
      key: "totalStores",
      render: (count) => (
        <Space>
          <ShopOutlined className="text-blue-600" />
          <Typography.Text>{count}</Typography.Text>
        </Space>
      ),
    },
    {
      title: tr("เหลือกี่ร้าน"),
      dataIndex: "remainingStores",
      key: "remainingStores",
      render: (count, record) => {
        const progress =
          ((record.totalStores - count) / record.totalStores) * 100;
        const color =
          progress >= 70 ? "green" : progress >= 40 ? "orange" : "red";
        return <Tag color={color}>{count}{" "}{tr("ร้าน")}</Tag>;
      },
    },
  ];

  return (
    <div>
      <Table
        columns={transportColumns}
        dataSource={transportData.data}
        rowKey="id"
        pagination={{
          ...paginationTransportData,
          pageSize: 10,
          total: transportData.count,
        }}
        className="custom-table"
        scroll={{ x: 1000 }}
        onChange={onChangePaginationTransportData}
      />
    </div>
  );
};

export default TableTransportPage;
