import { tr } from "@/app/lib/pif/i18n";
import { Button, Table, TableColumnsType, TablePaginationConfig } from "antd";
import React from "react";

export interface prop {
  dataSource: any[];
  pagination: TablePaginationConfig;
  loading: boolean;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowEditModal: (form: any | undefined, status: boolean) => void;
  onShowDeleteModal: (carId: string | undefined) => void;
}

export const ProductTypeTable: React.FC<prop> = ({
  dataSource,
  pagination,
  loading,
  onChangePagination,
  onShowEditModal,
  onShowDeleteModal,
}) => {
  const columns: TableColumnsType<any> = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      fixed: "left",
      align: "center",
      width: "5%",
      render: (value: number, row: any, index: number) => {
        return (
          index +
          1 +
          (Number(pagination.current) - 1) * Number(pagination.pageSize)
        );
      },
    },
    {
      title: tr("ชื่อประเภทสินค้า"),
      dataIndex: "name",
      key: "name",
      fixed: "left",
    },
    {
      title: tr("จัดการ"),
      dataIndex: "id",
      width: "10%",
      key: "id",
      fixed: "right",
      align: "center",
      render: (id: number, row: any) => (
        <div className=" flex space-x-2 justify-center">
          <Button
            onClick={() => onShowEditModal(row, true)}
            size="small"
            type="primary"
          >
            {tr("แก้ไข")}
          </Button>
          <Button
            onClick={() => onShowDeleteModal(row.proTypeNo)}
            size="small"
            danger
            type="primary"
          >
            {tr("ลบ")}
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
        pagination={{ ...pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={(e: any) => e.id}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
