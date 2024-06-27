import { Button, Table, TableColumnsType, TablePaginationConfig } from "antd";
import React from "react";
import { ITypeCar } from "../common";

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
  const columns: TableColumnsType<ITypeCar> = [
    {
      title: "Name",
      dataIndex: "carName",
      key: "carName",
      fixed: "left",
    },
    {
      title: "Actiion",
      dataIndex: "id",
      width: "10%",
      key: "id",
      fixed: "right",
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
  console.log(pagination);

  return (
    <>
      <Table
        size="small"
        dataSource={dataSource}
        columns={columns}
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={(e: ITypeCar) => e.id}
      />
    </>
  );
};
