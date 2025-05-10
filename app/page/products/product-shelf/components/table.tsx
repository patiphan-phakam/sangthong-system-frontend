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
      title: "Shelf",
      dataIndex: "shelfId",
      key: "shelfId",
      width: "20%",
    },
    {
      title: "Pro",
      dataIndex: "proId",
      key: "proId",
      width: "20%",
    },
    {
      title: "Level",
      dataIndex: "level",
      key: "level",
      width: "5%",
    },
    {
      title: "CreateAt",
      dataIndex: "createdAt",
      key: "createdAt",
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
      rowKey={`id`}
    />
  );
};
