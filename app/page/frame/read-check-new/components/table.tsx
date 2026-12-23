import { tr } from "@/app/lib/pif/i18n";
import { formatDate, formatDateTime } from "@/utils";
import { Button, Table, TablePaginationConfig } from "antd";
import Link from "next/link";
import React from "react";

export interface props {
  frameData: { data: any[]; total: number };
  pagination: any;
  onChangePagination: any;
}

const TableReadCheck: React.FC<props> = ({
  frameData,
  pagination,
  onChangePagination,
}) => {
  const columns: any = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (id: number, record: any, index: number) =>
        pagination.current && pagination.pageSize
          ? (pagination.current - 1) * pagination.pageSize + index + 1
          : "",
    },

    {
      title: tr("ชื่อสายขนส่ง"),
      dataIndex: "detailNames",
      key: "detailNames",
    },

    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createAt",
      key: "createAt",
      align: "center",
      render: (date: string) => formatDateTime(date),
    },
    {
      title: tr("วันที่แก้ไข"),
      dataIndex: "updateAt",
      key: "updateAt",
      align: "center",
      render: (date: string) => formatDateTime(date),
    },
    {
      title: tr("เส้นทาง"),
      dataIndex: "trId",
      key: "trId",
      align: "center",
      render: (trId: string, record: any, index: number) => {
        return (
          <Link href={`/page/frame/read-check-new/${trId}`}>
            <Button type="link">{tr("ไปหน้าถัดไป")}</Button>
          </Link>
        );
      },
    },
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={frameData.data}
        columns={columns}
        pagination={{
          ...pagination,
          total: frameData.total,
          showSizeChanger: true,
        }}
        onChange={onChangePagination}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TableReadCheck;
