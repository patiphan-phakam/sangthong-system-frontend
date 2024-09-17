"use client";
import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Divider,
  message,
  Spin,
  TablePaginationConfig,
  UploadFile,
} from "antd";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameService from "../services/index.service";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import { FrameDetail } from "./components/frame-detail";
import { ITypeCar } from "../../car-management/cars/common";
import { TdataTransport } from "../../transportation-line/common";
import { Cabin_Sketch } from "next/font/google";
import { useSession } from "next-auth/react";
import { ITFrameForm, TFrameCarImage } from "../common";
import { FrameBillTable } from "./components/frame-bill-table";
import BillServices from "../../bill/services/bill.service";
import { TmanagementData } from "../../bill/common";

export default function CreateUserPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { frameid } = useParams();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const [createForm] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [imageCars, setImageCars] = useState<TFrameCarImage[]>([]);
  const [frameData, setFrameData] = useState<ITFrameForm | undefined>(
    undefined
  );
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    dataBill: [],
    dataBillCount: 0,
  });

  useEffect(() => {
    fetchData();
  }, [frameid, managementData.loading]);

  const fetchData = async () => {
    if (frameid) {
      const skip =
        (Number(managementData.pagination.current) - 1) *
        Number(managementData.pagination.pageSize);
      const take = Number(managementData.pagination.pageSize);
      const frame = await frameServices.findFrameByFramelId(String(frameid));
      setFrameData(frame);
      const bills = await billServices.findBillsByFrameId(
        String(frameid),
        skip,
        take
      );
      setManagementData({ ...managementData, dataBill: bills.data });
      const frameCarImages = await frameServices.findFrameCarImagesByFramelId(
        String(frameid)
      );
      setImageCars(frameCarImages);
    }
    setLoading(false);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  return (
    <Spin spinning={loading} size="large">
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">จัดการการขึ้นโครง</div>
      </Divider>
      <Card styles={{ body: { padding: 15 } }}>
        {frameData && (
          <FrameDetail
            frameData={frameData}
            imageCars={imageCars}
            handdleDeleteImage={function (fciId: string): void {
              throw new Error("Function not implemented.");
            }}
            images={[]}
          />
        )}
        {frameData && (
          <FrameBillTable
            frameData={frameData}
            handdleSelectCar={function (carId: string): void {
              throw new Error("Function not implemented.");
            }}
            handleSetImageCars={function (
              newFileList: UploadFile<any>[]
            ): void {
              throw new Error("Function not implemented.");
            }}
            onChangePagination={onChangePagination}
            managementData={managementData}
          />
        )}
      </Card>
    </Spin>
  );
}
