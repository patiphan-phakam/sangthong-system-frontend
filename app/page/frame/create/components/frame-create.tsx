import {
  Button,
  Card,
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

type Props = {
  createForm: FormInstance<any>;
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
  imageCars: UploadFile[];
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
};

export const CreateFrameForm: React.FC<Props> = ({
  createForm,
  carDetails,
  transportations,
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
    <Form form={createForm} labelCol={{ sm: 2 }} layout="vertical">
      <Form.Item label="เลือกรถ :" name={"carId"}>
        <Select
          options={carDetails?.map((car) => ({
            value: car.carId,
            label: car.carName,
          }))}
          onChange={handdleSelectCar}
        />
      </Form.Item>
      <Form.Item label="ทะเบียนรถ :" name={"carRegistration"}>
        <Input readOnly />
      </Form.Item>
      <Form.Item label="เลือกรูปภาพรถ :" name={"carImages"}>
        <Upload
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
      </Form.Item>
      <Form.Item label="เลือกสายขนส่ง :" name={"tptlId"}>
        <Select
          options={transportations.map((transpot) => ({
            value: transpot.tptlId,
            label: transpot.name,
          }))}
        />
      </Form.Item>

      <Form.Item className=" flex justify-end">
        <Button htmlType="submit" type="primary">
          Save
        </Button>
      </Form.Item>
    </Form>
  );
};
