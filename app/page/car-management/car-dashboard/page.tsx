"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import { Card, Col, Row, Typography } from "antd";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import dayjs from "dayjs";
import AlertPage from "./components/alert";
import TablePage from "./components/table";
import CaountsPage from "./components/counts";
import ChartPage from "./components/chart";
import CarDashboardService from "./services";
import { ITypeDashboardCar } from "./common";

const { Title } = Typography;

export default function Page() {
  const useAuth = useAxiosAuth();
  const cardashboardservice = CarDashboardService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [dataManage, setDataManage] = useState<{
    data: ITypeDashboardCar[];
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
        <Title level={3}>{`Dashbaord Cars`}</Title>
        <CaountsPage dataManage={dataManage} />
        <Card title={tr("แจ้งเตือน")} className="mb-6">
          <AlertPage data={dataManage.data} />
        </Card>
        <Row gutter={16}>
          <Col xs={24} lg={16}>
            <Card title={tr("รายการรถที่ถึงรอบตรวจสภาพ")}>
              <TablePage data={dataManage.data} />
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card title={tr("แนวโน้มการตรวจสภาพ")}>
              {dataManage.data.length > 0 ? (
                <ChartPage data={dataManage.data} />
              ) : null}
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}
