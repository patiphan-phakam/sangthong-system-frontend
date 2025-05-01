import { Button, Table, TablePaginationConfig } from "antd";
import React, { useState } from "react";
import { TdataTransport, TmanagementDataDescription } from "../../common";
import { formatDate, formatTime } from "@/utils";
import Link from "next/link";
type Props = {
  onClickModal: (status: "create" | "edit", record: TdataTransport) => void;
  managementData: TmanagementDataDescription;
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
      title: "ลำดับ",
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
      title: "ชื่อสายขนส่ง",
      dataIndex: "tptlName",
      key: "tptlName",
    },
    {
      title: "วันที่สร้าง",
      dataIndex: "createdAt",
      key: "createdAt",
      align: "center",
      render: (date: string) => formatDate(date),
    },
    {
      title: "เวลา",
      dataIndex: "createdAt",
      key: "createdAt",
      align: "center",
      render: (date: string) => formatTime(date),
    },
    {
      title: "วันที่แก้ไข",
      dataIndex: "updatedAt",
      key: "updatedAt",
      align: "center",
      render: (date: string) => formatDate(date),
    },
    {
      title: "เส้นทาง",
      dataIndex: "frameId",
      key: "frameId",
      align: "center",
      fixed: "right",
      render: (frameId: string, record: TdataTransport, index: number) => (
        <Link href={`/page/frame/check/${frameId}`}>
          <Button type="link">แสดง</Button>
        </Link>
      ),
    },
  ];

  return (
    <div>
      <Table
        size="small"
        dataSource={managementData.dataTransport}
        columns={columns}
        pagination={managementData.pagination}
        onChange={onChangePagination}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};
