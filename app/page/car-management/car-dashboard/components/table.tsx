import { formatDateTimeTh } from "@/utils";
import { Table, Tag } from "antd";
import React from "react";

export interface props {
  data: {
    carBrand: string;
    carId: string;
    carMileage: number;
    carModel: string;
    carName: string;
    carRegistration: string;
    carStart: string;
    checkStatus: string;
    createAt: string | Date;
    id: number;
    nextCheck: number | null;
    nextDue: Date | null;
    status: boolean;
    updateAt: string | Date;
  }[];
}

const TablePage: React.FC<props> = ({ data }) => {
  const columns = [
    {
      title: "ทะเบียนรถ",
      dataIndex: "carRegistration",
      key: "carRegistration",
    },
    {
      title: "ยี่ห้อ / รุ่น",
      dataIndex: "brand",
      key: "carBrand",
      render: (
        e: string,
        record: {
          carBrand: string;
          carId: string;
          carMileage: number;
          carModel: string;
          carName: string;
          carRegistration: string;
          carStart: string;
          checkStatus: string;
          createAt: string | Date;
          id: number;
          nextCheck: number | null;
          nextDue: Date | null;
          status: boolean;
          updateAt: string | Date;
        },
        index: number
      ) => {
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
        return formatDateTimeTh(e);
      },
    },
    {
      title: "รอบถัดไป",
      dataIndex: "nextCheck",
      key: "nextCheck",
      render: (
        _: string,
        record: {
          carBrand: string;
          carId: string;
          carMileage: number;
          carModel: string;
          carName: string;
          carRegistration: string;
          carStart: string;
          checkStatus: string;
          createAt: string | Date;
          id: number;
          nextCheck: number | null;
          nextDue: Date | null;
          status: boolean;
          updateAt: string | Date;
        }
      ) => {
        let color = "default";
        let text = "normal";

        const nextCheck =
          record.nextCheck !== null ? Number(record.nextCheck) : null;
        const nextDue = record.nextDue !== null ? Number(record.nextDue) : null;

        // ครบกำหนดพอดี
        if (nextCheck === 0 || nextDue === 0) {
          color = "volcano";
          text = "due";
        }
        // ใกล้ถึงรอบ
        else if (
          (nextCheck !== null && nextCheck > 0 && nextCheck <= 1000) ||
          (nextDue !== null && nextDue > 0 && nextDue <= 30)
        ) {
          color = "gold";
          text = "soon";
        }
        // เกินกำหนด
        else if (
          (nextCheck !== null && nextCheck < 0) ||
          (nextDue !== null && nextDue < 0)
        ) {
          color = "red";
          text = "overdue";
        }

        return <Tag color={color}>{text}</Tag>;
      },
    },
  ];
  return (
    <div>
      <Table
        columns={columns}
        dataSource={data}
        pagination={false}
        size="small"
        rowKey={(e) => e.id}
      />
    </div>
  );
};

export default TablePage;
