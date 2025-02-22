import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Select,
  Skeleton,
  Transfer,
  TransferProps,
  Upload,
  UploadFile,
  UploadProps,
} from "antd";
import "../css/index.css";
import React from "react";
import { ITypeCar } from "@/app/page/car-management/cars/common";
import { TdataTransport } from "@/app/page/transportation-line/common";
import { PlusOutlined } from "@ant-design/icons";
import { RcFile } from "antd/es/upload";

type Props = {
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
  imageCars: UploadFile[];
  handdleSelectCar: (carId: string) => void;
  handleSetImageCars: (newFileList: UploadFile<any>[]) => void;
  onChangSelectLise: (
    value: string,
    option:
      | { value: string; label: string }
      | { value: string; label: string }[]
  ) => void;
  onChangeDateBill: (value: any) => void;
  dataBills: { key: string; title: string; description: string }[];
  setTargetKeys: (value: TransferProps["targetKeys"]) => void;
  setSelectedKeys: (value: TransferProps["targetKeys"]) => void;
  targetKeys: TransferProps["targetKeys"];
  selectedKeys: TransferProps["targetKeys"];
  loadingTranfer: boolean;
  setDataBillsPrevious: (
    value: { key: string; title: string; description: string }[]
  ) => void;
  onClickReset: (e: any) => void;
};

const { RangePicker } = DatePicker;

export const CreateFrameForm: React.FC<Props> = ({
  carDetails,
  transportations,
  imageCars,
  handdleSelectCar,
  handleSetImageCars,
  onChangSelectLise,
  onChangeDateBill,
  dataBills,
  setTargetKeys,
  setSelectedKeys,
  targetKeys,
  selectedKeys,
  loadingTranfer,
  setDataBillsPrevious,
  onClickReset,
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

  const onChange: TransferProps["onChange"] = (
    nextTargetKeys,
    direction,
    moveKeys
  ) => {
    setDataBillsPrevious(
      dataBills.filter((item) => nextTargetKeys.includes(item.key))
    );
    setTargetKeys(nextTargetKeys);
  };

  const onSelectChange: TransferProps["onSelectChange"] = (
    sourceSelectedKeys,
    targetSelectedKeys
  ) => {
    setSelectedKeys([...sourceSelectedKeys, ...targetSelectedKeys]);
  };

  return (
    <>
      <div className=" grid grid-cols-2 gap-4">
        <Form.Item label="วันที่ :" name={"date"}>
          <DatePicker className="w-full" allowClear disabled />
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
        <Form.Item label="วันที่ บิล" name={"billDate"}>
          <RangePicker
            className="w-full"
            allowClear={false}
            onChange={onChangeDateBill}
          />
        </Form.Item>
        <div></div>
        <div className=" grid col-span-2">
          <div className=" flex justify-center">
            {loadingTranfer ? (
              <Skeleton style={{ width: 300, height: 300 }} />
            ) : (
              <Transfer
                // className="ant-transfer-list-content-item-remove"
                dataSource={dataBills}
                titles={[
                  "รายชื่อร้าน",
                  <>
                    รายชื่อร้านที่ถูกเลือก{" "}
                    <Button size="small" onClick={onClickReset} danger>
                      รีเซ็ต
                    </Button>
                  </>,
                ]}
                targetKeys={targetKeys}
                selectedKeys={selectedKeys}
                onChange={onChange}
                onSelectChange={onSelectChange}
                render={(item) => `[${item.key}] ${item.title}`}
                listStyle={{
                  width: 300,
                  height: 300,
                }}
                oneWay
              />
            )}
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
    </>
  );
};
