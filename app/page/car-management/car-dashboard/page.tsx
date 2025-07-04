"use client";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import React, { useEffect, useState } from "react";
import CarDashboardService from "./services";

import { Card, Col, Row, Table, Tag, Typography, Alert } from "antd";
import dayjs from "dayjs";
import { formatDateTimeTh } from "@/utils";

const { Title } = Typography;

export default function Page() {
  const useAuth = useAxiosAuth();
  const cardashboardservice = CarDashboardService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [dataManage, setDataManage] = useState<{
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
    count: number;
    countUse: number;
    findOver: number;
    nearCheck: number;
  }>({
    data: [],
    count: 0,
    countUse: 0,
    findOver: 0,
    nearCheck: 0,
  });
  useEffect(() => {
    if (loading) fecthData();
  }, [loading]);

  const summaryData = [
    {
      title: "รถทั้งหมด",
      value: dataManage.count,
      icon: "🚗",
      bg: "bg-blue-100 text-blue-600",
    },
    {
      title: "สามารถใช้งานได้",
      value: dataManage.countUse,
      icon: "🚗",
      bg: "bg-green-100 text-green-600",
    },
    {
      title: "จะถึงรอบเช็ค",
      value: dataManage.nearCheck,
      icon: "⏰",
      bg: "bg-yellow-100 text-yellow-600",
    },
    {
      title: "เกินกำหนดตรวจสภาพ",
      value: dataManage.findOver,
      icon: "❗",
      bg: "bg-red-100 text-red-600",
    },
  ];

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

  const fecthData = async () => {
    const response = await cardashboardservice.findAll();
    const findOver = response.carsWithDueStatus.filter(
      (e) => Number(e.nextCheck) < 0 || Number(e.nextDue) < 0
    );
    const today = dayjs();
    const findNearDue = response.carsWithDueStatus.filter((car) => {
      if (!car.nextCheck || !car.updateAt) return false;
      const daysLeft = dayjs(car.nextDue).diff(today, "day");
      const mileLeft = Number(car.nextCheck) - Number(car.carMileage);
      return (
        (daysLeft <= 30 && daysLeft >= 0) || (mileLeft >= 0 && mileLeft <= 1000)
      );
    });
    setDataManage({
      data: response.carsWithDueStatus,
      count: response.carCount,
      countUse: response.carStatus,
      findOver: findOver.length,
      nearCheck: findNearDue.length,
    });
    setLoading(false);
  };
  return (
    <div>
      <div className="p-4 md:p-6 lg:p-10 bg-gray-50 min-h-screen">
        <Title level={3}>Dashbaord Cars</Title>
        <Row gutter={[16, 16]} className="mb-6">
          {summaryData.map((item, idx) => (
            <Col xs={24} sm={12} lg={6} key={idx}>
              <Card styles={{ body: { padding: 16 } }}>
                <Row align="middle" gutter={[12, 0]}>
                  <Col>
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${item.bg}`}
                    >
                      <span className="text-2xl">{item.icon}</span>
                    </div>
                  </Col>
                  <Col>
                    <div className="text-gray-500 text-sm leading-none">
                      {item.title}
                    </div>
                    <div className="text-xl font-semibold leading-tight">
                      {item.value}
                    </div>
                  </Col>
                </Row>
              </Card>
            </Col>
          ))}
        </Row>

        <Card title="แจ้งเตือน" className="mb-6">
          <Alert
            message="รถทะเบียน 1กข 1234 ครบกำหนดตรวจสภาพวันนี้"
            type="warning"
            className="mb-2"
          />
          <Alert
            message="รถทะเบียน 3งจ 9012 เกินกำหนดตรวจสภาพมาแล้ว 3 วัน"
            type="error"
          />
        </Card>
        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Card title="รายการรถที่ถึงรอบตรวจสภาพ">
              <Table
                columns={columns}
                dataSource={dataManage.data}
                pagination={false}
                size="small"
                rowKey={(e) => e.id}
              />
            </Card>
          </Col>

          <Col xs={24} lg={12}>
            <Card title="แนวโน้มการตรวจสภาพ">
              <div className="h-40 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                กราฟแท่งแสดงจำนวนตรวจสภาพ
              </div>
              <div className="mt-4 h-40 bg-green-100 rounded-xl flex items-center justify-center text-green-600">
                กราฟวงกลมแสดงสถานะรถ
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}
