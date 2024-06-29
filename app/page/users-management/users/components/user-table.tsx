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
  onShowEditModal: (id: number | undefined) => void;
}
const UserTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
  onShowEditModal,
}) => {
  const columns: TableColumnsType<ITUsers> = [
    {
      title: "User",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "Name",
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
      dataIndex: "activeStatus",
      key: "activeStatus",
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
      />
    </>
  );
};
export default UserTable;
