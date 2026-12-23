import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Divider,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
} from "antd";
import { ColumnType } from "antd/es/table";
import React from "react";
import { TmanagementOrder, TOrder } from "../common";
import { formatDateTimeTh, formatNumberWithCommas } from "@/utils";

export interface prop {
  managementData: TmanagementOrder;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const OrderListTable: React.FC<prop> = ({
  managementData,
  onChangePagination,
}) => {
  const columns: TableColumnsType<TOrder> = [
    {
      title: tr("รหัสคำสั่งซื้อ"),
      dataIndex: "orderId",
      key: "orderId",
    },
    {
      title: tr("วันที่สั่งซื้อ"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) => formatDateTimeTh(value),
    },
    {
      title: tr("รหัสลูกค้า"),
      dataIndex: "cusNo",
      key: "cusNo",
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: tr("ชื่อลูกค้า"),
      dataIndex: "cusName",
      key: "cusName",
    },
    {
      title: tr("ราคารวม"),
      dataIndex: "totalPrice",
      key: "totalPrice",
      render(value: number) {
        return formatNumberWithCommas(value);
      },
    },

    {
      title: tr("รายละเอียด"),
      dataIndex: "orderId",
      key: "orderId",
      render: (orderId: string) => (
        <Button
          href={`/page/order-list/${orderId}`}
          size="small"
          type="primary"
        >{tr("รายละเอียด")}</Button>
      ),
    },
  ];

  return (
    <Card>
      <Table
        size="small"
        dataSource={managementData.orders}
        columns={columns}
        pagination={{ ...managementData.pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={(order: TOrder) => order.orderId}
        scroll={{ x: "max-content" }}
      />
    </Card>
  );
};
export default OrderListTable;
