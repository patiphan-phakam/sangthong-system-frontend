"use client";
import { Card, message, UploadFile, UploadProps } from "antd";
import React, { useEffect, useState } from "react";
import CarDetail from "./components/select-car";
import TableReadcheck from "./components/select-driver";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "../../car-management/cars/services";
import { RcFile } from "antd/es/upload";

const ReadCheckPage: React.FC = (): React.ReactElement => {
  const useAuth = useAxiosAuth();
  const carmanagementservice = CarManagementService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [carDetail, setCarDetail] = useState<any>({});
  const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);

  const [optionsCars, setOptionsCars] = useState<
    { value: string; label: string }[]
  >([]);

  useEffect(() => {
    fecthMasterData();
    if (loading === true) fecthData();
  }, [loading]);

  const fecthData = async () => {
    setLoading(false);
  };

  const fecthMasterData = async () => {
    const response = await carmanagementservice.findAllCar();
    setOptionsCars(response);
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
        <TableReadcheck />
      </Card>
    </div>
  );
};

export default ReadCheckPage;
