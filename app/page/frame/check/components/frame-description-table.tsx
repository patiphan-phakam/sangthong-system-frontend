import { tr } from "@/app/lib/pif/i18n";
import { Button, Table, TablePaginationConfig } from "antd";
import React, { useState } from "react";
import { TdataTransport, TmanagementDataDescription } from "../../common";
import { formatDate, formatTime } from "@/utils";
import Link from "next/link";
import { TmanageCheck } from "../page";
type Props = {
  onClickModal: (status: "create" | "edit", record: TdataTransport) => void;
  managementData: TmanageCheck;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowModalDetail: (tptlId: string) => void;
};
export const FrameDescriptionTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
  onShowModalDetail,
}) => {
  const columns: any = [
    {
      title: tr("ลำดับ"),
      dataIndex: "name",
      key: "name",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) =>
        managementData.pagination.current && managementData.pagination.pageSize
          ? (managementData.pagination.current - 1) *
              managementData.pagination.pageSize +
            index +
            1
          : "",
    },
    // {
    //   title: "รถยนต์",
    //   dataIndex: "carName",
    //   key: "carName",
    // },
    // {
    //   title: "เลขไมล์",
    //   dataIndex: "carMileage",
    //   key: "carMileage",
    // },
    // {
    //   title: "ทะเบียนรถ",
    //   dataIndex: "carRegistration",
    //   key: "carRegistration",
    // },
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
      render: (date: string) => formatDate(date),
    },
    {
      title: tr("เวลา"),
      dataIndex: "createAt",
      key: "createAt",
      align: "center",
      render: (date: string) => formatTime(date),
    },
    {
      title: tr("วันที่แก้ไข"),
      dataIndex: "createAt",
      key: "updatedAt",
      align: "center",
      render: (date: string) => formatDate(date),
    },
    {
      title: tr("เส้นทาง"),
      dataIndex: "trId",
      key: "trId",
      align: "center",
      fixed: "right",
      render: (trId: string, record: TdataTransport, index: number) => (
        <Link href={`/page/frame/check/${trId}`}>
          <Button type="link">{tr("แสดง")}</Button>
        </Link>
      ),
    },
  ];

  return (
    <div>
      <Table
        size="small"
        dataSource={managementData.dataListCheck}
        columns={columns}
        pagination={{ ...managementData.pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};
