import { tr } from "@/app/lib/pif/i18n";
import { Button, Popconfirm, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TproductData } from "../common";
import { ColumnsType } from "antd/es/table";

type Props = {
  onClickModal: (
    open: boolean,
    type: "create" | "edit" | "delete",
    record: TproductData | null
  ) => void;
  dataSource: { data: TproductData[]; total: number };
  onChangePagination: (pagination: TablePaginationConfig) => void;
  pagination: TablePaginationConfig;
  loading: boolean;
};

export const ProductTable: React.FC<Props> = ({
  onClickModal,
  dataSource,
  onChangePagination,
  pagination,
  loading,
}) => {
  const columns: ColumnsType<TproductData> = [
    {
      title: tr("รหัส"),
      dataIndex: "id",
      key: "id",
      render: (_, records, index) =>
        pagination.current && pagination.pageSize
          ? pagination.pageSize * (pagination.current - 1) + index + 1
          : null,
    },
    {
      title: tr("บาร์โค้ด"),
      dataIndex: "barcode",
      key: "barcode",
    },
    {
      title: tr("รหัสสินค้า"),
      dataIndex: "proId",
      key: "proId",
    },
    {
      title: tr("ชื่อสินค้า (ไทย)"),
      dataIndex: "nameThai",
      key: "nameThai",
    },
    {
      title: tr("ชื่ออังกฤษ"),
      dataIndex: "nameEnglish",
      key: "nameEnglish",
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "indications",
      key: "indications",
      ellipsis: true, // long text trimmed
    },
    {
      title: "TypeNo",
      dataIndex: "typeNo",
      key: "typeNo",
    },
    {
      title: tr("วันหมดอายุ"),
      dataIndex: "expired",
      key: "expired",
      render: (value) => new Date(value).toLocaleDateString(),
    },
    {
      title: "...",
      dataIndex: "id",
      key: "id",
      render: (value, record, index) => {
        return (
          <div className="flex justify-center gap-2">
            <Button
              type="primary"
              size="small"
              onClick={() => onClickModal(true, "edit", record)}
            >{tr("อัพเดต")}</Button>
            <Button
              type="primary"
              size="small"
              onClick={() => onClickModal(true, "delete", record)}
              danger
            >{tr("ลบ")}</Button>
          </div>
        );
      },
    },
  ];

  return (
    <Table
      size="small"
      dataSource={dataSource.data}
      columns={columns}
      pagination={{
        ...pagination,
        total: dataSource.total,
      }}
      onChange={onChangePagination}
      rowKey="id"
      scroll={{ x: "max-content" }}
    />
  );
};
