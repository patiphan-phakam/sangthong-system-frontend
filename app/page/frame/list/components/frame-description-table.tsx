import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Checkbox,
  Popconfirm,
  Table,
  TablePaginationConfig,
} from "antd";
import React, { useState } from "react";
import { TdataTransport, TmanagementDataDescription } from "../../common";
import { formatDate, formatTime } from "@/utils";
import Link from "next/link";
import { Key } from "antd/es/table/interface";
type Props = {
  onClickModal: (status: "create" | "edit", record: TdataTransport) => void;
  managementData: TmanagementDataDescription;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowModalDetail: (tptlId: string) => void;
  selectedFrames: TdataTransport[];
  setSelectedFrames: (selectedFrames: TdataTransport[]) => void;
  onDeleteFrame: (frameId: string) => void;
};
export const FrameDescriptionTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
  onShowModalDetail,
  selectedFrames,
  setSelectedFrames,
  onDeleteFrame,
}) => {
  const columns: any = [
    {
      title: "",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) => (
        <Checkbox
          checked={selectedFrames.find((data) => data.id === id) ? true : false}
          onChange={(e) => {
            rowSelection(id, record, e.target.checked);
          }}
        />
      ),
    },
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
      dataIndex: "tptlName",
      key: "tptlName",
    },

    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createdAt",
      key: "createdAt",
      align: "center",
      render: (date: string) => formatDate(date),
    },
    {
      title: tr("เวลา"),
      dataIndex: "createdAt",
      key: "createdAt",
      align: "center",
      render: (date: string) => formatTime(date),
    },
    {
      title: tr("วันที่แก้ไข"),
      dataIndex: "updatedAt",
      key: "updatedAt",
      align: "center",
      render: (date: string) => formatDate(date),
    },
    {
      title: tr("เส้นทาง"),
      dataIndex: "frameId",
      key: "frameId",
      align: "center",
      render: (frameId: string, record: TdataTransport, index: number) => (
        <Link href={`/page/frame/${frameId}`}>
          <Button type="link">{tr("แสดง")}</Button>
        </Link>
      ),
    },
    {
      title: tr("ลบ"),
      dataIndex: "frameId",
      key: "delete",
      align: "center",
      render: (frameId: string) => (
        <Popconfirm
          title={tr("ลบข้อมูลขึ้นโครง")}
          description={tr("ต้องการลบข้อมูลนี้ใช่หรือไม่ ?")}
          onConfirm={() => onDeleteFrame(frameId)}
          okText={tr("ใช่")}
          cancelText={tr("ยกเลิก")}
        >
          <Button type="link" danger>{tr("ลบ")}</Button>
        </Popconfirm>
      ),
    },
  ];
  const rowSelection = (id: number, record: TdataTransport, check: Boolean) => {
    if (check) {
      const value = selectedFrames.find((data) => data.id === id);
      if (!value) {
        setSelectedFrames([...selectedFrames, record]);
      }
    } else {
      const newSelectedFrames = selectedFrames.filter(
        (selectedFrame) => selectedFrame.id !== id
      );
      setSelectedFrames(newSelectedFrames);
    }
  };
  return (
    <div>
      <Table
        size="small"
        dataSource={managementData.dataTransport}
        columns={columns}
        pagination={{ ...managementData.pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
        // rowSelection={rowSelection}
      />
    </div>
  );
};
