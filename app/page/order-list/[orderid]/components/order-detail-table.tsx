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
import { TmanagementOrderDetail, TOrderDetail } from "../../common";

export interface prop {
  managementData: TmanagementOrderDetail;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const OrderListTable: React.FC<prop> = ({
  managementData,
  onChangePagination,
}) => {
  const columns: TableColumnsType = [
    {
      title: "รหัสรายการ",
      dataIndex: "orderDetailId",
      key: "orderDetailId",
      render: (orderId: string, row: TOrderDetail[], index: number) => {
        if (
          managementData.pagination.current &&
          managementData.pagination.pageSize
        ) {
          return (
            managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            1 +
            index
          );
        }
      },
    },

    {
      title: "รหัสสินค้า",
      dataIndex: "proNo",
      key: "proNo",
    },
    {
      title: "ชื่อสินค้า",
      dataIndex: "proName",
      key: "proName",
    },
    {
      title: "จำนวน",
      dataIndex: "proNum",
      key: "proNum",
    },
    {
      title: "หน่วย",
      dataIndex: "proUnit",
      key: "proUnit",
    },
    {
      title: "ราคาต่อหน่วย",
      dataIndex: "proPrice",
      key: "proPrice",
    },

    {
      title: "ราคารวม",
      dataIndex: "proPriceTotal",
      key: "proPriceTotal",
    },
  ];

  return (
    <Card>
      <Table
        size="small"
        dataSource={managementData.orderDetails}
        columns={columns}
        pagination={managementData.pagination}
        onChange={onChangePagination}
        rowKey={(orderId: string) => orderId}
        scroll={{ x: "max-content" }}
      />
    </Card>
  );
};
export default OrderListTable;
