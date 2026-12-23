import { tr } from "@/app/lib/pif/i18n";
import { Card, Table, TableColumnsType, TablePaginationConfig } from "antd";
import React from "react";
import { TmanagementOrderDetail, TOrderDetail } from "../../common";
import { formatNumberWithCommas } from "@/utils";

export interface prop {
  managementData: TmanagementOrderDetail;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const OrderListTable: React.FC<prop> = ({
  managementData,
  onChangePagination,
}) => {
  const columns: TableColumnsType<TOrderDetail> = [
    {
      title: tr("รหัสรายการ"),
      dataIndex: "orderDetailId",
      key: "orderDetailId",
      render: (orderId: string, row: TOrderDetail, index: number) => {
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
      title: tr("รหัสสินค้า"),
      dataIndex: "proNo",
      key: "proNo",
    },
    {
      title: tr("ชื่อสินค้า"),
      dataIndex: "proName",
      key: "proName",
    },
    {
      title: tr("จำนวน"),
      dataIndex: "proNum",
      key: "proNum",
      render(value: number) {
        return formatNumberWithCommas(value);
      },
    },
    {
      title: tr("หน่วย"),
      dataIndex: "proUnit",
      key: "proUnit",
    },
    {
      title: tr("ราคาต่อหน่วย"),
      dataIndex: "proPrice",
      key: "proPrice",
      render(value: number) {
        return formatNumberWithCommas(value);
      },
    },

    {
      title: tr("ราคารวม"),
      dataIndex: "proPriceTotal",
      key: "proPriceTotal",
      render(value: number) {
        return formatNumberWithCommas(value);
      },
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
        rowKey={(order: TOrderDetail) => order.orderId}
        scroll={{ x: "max-content" }}
      />
    </Card>
  );
};
export default OrderListTable;
