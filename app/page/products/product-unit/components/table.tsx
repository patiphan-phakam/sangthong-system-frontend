import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { formatDateTimeTh } from "@/utils";
import { TproductData } from "../../product/common";
import Link from "next/link";

type Props = {
  dataSource: any;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  pagination: TablePaginationConfig;
};

export const ProductTable: React.FC<Props> = ({
  dataSource,
  onChangePagination,
  pagination,
}) => {
  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      width: "5%",
      render: (value: number, record: TproductData, index: number) => {
        if (!pagination) {
          return index + 1;
        }
        const current = pagination.current;
        const pageSize = pagination.pageSize;
        return index + 1 + (Number(current) - 1) * Number(pageSize);
      },
    },
    {
      title: "สินค้า",
      dataIndex: "proId",
      key: "proId",
      width: "5%",
    },
    {
      title: "ชื่อสินค้า",
      dataIndex: "nameThai",
      key: "nameThai",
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
      title: "จัดการ",
      dataIndex: "proId",
      key: "proId",
      align: "center",
      width: "10%",
      render: (proId: string) => (
        <Link href={`/page/products/product-unit/${proId}`}>
          <Button type="primary">รายละเอียด</Button>
        </Link>
      ),
    },
  ];

  return (
    <Table scroll={{ x: "max-content" }}
      size="small"
      dataSource={dataSource}
      columns={columns}
      pagination={{
        total: pagination?.total || 0,
        current: pagination?.current || 1,
        pageSize: pagination?.pageSize || 10,
      }}
      onChange={onChangePagination}
      rowKey={`id`}
    />
  );
};
