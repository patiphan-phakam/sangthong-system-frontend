import { Button, Table, TablePaginationConfig } from "antd";
import React from "react";
import { TdataTransport, TmanagementData } from "../common";
import { formatDate } from "@/utils";

type Props = {
  onClickModal: (
    status: "create" | "edit" | "delete",
    record: TdataTransport
  ) => void;
  onManageLine: (tptlId: string) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};
export const TransportTable: React.FC<Props> = ({
  onClickModal,
  onManageLine,
  managementData,
  onChangePagination,
}) => {
  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "name",
      key: "name",
      width: 50,
      align: "center",
      render: (id: number, record: TdataTransport, index: number) =>
        managementData.pagination.current && managementData.pagination.pageSize
          ? (managementData.pagination.current - 1) *
              managementData.pagination.pageSize +
            index +
            1
          : "",
    },
    {
      title: "ชื่อสายขนส่ง",
      dataIndex: "name",
      key: "name",
      width: 200,
    },
    {
      title: "ลำดับสาย",
      dataIndex: "level",
      key: "level",
      align: "center",
      width: 100,
    },
    {
      title: "วันที่สร้าง",
      dataIndex: "createdAt",
      key: "createdAt",
      align: "center",
      render: (date: string) => formatDate(date),
      width: 100,
    },
    {
      title: "วันที่แก้ไข",
      dataIndex: "updatedAt",
      key: "updatedAt",
      align: "center",
      width: 100,
      render: (date: string) => formatDate(date),
    },
    {
      title: "เส้นทาง",
      dataIndex: "tptlId",
      key: "tptlId",
      align: "center",
      width: 100,
      render: (tptlId: string) => (
        <Button type="link" href={`/page/transportation-line/${tptlId}`}>
          แสดง
        </Button>
      ),
    },
    {
      title: "ดำเนินการ",
      dataIndex: "id",
      width: 100,
      align: "center",
      key: "id",
      render: (id: number, record: TdataTransport) => (
        <div className=" justify-center flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickModal("edit", record)}
          >
            แก้ไข
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={() => onManageLine(record.tptlId)}
          >
            จัดการ
          </Button>
          <Button
            size="small"
            type="primary"
            danger
            onClick={() => onClickModal("delete", record)}
          >
            ลบ
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataTransport}
      columns={columns}
      pagination={{
        ...managementData.pagination,
        total: managementData.dataTransportCount,
        showSizeChanger: true,
      }}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: 750 }}
    />
  );
};
