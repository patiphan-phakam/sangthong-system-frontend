import {
  Avatar,
  Button,
  Table,
  TableColumnsType,
  TablePaginationConfig,
  Tag,
  Tooltip,
} from "antd";
import React from "react";
import { ITypeCarActivity } from "../common";
import { CarActivityModalDetail } from "./car-activity-modal-detail";
import { formatNumber } from "@/utils";

export interface prop {
  dataSource: ITypeCarActivity[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onShowEditModal: (
    form: ITypeCarActivity | undefined,
    status: boolean
  ) => void;
  onShowDeleteModal: (carId: string | undefined) => void;
}

export const CarActivityTable: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
  onShowEditModal,
  onShowDeleteModal,
}): React.ReactElement => {
  const columns: TableColumnsType<ITypeCarActivity> = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      fixed: "left",
      align: "center",
      width: "5%",
      render: (value: number, row: ITypeCarActivity, index: number) => {
        return (
          index +
          1 +
          (Number(pagination.current) - 1) * Number(pagination.pageSize)
        );
      },
    },
    {
      title: "ชื่อการจัดการ",
      dataIndex: "name",
      key: "carName",
      fixed: "left",
    },

    {
      title: "รอบที่เลือก",
      dataIndex: "wayOfCalculator",
      key: "wayOfCalculator",
      render: (e: string) => (e === "day" ? "เดือน" : "เลขไมล์"),
    },
    {
      title: "เลขไมล์ / เดือน",
      dataIndex: "numbersOrDays",
      key: "numbersOrDays",
      render: (e: number, event: ITypeCarActivity) =>
        event.wayOfCalculator === "day" ? `${e} เดือน` : formatNumber(e),
    },

    {
      title: "การจัดการ",
      dataIndex: "id",
      width: "10%",
      key: "id",
      fixed: "right",
      align: "center",
      render: (id: number, row: ITypeCarActivity) => (
        <div className=" flex space-x-2 justify-center">
          <Button
            onClick={() => onShowEditModal(row, true)}
            size="small"
            type="primary"
          >
            {`แก้ไข`}
          </Button>
          <Button
            onClick={() => onShowDeleteModal(row.acId)}
            size="small"
            danger
            type="primary"
          >
            {`ลบ`}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Table
        size="small"
        dataSource={dataSource}
        columns={columns}
        pagination={{ ...pagination, showSizeChanger: true }}
        onChange={onChangePagination}
        rowKey={(e: ITypeCarActivity) => e.acId}
        scroll={{ x: "max-content" }}
      />
    </>
  );
};
