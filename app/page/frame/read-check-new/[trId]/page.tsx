"use client";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import {
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "../../common";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameServices from "../../services/index.service";
import {
  Card,
  Form,
  message,
  TablePaginationConfig,
  UploadFile,
  UploadProps,
} from "antd";
import TableTransportRouteDetail from "./components/table";
import CreateTask from "./components/create-task";
import CarManagementService from "@/app/page/car-management/cars/services";
import { useSession } from "next-auth/react";

const FrameDetailPage = () => {
  const { data: session } = useSession();
  const [formDetail] = Form.useForm();
  const [formCar] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();
  const useAuth = useAxiosAuth();
  const frameservices = FrameServices(useAuth);
  const carmanagementservice = CarManagementService(useAuth);
  const params = useParams<{
    trId: string;
  }>();
  const [transPortData, setTransPortData] = useState<{
    data: TransportationRouteListCheckDetail[];
    total: number;
  }>({ data: [], total: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);
  const [imageFilesChecklist, setImageFilesChecklist] = useState<{
    [key: string]: UploadFile[];
  }>({});
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [optionsCars, setOptionsCars] = useState<
    { value: string; label: string }[]
  >([]);
  const [carDetail, setCarDetail] = useState<any>({});
  const [carMiles, setcarMiles] = useState<string>("");

  useEffect(() => {
    if (loading) fecthData();
  }, [loading]);
  useEffect(() => {
    fecthMasterData();
  }, []);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    if (params.trId) {
      const listCheckDetail =
        await frameservices.transportationRouteDetailListCheckDetailById(
          params.trId,
          skip,
          take,
          "readcheck"
        );
      const mapdata = listCheckDetail.data.map(
        (item: TransportationRouteListCheckDetail, index: number) => ({
          ...item,
          id: index,
        })
      );
      setTransPortData({
        data: mapdata,
        total: listCheckDetail.total[0].count || 0,
      });
    }
    setLoading(false);
  };

  const fecthMasterData = async () => {
    let resImage = {};
    const findData = await frameservices.transportationRouteFindFirst(
      params.trId
    );
    if (findData.data.carId) {
      resImage = await carmanagementservice.getCarImageByUserId(
        findData.data.carId
      );
    }
    const response = await carmanagementservice.findAllCar();
    setOptionsCars(response);
  };

  const onSelectCar = async (value: any) => {
    if (!value) {
      setCarDetail([]);
      return true;
    }
    const car = optionsCars.find((event: any) => event.carId === value);
    const resImage = await carmanagementservice.getCarImageByUserId(value);
    setCarDetail({ ...car, Image: resImage });
    setLoading(true);
  };

  const onchangeCarmile = (value: string) => {
    setcarMiles(value);
  };

  const updateStatusTransport = async () => {
    if (!carMiles || imageFiles.length === 0) {
      messageApi.error(`กรุณากรอกเลขไมล์ หรือ อัปโหลดรูปด้วยครับ`);
      return false;
    }
    const data = {
      carMileage: carMiles.toString(),
      carRegistration: carDetail.carRegistration.toString(),
      carId: carDetail.carId,
      readUserId: session?.user.userId,
      readUserName: session?.user.fullName,
    };
    const updateStatus = await frameservices.transportationRouteUpdateArgs(
      params.trId,
      data
    );
    await carmanagementservice.update(carDetail.carId, {
      carMileage: Number(carMiles),
    });
    if (updateStatus) {
      if (imageFiles.length > 0) {
        imageFiles.map(async (file, index) => {
          let formData: any = new FormData();
          formData.append("file", file.originFileObj);
          await frameservices.uploadFrameTrIdImages(
            String(params.trId),
            formData
          );
        });
      }
    }
    messageApi.success(`update Success`);
    formCar.resetFields(["carMileNew"]);
    setImageFiles([]);
    setcarMiles("");
    setLoading(true);
  };

  const updateStatusFrameDetail = async (
    frameId: string,
    cusIdMembersoft: string,
    values: TransportationRouteListCheckDetail
  ) => {
    const fileList = imageFilesChecklist[cusIdMembersoft as any];
    const updateStatus = await frameservices.updateListCheck(
      values.fdFrameId,
      values.cusIdMembersoft,
      {
        checkStatus: null,
        rowpri: null,
        rowsec: null,
        rowThree: null,
        rowFour: null,
        rowFive: null,
        readStatus: "COMPLETE",
      }
    );
    if (updateStatus) {
      if (fileList && fileList.length > 0) {
        fileList.map(async (file, index) => {
          let formData: any = new FormData();
          formData.append("file", file.originFileObj);
          await frameservices.uploadFrameBillImages(
            String(frameId),
            String(cusIdMembersoft),
            formData
          );
        });
      }
    }
    messageApi.success(`update Success`);
    setImageFilesChecklist({});
    setLoading(true);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };

  return (
    <Card title={`ข้อมูลสายขนส่ง`}>
      {contextHolder}
      <div className="mb-2">
        <CreateTask
          optionsCars={optionsCars}
          onSelectCar={onSelectCar}
          carDetail={carDetail}
          setImageFiles={setImageFiles}
          imageFiles={imageFiles}
          onchangeCarmile={onchangeCarmile}
          formCar={formCar}
          updateStatusTransport={updateStatusTransport}
        />
      </div>
      <div>
        <TableTransportRouteDetail
          transPortData={transPortData}
          pagination={pagination}
          onChangePagination={onChangePagination}
          imageFilesChecklist={imageFilesChecklist}
          setImageFilesChecklist={setImageFilesChecklist}
          updateStatusFrameDetail={updateStatusFrameDetail}
          formDetail={formDetail}
        />
      </div>
    </Card>
  );
};

export default FrameDetailPage;
