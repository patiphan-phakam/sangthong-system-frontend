"use client";
import { tr } from "@/app/lib/pif/i18n";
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
import { ITypeCar } from "@/app/page/car-management/cars/common";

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
  const [optionsCars, setOptionsCars] = useState<ITypeCar[]>([]);
  const [carDetail, setCarDetail] = useState<any>({});
  const [carTransportRouteImages, setCarTransportRouteImages] = useState<any[]>(
    []
  );

  const [loadingCar, setLoadingCar] = useState<boolean>(true);
  useEffect(() => {
    if (loadingCar) fectDataCar();
  }, [loadingCar]);

  const fectDataCar = async () => {
    const findData = await frameservices.transportationRouteFindFirst(
      params.trId
    );
    if (findData.data.carId) {
      const resDataCar = await carmanagementservice.getCarImageByUserId(
        findData.data.carId
      );
      setCarDetail({ Image: resDataCar });
      if (findData.data.transportationRouteCarImages.length > 0) {
        setCarTransportRouteImages(findData.data.transportationRouteCarImages);
      }
      const detailcar = findData.data;
      formCar.setFieldsValue({
        ...detailcar,
        carBrand: findData.data.carDetail.carBrand,
      });
    }
    setLoadingCar(false);
  };

  useEffect(() => {
    if (loading) fecthData();
  }, [loading]);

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
      const mapdata = await Promise.all(
        listCheckDetail.data.map(async (item, index) => {
          const Images = await findFrameImages(item);
          return {
            ...item,
            id: index,
            image: Images,
          };
        })
      );
      setTransPortData({
        data: mapdata,
        total: listCheckDetail.total[0].count || 0,
      });
    }
    setLoading(false);
  };
  const findFrameImages = async (item: TransportationRouteListCheckDetail) => {
    const data = await frameservices.findFrameBillImageByBillFrameId(
      item.fdFrameId,
      item.cusIdMembersoft
    );
    return data;
  };
  useEffect(() => {
    fecthMasterData();
  }, []);

  const fecthMasterData = async () => {
    const response = await carmanagementservice.findAllCar();
    const { data } = await frameservices.transportationRouteFindFirst(
      params.trId
    );
    const resData = formCar.getFieldsValue(true);
    formCar.setFieldsValue({ ...resData, carMileNew: data.carMileage });
    setOptionsCars(response);
  };

  const onSelectCar = async (value: any) => {
    const car = optionsCars.find((event: any) => event.carId === value);
    const resImage = await carmanagementservice.getCarImageByUserId(value);
    const resData = formCar.getFieldsValue(true);
    formCar.setFieldsValue({ ...resData, ...car });
    setCarDetail({ Image: resImage });
  };

  const updateStatusTransport = async (values: any) => {
    const data = {
      carMileage: values.carMileNew.toString(),
      carRegistration: values.carRegistration.toString(),
      carId: values.carId,
      readUserId: session?.user.userId,
      readUserName: session?.user.fullName,
    };
    const updateStatus = await frameservices.transportationRouteUpdateArgs(
      params.trId,
      data
    );
    await carmanagementservice.update(values.carId, {
      carMileage: Number(values.carMileNew),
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
    formCar.resetFields();
    setImageFiles([]);
    setLoadingCar(true);
  };

  const updateStatusFrameDetail = async (
    frameId: string,
    cusIdMembersoft: string,
    values: TransportationRouteListCheckDetail
  ) => {
    const fileList = imageFilesChecklist[cusIdMembersoft as any];
    const updateStatus = await frameservices.updateReadCheck(
      values.fdFrameId,
      values.cusIdMembersoft,
      {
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
    <Card title={tr("ข้อมูลสายขนส่ง")}>
      {contextHolder}
      <div className="mb-2">
        <CreateTask
          optionsCars={optionsCars}
          onSelectCar={onSelectCar}
          carDetail={carDetail}
          setImageFiles={setImageFiles}
          imageFiles={imageFiles}
          formCar={formCar}
          updateStatusTransport={updateStatusTransport}
          carTransportRouteImages={carTransportRouteImages}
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
