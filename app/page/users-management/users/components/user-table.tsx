import {
  Button,
  Divider,
  Table,
  TableColumnsType,
  TablePaginationConfig,
} from "antd";
import { ColumnType } from "antd/es/table";
import React from "react";
export interface prop {
  dataSource: any[];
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
  const columns: TableColumnsType<any> = [
    {
      title: "User",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "Name",
      dataIndex: "age",
      key: "age",
    },
    {
      title: "Address",
      dataIndex: "address",
      key: "address",
    },
    {
      title: "Actiion",
      dataIndex: "id",
      width: "200",
      key: "id",
      render: (id: number) => (
        <div className=" flex space-x-2">
          <Button
            onClick={() => onShowEditModal(id)}
            size="small"
            type="primary"
          >
            Edit
          </Button>
          <Button
            onClick={() => onShowEditModal(id)}
            size="small"
            danger
            type="primary"
          >
            Delete
          </Button>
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
      />
    </>
  );
};
export default UserTable;
