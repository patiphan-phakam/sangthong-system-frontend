import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TmanageDataProductBarcode } from "../common/product-barcode.type";
import { formatDateTimeTh } from "@/utils";

type Props = {
  onClickModal: (status: "create" | "edit", record: any) => void;
  managementData: TmanageDataProductBarcode;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  showDeleteConfirm: (barcodeId: string) => void;
};

export const ProductBarcodeTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  onClickModal,
  showDeleteConfirm,
}) => {
  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      width: "5%",
      render: (
        value: number,
        record: TmanageDataProductBarcode,
        index: number
      ) => {
        const current = managementData.pagination.current;
        const pageSize = managementData.pagination.pageSize;

        return index + 1 + (Number(current) - 1) * Number(pageSize);
      },
    },
    {
      title: "รหัสสินค้า",
      dataIndex: "proId",
      key: "proId",
      width: "10%",
    },
    {
      title: "รหัสบาร์โค้ด",
      dataIndex: "barcodeId",
      key: "barcodeId",
      width: "25%",
    },
    {
      title: "บาร์โค้ด",
      dataIndex: "barcode",
      key: "Barcode",
      width: "25%",
    },
    {
      title: "วันที่สร้าง",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
      render: (value: string | Date) => formatDateTimeTh(value),
    },
    {
      title: "วันที่แก้ไข",
      dataIndex: "updatedAt",
      key: "updatedAt",
      width: "10%",
      render: (value: string | Date) => formatDateTimeTh(value),
    },
    {
      title: "...",
      dataIndex: "barcodeId",
      key: "barcodeId",
      width: "10%",
      render: (
        value: string,
        record: TmanageDataProductBarcode,
        index: number
      ) => {
        return (
          <div className="flex justify-center gap-2">
            <Button
              type="primary"
              size="small"
              onClick={() => onClickModal("edit", record)}
            >{`อัพเดต`}</Button>
            <Button
              type="primary"
              size="small"
              onClick={() => showDeleteConfirm(value)}
              danger
            >{`ลบ`}</Button>
          </div>
        );
      },
    },
  ];

  return (
    <Table scroll={{ x: "max-content" }}
      size="small"
      dataSource={managementData.dataProductBarcode}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={`barcodeId`}
    />
  );
};
