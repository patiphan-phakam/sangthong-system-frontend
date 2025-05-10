"use client";
import {
  Card,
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
import TransportationServices from "../../transportation-line/services/index.service";
import { RcFile } from "antd/es/upload";
import {
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "../common";

const ReadCheckPage: React.FC = (): React.ReactElement => {
  const useAuth = useAxiosAuth();
  const frameservices = FrameServices(useAuth);
  const carmanagementservice = CarManagementService(useAuth);
  const transportationServices = TransportationServices(useAuth);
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
  const [optionsTrasportion, setOptionsTrasportion] = useState<
    { value: string; label: string }[]
  >([]);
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
          take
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
        return { value: e.trid, label: e.detailnames };
      }
    );
    setOptionsTrasportion(transportationsOptions);
    setOptionsCars(response);
  };

  const onFilter = (event: { trid: string }) => {
    const { trid } = event;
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
      message.warning(`ชื่อไฟล์ ${file.name} ซ้ำ`);
      return false;
    }
    return false;
  };

  const updateStatusFrameDetail = async (
    frameId: string,
    frameBillId: string,
    values: TransportationRouteListCheckDetail
  ) => {
    const fileList = imageFilesChecklist[imageFilesChecklist.idNumber as any];
    const updateStatus = await frameservices.updateListCheck(
      values.fdFrameId,
      values.fdBillId,
      {
        checkStatus: null,
        rowpri: null,
        rowsec: null,
        readStatus: "COMPLETE",
      }
    );
    if (updateStatus) {
      if (fileList.length) {
        fileList.map(async (file, index) => {
          let formData: any = new FormData();
          formData.append("file", file.originFileObj);
          await frameservices.uploadFrameBillImages(
            String(frameId),
            String(frameBillId),
            formData
          );
        });
      }
    }
  };

  return (
    <div>
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">รายละเอียดอ่านโครง</div>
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
        />
      </Card>
    </div>
  );
};

export default ReadCheckPage;
