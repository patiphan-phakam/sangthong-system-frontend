import {
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Divider,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Table,
  TableProps,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import React from "react";
import { checkBillStatus } from "@/utils/check-status";
import { formatDateTime, formatNumberWithCommas } from "@/utils";
import { ITypeCar } from "@/app/page/car-management/cars/common";
import { TdataTransport } from "@/app/page/transportation-line/common";
import { PlusOutlined } from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
import { now } from "next-auth/client/_utils";
import dayjs from "dayjs";
import { ITFrameForm } from "../../common";

type Props = {
  frameData: ITFrameForm;
  imageCars: UploadFile[];
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
};

export const FrameBillTable: React.FC<Props> = ({
  frameData,
  imageCars,
  handdleSelectCar,
  handleSetImageCars,
}) => {
  const handleChangeImage: UploadProps["onChange"] = ({
    fileList: newFileList,
  }) => {
    if (newFileList.length > 6) {
      message.error("อัพโหลดรูปได้ไม่เกิน 6 รูป");
    } else {
      handleSetImageCars(newFileList);
    }
  };

  const uploadButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>Upload</div>
    </button>
  );
  const beforUploadImageFiles = (file: RcFile) => {
    return false;
  };

  return (
    <ConfigProvider>
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold">รายการบิล</div>
      </Divider>
      <Table />
    </ConfigProvider>
  );
};
