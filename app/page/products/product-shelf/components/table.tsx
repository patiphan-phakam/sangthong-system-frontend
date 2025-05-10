import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TmanageDataProductShelf } from "../common/product-barcode.type";
import { formatDateTimeTh } from "@/utils";

type Props = {
  onClickModal: (status: "create" | "edit", record: any) => void;
  managementData: TmanageDataProductShelf;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};

export const ProductShelfTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
}) => {
  const columns = [
    {
      title: "ProId",
      dataIndex: "proId",
      key: "proId",
      width: "10%",
    },
    {
      title: "BarcodeId",
      dataIndex: "barcodeId",
      key: "barcodeId",
      width: "25%",
    },
    {
      title: "Barcode",
      dataIndex: "barcode",
      key: "Barcode",
      width: "25%",
    },
    {
      title: "CreateAt",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
      render: (value: string | Date) => formatDateTimeTh(value),
    },
    {
      title: "UpdateAt",
      dataIndex: "updatedAt",
      key: "updatedAt",
      width: "10%",
      render: (value: string | Date) => formatDateTimeTh(value),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataProductShelf}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={`barcodeId`}
    />
  );
};
