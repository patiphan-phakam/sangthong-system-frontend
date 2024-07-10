import {
  Button,
  Divider,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
} from "antd";
import { ColumnType } from "antd/es/table";
import React from "react";

export interface prop {
  dataSource: any[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const OrderListTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}) => {
  const columns: TableColumnsType = [
    {
      title: " Membersoft",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: "Name",
      dataIndex: "age",
      key: "age",
      render: (id: number, row) => `${row.firstName} ${row.lastName}`,
    },
    {
      title: "ประเภทลูกค้า",
      dataIndex: "cusTypeNo",
      key: "cusTypeNo",
    },
    {
      title: "Email",
      dataIndex: "ประเภทราคา",
      key: "cusPriceNo",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Address",
      dataIndex: "address",
      key: "address",
    },
    {
      title: "Create Date",
      dataIndex: "createAt",
      key: "createAt",
    },
    {
      title: "Update Date",
      dataIndex: "updateAt",
      key: "updateAt",
    },
  ];

  return (
    <>
      <Table
        size="small"
        dataSource={dataSource}
        columns={columns}
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={(data, index?: number) => (index ? index : 1)}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
export default OrderListTable;
