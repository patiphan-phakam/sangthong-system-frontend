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
import TransportationServices from "../../transportation-line/services/index.service";
import { RcFile } from "antd/es/upload";

const ReadCheckPage: React.FC = (): React.ReactElement => {
  const useAuth = useAxiosAuth();
  const carmanagementservice = CarManagementService(useAuth);
  const transportationServices = TransportationServices(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [carDetail, setCarDetail] = useState<any>({});
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);
  const [imageFilesChecklist, setImageFilesChecklist] = useState<{
    [key: string]: UploadFile[];
  }>({});

  console.log(imageFilesChecklist);

  const [transPortId, setTransPortId] = useState<string>("");
  const [transPortData, setTransPortData] = useState<{
    data: any[];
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
    fecthMasterData();
    if (loading === true) fecthData();
  }, [loading]);

  const fecthMasterData = async () => {
    const response = await carmanagementservice.findAllCar();
    const transportations =
      await transportationServices.findTransportsOptions();
    const transportationsOptions = transportations.map((e) => {
      return { value: e.tptlId, label: e.name };
    });
    setOptionsTrasportion(transportationsOptions);
    setOptionsCars(response);
  };

  const fecthData = async () => {
    const findAll = await transportationServices.findTransportsLineByTptlId(
      transPortId
    );
    setTransPortData(findAll);
    setLoading(false);
  };
  const onFilter = (event: any) => {
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setTransPortId(event.TptlId);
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
        />
      </Card>
    </div>
  );
};

export default ReadCheckPage;
