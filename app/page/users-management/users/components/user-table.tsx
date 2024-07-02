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
import { ITUsers } from "../common";
export interface prop {
  dataSource: ITUsers[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}
const UserTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}) => {
  const columns: TableColumnsType<ITUsers> = [
    {
      title: "User",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "ชื่อ - สกุล",
      dataIndex: "age",
      key: "age",
      render: (id: number, row) => `${row.firstName} ${row.lastName}`,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Status",
      dataIndex: "accountStatus",
      key: "accountStatus",
      render: (data: string) =>
        data === "Active" ? (
          <Tag color="blue">Active</Tag>
        ) : (
          <Tag color="red">In Active</Tag>
        ),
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

    {
      title: "Actiion",
      dataIndex: "userId",
      width: "200",
      key: "userId",
      render: (userId: string) => (
        <div className=" flex space-x-2">
          <Button
            href={`/page/users-management/users/${userId}`}
            size="small"
            type="primary"
          >
            Edit
          </Button>
          {/* <Button
            onClick={() => onShowEditModal(id)}
            size="small"
            danger
            type="primary"
          >
            Delete
          </Button> */}
        </div>
      ),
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
export default UserTable;
