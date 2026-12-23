"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Card, message, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import { FrameDescriptionFilter } from "./components/frame-desciption-filters";
import { FrameDescriptionTable } from "./components/frame-description-table";
import {
  TdataTransport,
  TdataTransportCreateDto,
  TmanagementDataDescription,
} from "../common";
import FrameServices from "../services/index.service";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import dayjs from "dayjs";
import { ITypeCar } from "../../car-management/cars/common";
import { useForm } from "antd/es/form/Form";
import { Key } from "antd/es/table/interface";
import { FrameDescriptionManage } from "./components/frame-description-manage";

export type TdataFrameList = TdataTransport & { level: number };

const TableDetailFrame: React.FC = (): React.ReactElement => {
  const useAxiosAuth = UseAxiosAuth();
  const frameservices = FrameServices(useAxiosAuth);
  const carServices = CarServices(useAxiosAuth);
  const transportationServices = TransportationServices(useAxiosAuth);
  const [formFilter] = useForm();
  const [carDetails, setCarDetails] = useState<ITypeCar[]>([]);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<TdataTransport[]>([]);
  const [frameManagementStatus, setFrameManagementStatus] =
    useState<boolean>(false);
  const [managementData, setManagementData] =
    useState<TmanagementDataDescription>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 150,
      },
      params: {
        createdAt: {
          gte: new Date(dayjs().startOf("date").toString()),
          lte: new Date(dayjs().endOf("date").toString()),
        },
      },
      titleModal: "",
      loading: false,
      statusModal: false,
      dataTransport: [],
      dataTransportCount: 0,
    });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading, managementData.params]);

  useEffect(() => {
    getConfig();
  }, []);

  const getConfig = async () => {
    formFilter.setFieldValue("createdAt", [
      dayjs().startOf("day"),
      dayjs().endOf("day"),
    ]);
    const cars = await carServices.findCarOptions();
    const transportations =
      await transportationServices.findTransportsOptions();
    setCarDetails(cars);
    setTransportations(transportations);
  };

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const findAll = await frameservices.findFrameAll(
      take,
      skip,
      managementData.params
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataTransport: findAll.data,
      dataTransportCount: findAll.total,
      pagination: { ...managementData.pagination, total: findAll.total },
    });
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
      const start = event.startDate;
      const end = event.endDate;
      if (start > end) {
        return message.warning(tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด"));
      }
      params = {
        ...params,
        createdAt: {
          gte: dayjs(event.startDate).startOf("day").toISOString(),
          lte: dayjs(event.endDate).endOf("day").toISOString(),
        },
      };
    }
    setManagementData({
      ...managementData,
      params: params,
      loading: true,
    });
  };
  const onClickModal = () => {};

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };
  const onShowModalDetail = () => {};

  const onDeleteFrame = async (frameId: string) => {
    try {
      await frameservices.deleteFrame(frameId);
      message.success(tr("ลบข้อมูลสำเร็จ"));
      setSelectedFrames(selectedFrames.filter((frame: any) => frame.frameId !== frameId));
      setManagementData({ ...managementData, loading: true });
    } catch (err: any) {
      console.log(err);
      message.error(err?.response?.data?.message ?? tr("ลบข้อมูลไม่สำเร็จ"));
    }
  };

  function onManageFrameList(): void {
    setFrameManagementStatus(true);
  }

  function onCloseFrameManagement(): void {
    setFrameManagementStatus(false);
  }

  return (
    <>
      <div>
        <Card
          title={
            <div className="flex justify-between pb-2">
              <div className=" font-bold text-2xl">{tr("รายละเอียดขึ้นโครง")}</div>
            </div>
          }
          styles={{ body: { padding: 15 } }}
        >
          <FrameDescriptionFilter
            formFilter={formFilter}
            onFilter={onFilter}
            carDetails={carDetails}
            transportations={transportations}
            selectedFrames={selectedFrames}
            onManageFrameList={onManageFrameList}
          />
        </Card>
      </div>
      <div>
        <Card styles={{ body: { padding: 5 } }}>
          <FrameDescriptionTable
            onClickModal={onClickModal}
            managementData={managementData}
            onChangePagination={onChangePagination}
            onShowModalDetail={onShowModalDetail}
            selectedFrames={selectedFrames}
            setSelectedFrames={setSelectedFrames}
            onDeleteFrame={onDeleteFrame}
          />
        </Card>
      </div>
      {frameManagementStatus && (
        <FrameDescriptionManage
          selectedFrames={selectedFrames}
          setSelectedFrames={setSelectedFrames}
          onCloseFrameManagement={onCloseFrameManagement}
        />
      )}
    </>
  );
};

export default TableDetailFrame;
