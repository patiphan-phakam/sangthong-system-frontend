import { tr } from "@/app/lib/pif/i18n";
import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TmanageDataProductShelf } from "../common/product-barcode.type";
import { formatDateTimeTh } from "@/utils";

type Props = {
  onClickModal: (status: "create" | "edit", record: any) => void;
  managementData: TmanageDataProductShelf;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  showDeleteConfirm: (id: string) => void;
};

export const ProductShelfTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
  showDeleteConfirm,
}) => {
  const columns: any = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      width: "5%",
      render: (
        value: number,
        record: TmanageDataProductShelf,
        index: number
      ) => {
        const current = managementData.pagination.current;
        const pageSize = managementData.pagination.pageSize;

        return index + 1 + (Number(current) - 1) * Number(pageSize);
      },
    },
    {
      title: tr("ชั้นวาง"),
      dataIndex: "shelfId",
      key: "shelfId",
      width: "20%",
    },
    {
      title: tr("สินค้า"),
      dataIndex: "proId",
      key: "proId",
      width: "20%",
    },
    {
      title: tr("ชั้น"),
      dataIndex: "level",
      key: "level",
      width: "5%",
    },
    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
      render: (value: string | Date) => formatDateTimeTh(value),
    },
    {
      title: "...",
      dataIndex: "id",
      key: "id",
      width: "10%",
      render: (
        value: string,
        record: TmanageDataProductShelf,
        index: number
      ) => {
        return (
          <div className="flex justify-center gap-2">
            <Button
              type="primary"
              size="small"
              onClick={() => onClickModal("edit", record)}
            >{tr("อัพเดต")}</Button>
            <Button
              type="primary"
              size="small"
              onClick={() => showDeleteConfirm(value)}
              danger
            >{tr("ลบ")}</Button>
          </div>
        );
      },
    },
  ];

  return (
    <Table scroll={{ x: "max-content" }}
      size="small"
      dataSource={managementData.dataProductShelf}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={`id`}
    />
  );
};
