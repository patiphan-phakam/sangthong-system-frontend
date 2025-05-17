"use client";
import { Card, Form, Modal, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import { TranspotsFilters } from "./components/transpot-filter";
import TranspotsTables from "./components/transpot-table";
import {
  TdataTransport,
  TdataTransportCreateDto,
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "../../frame/common";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ITypeCar } from "../../car-management/cars/common";
import dayjs from "dayjs";
import FrameServices from "../../frame/services/index.service";
import DriverServices from "../services/index.service";
import TranspotsBillTables from "./components/transpot-bill-table";
import { TDriverCreateDto, TDriverDetailCreateDto } from "../common";
import { useRouter } from "next/navigation";
const TranspotsPage: React.FC = ({}): React.ReactElement => {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();

  const [formFilter] = Form.useForm();
  const carServices = CarServices(useAxiosAuth);
  const transportationServices = TransportationServices(useAxiosAuth);
  const frameservices = FrameServices(useAxiosAuth);
  const driverServices = DriverServices(useAxiosAuth);

  const [carDetails, setCarDetails] = useState<ITypeCar[]>([]);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [dataSource, setDataSource] = useState<{
    data: TransportationRouteListCheck[];
    total: number;
  }>({ data: [], total: 0 });

  const [billPagination, setBillPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [billDataSource, setBillDataSource] = useState<{
    data: TransportationRouteListCheckDetail[];
    total: number;
  }>({ data: [], total: 0 });
  const [search, setSearch] = useState<any>({});
  useEffect(() => {
    if (loading) fethData();
  }, [loading]);

  const fethData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const transportations =
      await frameservices.transportationRouteListFromDriver(take, skip, search);
    if (transportations) {
      setDataSource(transportations);
      setPagination({ ...pagination, total: transportations.total });
    }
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
    setSearch(params);
    setLoading(true);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
  };
  async function onShowBillList(trid: string) {
    const skip =
      (Number(billPagination.current) - 1) * Number(billPagination.pageSize);
    const take = Number(billPagination.pageSize);
    const dataList =
      await frameservices.transportationRouteDetailListCheckDetailById(
        trid,
        take,
        skip,
        "readcheck"
      );
    if (dataList) {
      setBillDataSource({
        data: dataList.data,
        total: dataList.total[0].count || 0,
      });
    }
  }

  async function onChooseTranspot(
    record: TransportationRouteListCheck
  ): Promise<void> {
    const checkData = await driverServices.findAll(1, 0, { trId: record.trid });
    if (checkData && checkData.data.length === 0) {
      const form = {
        trId: record.trid,
        name: record.detailnames,
        carId: record.carid,
      } as TDriverCreateDto;
      const driver = await driverServices.create(form);
      if (driver) {
        const lists =
          await frameservices.transportationRouteDetailListCheckDetailById(
            record.trid,
            0,
            10,
            "readcheck"
          );
        const detailForm = lists.data.map((data) => ({
          driverId: driver.driverId,
          billId: data.fdBillId,
          billPrice: data.totalPrice,
          cusIdMembersoft: data.cusIdMembersoft,
          storeName: data.storeName,
          cusName: data.cusName,
          userId: "",
        }));
        await driverServices.driverDetailCreateMany(detailForm);
      }
    }
    router.push(`/page/driver/transpots/${record.trid}`);
  }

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
            onShowBillList={onShowBillList}
            onChooseTranspot={onChooseTranspot}
          />
        </Card>
      </div>
      {billDataSource.data.length > 0 && (
        <div>
          <Modal
            width={"1200px"}
            open={billDataSource.data.length > 0 ? true : false}
            footer={false}
            onCancel={() => setBillDataSource({ data: [], total: 0 })}
          >
            <TranspotsBillTables dataSource={billDataSource} />
          </Modal>
        </div>
      )}
    </div>
  );
};

export default TranspotsPage;
