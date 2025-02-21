"use client";
import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Divider,
  Form,
  message,
  Spin,
  TablePaginationConfig,
  UploadFile,
} from "antd";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameService from "../services/index.service";
import CarServices from "../../car-management/cars/services";
import TransportationServices from "../../transportation-line/services/index.service";
import { CreateFrameForm } from "./components/frame-create";
import { ITypeCar } from "../../car-management/cars/common";
import { TdataTransport } from "../../transportation-line/common";
import { Cabin_Sketch } from "next/font/google";
import { useSession } from "next-auth/react";
import { ITFrameForm } from "../common";
import dayjs from "dayjs";

export default function CreateUserPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const frameServices = FrameService(useAxiosAuth);
  const carServices = CarServices(useAxiosAuth);
  const transportationServices = TransportationServices(useAxiosAuth);
  const [createForm] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [carDetails, setCarDetails] = useState<ITypeCar[]>([]);
  const [imageCars, setImageCars] = useState<UploadFile[]>([]);
  const [transportations, setTransportations] = useState<TdataTransport[]>([]);
  const [tptlIdValue, setTptlIdValue] = useState<string>("");

  useEffect(() => {
    getConfig();
  }, []);

  const getConfig = async () => {
    const cars = await carServices.findCarOptions();
    const transportations =
      await transportationServices.findTransportsOptions();
    setCarDetails(cars);
    setTransportations(transportations);
    createForm.setFieldValue("date", dayjs());
    setLoading(false);
  };

  function handdleSelectCar(carId: string): void {
    const carsSelect = carDetails.find((car) => car.carId === carId);
    if (carsSelect) {
      createForm.setFieldValue("carRegistration", carsSelect.carRegistration);
    } else {
      createForm.setFieldValue("carRegistration", undefined);
    }
  }

  function handleSetImageCars(images: UploadFile[]): void {
    setImageCars(images);
  }

  async function handdleSaveFrame(value: ITFrameForm) {
    setLoading(true);
    const tptl = transportations.find(
      (transpot) => transpot.tptlId === value.tptlId
    );
    const car = carDetails.find((car) => car.carId === value.carId);
    const form = {
      carId: value.carId,
      carName: car?.carName,
      tptlId: value.tptlId,
      tptlName: tptl?.name,
      frameStatus: "COMPLETE",
      userId: session?.user.userId,
      carRegistration: value.carRegistration,
      carMileage: value.carMileage,
    };
    const response = await frameServices.create(form);
    if (response.frameId) {
      const frameId = response.frameId;
      imageCars.map(async (file, index) => {
        let formData: any = new FormData();
        formData.append("file", file.originFileObj);
        formData.append("carId", response.carId);
        await frameServices.uploadCarImage(frameId, formData);
      });
      router.push(`/page/frame/${response.frameId}`);
    } else {
      message.error("ผิดพลาด");
    }
    setLoading(false);
  }

  const onChangSelectLise = async (
    value: string,
    option:
      | { value: string; label: string }
      | { value: string; label: string }[]
  ) => {
    setTptlIdValue(value);
    createForm.setFieldsValue({ billDate: dayjs().startOf("day") });
    const transportations =
      await transportationServices.findTransportsLineByTptlId(value);

    const resBillList = await transportationServices.findListBillByTptlId(
      value,
      dayjs().startOf("day")
    );
  };

  const onChangeDateBill = async (e: dayjs.Dayjs) => {
    if (tptlIdValue) {
      const resBillList = await transportationServices.findListBillByTptlId(
        tptlIdValue,
        e
      );
    }
  };

  return (
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={<div className=" font-bold text-2xl ">สร้างโครง</div>}
      >
        <CreateFrameForm
          createForm={createForm}
          carDetails={carDetails}
          transportations={transportations}
          handdleSelectCar={handdleSelectCar}
          imageCars={imageCars}
          handleSetImageCars={handleSetImageCars}
          handdleSaveFrame={handdleSaveFrame}
          onChangSelectLise={onChangSelectLise}
          onChangeDateBill={onChangeDateBill}
        />
        <Divider orientation="left" orientationMargin="0">
          <div className=" font-bold">กรุณาเช็คสภาพรถ</div>
        </Divider>
        <div className=" grid grid-cols-1">
          <div>1. เช็คลมยาง</div>
          <div>2. เช็คน้ำมันเครื่อง</div>
          <div>3. เช็คน้ำหม้อน้ำ</div>
          <div>4. เช็คน้ำมันเพาว์เวอร์</div>
          <div>5. เช็คน้ำมันเบรค</div>
          <div>6. เช็คไฟหน้า-ไฟท้าย</div>
          <div>7. เช็คเบรค</div>
        </div>
        <Form.Item className=" flex justify-end">
          <Button htmlType="submit" type="primary">
            Next
          </Button>
        </Form.Item>
      </Card>
    </Spin>
  );
}
