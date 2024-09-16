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
import { ITFrameForm } from "../common";
import { FrameBillTable } from "./components/frame-bill-table";

export default function CreateUserPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { frameid } = useParams();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const [createForm] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [imageCars, setImageCars] = useState<UploadFile[]>([]);
  const [frameData, setFrameData] = useState<ITFrameForm | undefined>(
    undefined
  );
  useEffect(() => {
    fetchData();
  }, [frameid]);

  const fetchData = async () => {
    if (frameid) {
      const frame = await frameServices.findFrameByFramelId(String(frameid));
      setFrameData(frame);
    }
    setLoading(false);
  };

  function handleSetImageCars(images: UploadFile[]): void {
    setImageCars(images);
  }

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
            handleSetImageCars={handleSetImageCars}
            handdleSelectCar={function (carId: string): void {
              throw new Error("Function not implemented.");
            }}
          />
        )}
        {frameData && (
          <FrameBillTable
            frameData={frameData}
            imageCars={[]}
            handdleSelectCar={function (carId: string): void {
              throw new Error("Function not implemented.");
            }}
            handleSetImageCars={function (
              newFileList: UploadFile<any>[]
            ): void {
              throw new Error("Function not implemented.");
            }}
          />
        )}
      </Card>
    </Spin>
  );
}
