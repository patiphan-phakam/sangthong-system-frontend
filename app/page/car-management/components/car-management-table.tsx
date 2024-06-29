import { Button, Table, TableColumnsType, TablePaginationConfig } from "antd";
import React from "react";
import { ITypeCar } from "../common";

export interface prop {
  dataSource: any[];
  pagination: TablePaginationConfig;
  loading: boolean;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowEditModal: (form: ITypeCar | undefined, status: boolean) => void;
  onShowDeleteModal: (carId: string | undefined) => void;
}

export const CarManagementTable: React.FC<prop> = ({
  dataSource,
  pagination,
  loading,
  onChangePagination,
  onShowEditModal,
  onShowDeleteModal,
}): React.ReactElement => {
  const columns: TableColumnsType<ITypeCar> = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      fixed: "left",
    },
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
      render: (id: number, row: ITypeCar) => (
        <div className=" flex space-x-2 justify-center">
          <Button
            onClick={() => onShowEditModal(row, true)}
            size="small"
            type="primary"
          >
            Edit
          </Button>
          <Button
            onClick={() => onShowDeleteModal(row.carId)}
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
        loading={loading}
        columns={columns}
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={(e: ITypeCar) => e.id}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
