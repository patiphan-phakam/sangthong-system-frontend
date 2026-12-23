"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Card, Form, message, Modal, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import { TranspotsFilters } from "./components/transpot-filter";
import TranspotsTables from "./components/transpot-table";
import {
  TdataTransport,
  TdataTransportCreateDto,
  TransportationRouteListCheckDetail,
} from "../../frame/common";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ITypeCar } from "../../car-management/cars/common";
import dayjs, { Dayjs } from "dayjs";
import FrameServices from "../../frame/services/index.service";
import DriverServices from "../services/index.service";
import TranspotsStoreTables from "./components/transpot-store-table";
import {
  TDriverCreateDto,
  TDriverDetailCreateDto,
  TransportationRouteDetail,
  TransportationRouteFormDriver,
} from "../common";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
const TranspotsPage: React.FC = ({}): React.ReactElement => {
  const { data: session } = useSession();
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
    data: TransportationRouteFormDriver[];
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
    const startdate = dayjs().subtract(1, "day").endOf("date");
    const endDate = dayjs().subtract(1, "day").endOf("date");
    formFilter.setFieldsValue({ startDate: startdate, endDate: endDate });
    formFilter.submit();
  };

  const onFilter = (event: TdataTransportCreateDto) => {
    let params = {};
    if (event.tptlName) {
      params = { ...params, tptlName: { contains: event.tptlName } };
    }
    if (event.carName) {
      params = { ...params, carName: { contains: event.carName } };
    }
    if (event.startDate && event.endDate) {
      const startDate = event.startDate;
      const endDate = event.endDate;
      if (startDate && endDate) {
        const start =
          startDate instanceof Date
            ? startDate
            : startDate.toDate?.() ?? new Date(startDate);
        const end =
          endDate instanceof Date
            ? endDate
            : endDate.toDate?.() ?? new Date(endDate);
        if (start > end) {
          return message.warning(
            tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด")
          );
        }
      }
      params = {
        ...params,
        createdAt: {
          gte: dayjs(event.startDate).toISOString(),
          lte: dayjs(event.endDate).toISOString(),
        },
      };
    }
    setSearch(params);
    setLoading(true);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };
  async function onShowList(trid: string) {
    const dataList =
      await frameservices.transportationRouteStoreListCheckDetailById(trid);
    if (dataList) {
      setBillDataSource({
        data: dataList,
        total: dataList.length || 0,
      });
    }
  }

  async function onChooseTranspot(
    record: TransportationRouteFormDriver
  ): Promise<void> {
    const checkData = await driverServices.findAll(1, 0, { trId: record.trid });
    if (checkData && checkData.data.length === 0) {
      const form = {
        trId: record.trid,
        name: record.detailnames,
        lastMiles: record.carMileage,
        carId: record.carid,
        createBy: session?.user.userId || "",
        checkUserId: record?.checkUserId,
        checkUserName: record?.checkUserName,
        readUserId: record?.readUserId,
        readUserName: record?.readUserName,
        totalPrice: record.totalPrice,
        carDetail: {
          carBrand: record?.carBrand,
          carMileage: record?.carMileage,
          carModel: record?.carModel,
          carName: record?.carName,
          carRegistration: record?.carRegistration,
        },
      } as TDriverCreateDto;
      const driver = await driverServices.create(form);
      if (driver) {
        const lists =
          (await frameservices.transportationRouteStoreListCheckDetailById(
            record.trid
          )) as TransportationRouteDetail[];
        const detailForm = lists.map((data) => ({
          driverId: driver.driverId,
          billPrice: data.totalPrice,
          cusIdMembersoft: data.cusIdMembersoft,
          storeName: data.storeName,
          cusName: data.cusName,
          frameId: data.fdFrameId,
          frameRemark: data.fdRemark || "",
          numberCrates:
            data.numberCrates && data.numberCrates !== "null"
              ? String(data.numberCrates)
              : undefined,
          userId: "",
          userName: "",
          latitude: data?.latitude,
          longitude: data?.longitude,
          trdlevel: data?.trdlevel,
          tlclevel: data?.tlclevel,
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
            <div className=" font-bold text-2xl">{tr("สายขนส่ง")}</div>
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
            onShowList={onShowList}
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
            <TranspotsStoreTables dataSource={billDataSource} />
          </Modal>
        </div>
      )}
    </div>
  );
};

export default TranspotsPage;
