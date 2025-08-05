import {
  formatDateTh,
  formatDateTime,
  formatDateTimeTh,
  formatNumber,
  formatNumberWithCommas,
} from "@/utils";
import { Table, Tag } from "antd";
import React from "react";
import { ITypeDashboardCar } from "../common";
import { validatesStatus } from "../../utils";
import dayjs from "dayjs";

export interface props {
  data: ITypeDashboardCar[];
}

const TablePage: React.FC<props> = ({ data }) => {
  const columns: any = [
    {
      title: "ทะเบียนรถ",
      dataIndex: "carRegistration",
      key: "carRegistration",
    },
    {
      title: "ยี่ห้อ / รุ่น",
      dataIndex: "brand",
      key: "carBrand",
      render: (e: string, record: ITypeDashboardCar, index: number) => {
        return `${record.carBrand} / ${record.carName}`;
      },
    },
    {
      title: "วันตรวจล่าสุด",
      dataIndex: "lastCheckedAt",
      key: "lastCheckedAt",
      render: (e: string) => {
        if (!e) {
          return "-";
        }
        return formatDateTime(e);
      },
    },
    {
      title: "กำหนดถัดไป",
      dataIndex: "nextCheck",
      key: "nextCheck",
      render: (_: string, record: ITypeDashboardCar) => {
        if (!record.type) return "-";
        return record.type && record.type === "month"
          ? `${formatDateTime(record.nextDue as any)}`
          : `${formatNumber(record.nextCheck as number)} กิโลเมตร`;
      },
    },
    {
      title: "สถานะ",
      dataIndex: "nextCheck",
      key: "nextCheck",
      align: "center",
      render: (_: string, record: ITypeDashboardCar) => validatesStatus(record),
    },
    ,
  ];
  return (
    <div>
      <Table
        columns={columns}
        dataSource={data}
        // pagination={false}
        size="small"
        scroll={{ x: "max-content" }}
        rowKey={(e) => e.id}
      />
    </div>
  );
};

export default TablePage;
