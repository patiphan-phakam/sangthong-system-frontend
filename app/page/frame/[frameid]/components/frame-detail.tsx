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

export const FrameDetail: React.FC<Props> = ({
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
    <ConfigProvider theme={{ components: { Form: { itemMarginBottom: 1 } } }}>
      <Form labelCol={{ sm: 2 }}>
        <div className=" grid grid-cols-2 gap-4">
          <Form.Item label="วันที่ :" name={"date"}>
            {dayjs(frameData.createdAt).format("DD/MM/YYYY")}
          </Form.Item>
          <div></div>
          <Form.Item label="รถ :"> {frameData.carName}</Form.Item>
          <Form.Item label=" สายขนส่ง :">{frameData.tptlName}</Form.Item>
          <Form.Item label="ทะเบียนรถ :">{frameData.carRegistration}</Form.Item>
          <Form.Item label="เลขไมค์ :" name={"carMileage"}>
            {frameData.carMileage}
          </Form.Item>
        </div>
        <div>
          <div>รูปภาพรถ :</div>
          <Upload
            accept=".jpg,.png"
            previewFile={undefined}
            listType="picture-card"
            fileList={imageCars}
            onChange={handleChangeImage}
            beforeUpload={beforUploadImageFiles}
            multiple={true}
            maxCount={6}
          >
            {imageCars.length >= 6 ? null : uploadButton}
          </Upload>
          <div>จำนวน : {imageCars.length}</div>
        </div>
      </Form>
    </ConfigProvider>
  );
};
