import { Button, Table, TableColumnsType, TablePaginationConfig } from "antd";
import React from "react";

export interface prop {
  dataSource: any[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowEditModal: (id: number | undefined) => void;
}

export const CarManagementTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
  onShowEditModal,
}): React.ReactElement => {
  const columns: TableColumnsType<any> = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      fixed: "right",
    },
    {
      title: "Age",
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
      width: "10%",
      key: "id",
      fixed: "left",
      align: "center",
      render: (id: number) => (
        <div className=" flex space-x-2 justify-center">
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
