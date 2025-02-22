"use client";
import { Card, Form, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import { TranspotsFilters } from "./components/transpot-filter";
import TranspotsTables from "./components/transpot-table";
import { TdataTransport, TdataTransportCreateDto } from "../../frame/common";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ITypeCar } from "../../car-management/cars/common";
import dayjs from "dayjs";

const TranspotsPage: React.FC = ({}): React.ReactElement => {
  const [formFilter] = Form.useForm();
  const useAxiosAuth = UseAxiosAuth();
  const carServices = CarServices(useAxiosAuth);
  const transportationServices = TransportationServices(useAxiosAuth);
  const [carDetails, setCarDetails] = useState<ITypeCar[]>([]);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [dataSource, setDataSource] = useState<any>([]);

  useEffect(() => {
    if (loading) fethData();
  }, [loading]);

  const fethData = async () => {
    const data = {
      data: [
        {
          id: 6,
          frameId: "ecd2b5ae-77c4-423a-b927-c9ea92ae18d5",
          carId: "00210e8b-b65a-4485-b686-323f459fb0af",
          frameStatus: "COMPLETE",
          userId: "87b3af29-69be-487e-bb7a-6f5d52875a4b",
          createdAt: "2025-02-22T08:31:35.304Z",
          updatedAt: "2025-02-22T08:31:35.304Z",
          tptlId: "d345bba8-af43-4a9e-8fec-3afef651a24f",
          carName: "TOYOTA-REVO",
          tptlName: "ลำนารายณ์(3)",
          carMileage: 1,
          carRegistration: "ST-5534",
        },
      ],
      total: 1,
    };
    setDataSource(data);
    setLoading(false);
  };

  useEffect(() => {
    getConfig();
  }, []);

  const getConfig = async () => {
    const cars = await carServices.findCarOptions();
    const transportations =
      await transportationServices.findTransportsOptions();
    setCarDetails(cars);
    setTransportations(transportations);
  };

  const onFilter = (event: TdataTransportCreateDto) => {
    let params = {};
    if (event.tptlName) {
      params = { ...params, tptlName: { contains: event.tptlName } };
    }
    if (event.carName) {
      params = { ...params, carName: { contains: event.carName } };
    }
    if (event.createdAt && event.createdAt[0] && event.createdAt[1]) {
      params = {
        ...params,
        createdAt: {
          gte: dayjs(event.createdAt[0]).toISOString(),
          lte: dayjs(event.createdAt[1]).toISOString(),
        },
      };
    }
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
  };
  return (
    <div>
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">สายขนส่ง</div>
          </div>
        }
        styles={{ body: { padding: 15 } }}
      >
        <TranspotsFilters
          formFilter={formFilter}
          onFilter={onFilter}
          carDetails={carDetails}
          transportations={transportations}
        />
      </Card>
      <div>
        <Card styles={{ body: { padding: 5 } }}>
          <TranspotsTables
            onChangePagination={onChangePagination}
            pagination={pagination}
            dataSource={dataSource}
          />
        </Card>
      </div>
    </div>
  );
};

export default TranspotsPage;
