"use client";
import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Form,
  message,
  TablePaginationConfig,
  UploadFile,
  UploadProps,
} from "antd";
import React, { useEffect, useState } from "react";
import CarDetail from "./components/select-car";
import TableReadcheck from "./components/select-driver";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "../../car-management/cars/services";

import FrameServices from "../services/index.service";
import { RcFile } from "antd/es/upload";
import {
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "../common";

const ReadCheckPage: React.FC = (): React.ReactElement => {
  const [formCar] = Form.useForm();
  const [formDetail] = Form.useForm();

  const useAuth = useAxiosAuth();
  const frameservices = FrameServices(useAuth);
  const carmanagementservice = CarManagementService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [carDetail, setCarDetail] = useState<any>({});
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);
  const [imageFilesChecklist, setImageFilesChecklist] = useState<{
    [key: string]: UploadFile[];
  }>({});
  const [transPortId, setTransPortId] = useState<string>("");
  const [transPortData, setTransPortData] = useState<{
    data: TransportationRouteListCheckDetail[];
    total: number;
  }>({ data: [], total: 0 });
  const [optionsCars, setOptionsCars] = useState<
    { value: string; label: string }[]
  >([]);
  const [carMiles, setcarMiles] = useState<string>("");
  const [optionsTrasportion, setOptionsTrasportion] = useState<
    { value: string; label: string; createAt: string }[]
  >([]);
  const [messageApi, contextHolder] = message.useMessage();
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });

  useEffect(() => {
    if (loading) fecthData();
  }, [loading, transPortId]);
  useEffect(() => {
    fecthMasterData();
  }, []);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    if (transPortId) {
      const listCheckDetail =
        await frameservices.transportationRouteDetailListCheckDetailById(
          transPortId,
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
    } else {
      setTransPortData({
        data: [],
        total: 0,
      });
    }
    setLoading(false);
  };

  const fecthMasterData = async () => {
    const response = await carmanagementservice.findAllCar();
    const transportations = await frameservices.transportationRouteOptions();
    const transportationsOptions = transportations.map(
      (e: TransportationRouteListCheck) => {
        return { value: e.trid, label: e.detailnames, createAt: e.createAt };
      }
    );
    setOptionsTrasportion(transportationsOptions);
    setOptionsCars(
      response.map((car: any) => ({
        value: car.carId,
        label: car.carRegistration,
        ...car,
      }))
    );
  };

  const onFilter = (event: { trid: string; createdAt: string }) => {
    const { trid, createdAt } = event;

    if (trid) {
      setTransPortId(trid);
      setPagination({
        current: 1,
        pageSize: 10,
      });
    } else {
      setTransPortId("");
    }
    setLoading(true);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };

  const onSelectCar = async (value: any) => {
    const car = optionsCars.find((event: any) => event.carId === value);
    const resImage = await carmanagementservice.getCarImageByUserId(value);
    setCarDetail({ ...car, Image: resImage });
    setLoading(true);
  };

  const handleChangeImageFiles: UploadProps["onChange"] = ({
    fileList: newFile,
  }) => {
    return setImageFiles(newFile);
  };

  const beforUploadImageFiles = (file: RcFile) => {
    if (
      imageFiles.find((imageFile: UploadFile) => imageFile.name === file.name)
    ) {
      messageApi.warning(tr("ชื่อไฟล์ {0} ซ้ำ", file.name));
      return false;
    }
    return false;
  };

  const onchangeCarmile = (value: string) => {
    setcarMiles(value);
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

  const updateStatusTransport = async () => {
    if (!carMiles || imageFiles.length === 0) {
      messageApi.error(tr("กรุณากรอกเลขไมล์ หรือ อัปโหลดรูปด้วยครับ"));
      return false;
    }
    const data = {
      carMileage: carMiles.toString(),
      carRegistration: carDetail.carRegistration.toString(),
      carID: carDetail.carID,
    };
    const updateStatus = await frameservices.transportationRouteUpdateArgs(
      transPortId,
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
            String(transPortId),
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

  return (
    <div>
      {contextHolder}
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">{tr("รายละเอียดอ่านโครง")}</div>
          </div>
        }
        styles={{ body: { padding: 15 } }}
      >
        <CarDetail
          optionsCars={optionsCars}
          onSelectCar={onSelectCar}
          carDetail={carDetail}
          handleChangeImageFiles={handleChangeImageFiles}
          beforUploadImageFiles={beforUploadImageFiles}
          imageFiles={imageFiles}
          onchangeCarmile={onchangeCarmile}
          formCar={formCar}
        />
      </Card>
      <Card>
        <TableReadcheck
          optionsTrasportion={optionsTrasportion}
          onFilter={onFilter}
          transPortData={transPortData}
          pagination={pagination}
          onChangePagination={onChangePagination}
          imageFilesChecklist={imageFilesChecklist}
          setImageFilesChecklist={setImageFilesChecklist}
          updateStatusFrameDetail={updateStatusFrameDetail}
          formDetail={formDetail}
        />
        <div className="flex justify-end">
          <Button
            disabled={
              transPortId && Object.keys(carDetail).length > 0 ? false : true
            }
            type="primary"
            onClick={updateStatusTransport}
          >{tr("ยืนยัน")}</Button>
        </div>
      </Card>
    </div>
  );
};

export default ReadCheckPage;
