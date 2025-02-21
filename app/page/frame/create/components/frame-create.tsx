import {
  Button,
  Card,
  Checkbox,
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
  Transfer,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import React, { useEffect } from "react";
import { checkBillStatus } from "@/utils/check-status";
import { formatDateTime, formatNumberWithCommas } from "@/utils";
import { ITypeCar } from "@/app/page/car-management/cars/common";
import { TdataTransport } from "@/app/page/transportation-line/common";
import { PlusOutlined } from "@ant-design/icons";
import { RcFile } from "antd/es/upload";
import { now } from "next-auth/client/_utils";
import dayjs from "dayjs";

type Props = {
  createForm: FormInstance;
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
  imageCars: UploadFile[];
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
  handdleSaveFrame: (values: any) => void;
  onChangSelectLise: (
    value: string,
    option:
      | { value: string; label: string }
      | { value: string; label: string }[]
  ) => void;
  onChangeDateBill: (value: any) => void;
};

export const CreateFrameForm: React.FC<Props> = ({
  createForm,
  carDetails,
  transportations,
  imageCars,
  handdleSelectCar,
  handleSetImageCars,
  handdleSaveFrame,
  onChangSelectLise,
  onChangeDateBill,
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
    <Form
      form={createForm}
      labelCol={{ sm: 2, md: 10, lg: 4, xl: 4 }}
      onFinish={handdleSaveFrame}
    >
      <div className=" grid grid-cols-2 gap-4">
        <Form.Item label="วันที่ :" name={"date"}>
          <DatePicker className=" w-full" />
        </Form.Item>
        <div></div>
        <Form.Item
          label="เลือกรถ :"
          name={"carId"}
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <Select
            allowClear
            options={carDetails?.map((car) => ({
              value: car.carId,
              label: car.carName,
            }))}
            onChange={handdleSelectCar}
          />
        </Form.Item>
        <Form.Item
          label="ทะเบียนรถ :"
          name={"carRegistration"}
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <Input readOnly />
        </Form.Item>
        <Form.Item
          label="เลขไมค์ :"
          name={"carMileage"}
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <InputNumber min={0} className="w-full" />
        </Form.Item>
        <Form.Item
          label="เลือกสายขนส่ง :"
          name={"tptlId"}
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <Select
            onChange={(value, option) => onChangSelectLise(value, option)}
            options={transportations.map((transpot) => ({
              value: transpot.tptlId,
              label: transpot.name,
            }))}
          />
        </Form.Item>
        <Form.Item label="bill date" name={"billDate"}>
          <DatePicker className=" w-full" onChange={onChangeDateBill} />
        </Form.Item>
        <div></div>
        <div className=" grid col-span-2">
          <div className=" flex justify-center">
            <Transfer
            // dataSource={mockData}
            // titles={["Source", "Target"]}
            // targetKeys={targetKeys}
            // selectedKeys={selectedKeys}
            // onChange={onChange}
            // onSelectChange={onSelectChange}
            // onScroll={onScroll}
            // render={(item) => item.title}
            />
          </div>
        </div>
      </div>
      <div></div>
      <div>
        <div>เลือกรูปภาพรถ :</div>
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
  );
};
