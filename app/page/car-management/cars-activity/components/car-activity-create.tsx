import {
  Button,
  Form,
  FormInstance,
  Input,
  InputNumber,
  Modal,
  Select,
  Switch,
  Typography,
  Upload,
  UploadProps,
} from "antd";
import React, { useState } from "react";
import { InForm } from "../common";
import { CarOutlined } from "@ant-design/icons";
import { RcFile, UploadFile } from "antd/es/upload";

export interface props {
  formAdd: FormInstance;
  onSubmitSave: (form: InForm) => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
}

export const CarActivityCreate: React.FC<props> = ({
  onSubmitSave,
  setOpenModalAdd,
  openModalAdd,
  formAdd,
}) => {
  const [checktypeactivity, setCheckTypeActivity] = useState<string>("");
  return (
    <>
      <div>
        <Button
          type="primary"
          onClick={() => {
            setOpenModalAdd(true);
          }}
        >{`เพิ่ม`}</Button>
      </div>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {`สร้าง`}
          </div>
        }
        open={openModalAdd}
        onCancel={() => {
          setOpenModalAdd(false), formAdd.resetFields();
        }}
        footer={false}
      >
        <Form
          form={formAdd}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmitSave}
        >
          <Form.Item name={`name`} label={`ชื่อการจัดการ :`} required>
            <Input placeholder="กรอกข้อมูล" />
          </Form.Item>
          <Form.Item
            name={`wayOfCalculator`}
            label={`ระยะเวลา / เลขไมล์ :`}
            required
          >
            <Select
              placeholder="โปรดเลือก"
              options={[
                { value: "month", label: "ระยะเวลา" },
                { value: "miles", label: "เลขไมล์" },
              ]}
              onChange={(e) => {
                setCheckTypeActivity(e);
              }}
            />
          </Form.Item>
          {checktypeactivity ? (
            <Form.Item
              name={`numbersOrDays`}
              label={checktypeactivity === "day" ? `เดือน :` : `รอบไมล์ :`}
              required
            >
              <InputNumber
                className=" w-full"
                formatter={(value) => {
                  if (value === undefined || value === null) return "";
                  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                }}
                parser={(value) => {
                  if (!value) return "";
                  return value.replace(/,/g, "");
                }}
              />
            </Form.Item>
          ) : null}
          {checktypeactivity === "day" ? (
            <div className="w-full flex justify-center mb-4 ">
              <Typography className="text-red-500">{`หมายเหตุ : ระยะเวลาให้กรอกเป็นเดือน หาก 1 ปี ให้กรอก 12 เดือน`}</Typography>
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Form.Item>
              <Button
                onClick={() => {
                  setOpenModalAdd(false), formAdd.resetFields();
                }}
                type="primary"
                danger
              >{`ยกเลิก`}</Button>
            </Form.Item>
            <Form.Item>
              <Button htmlType="submit" type="primary">{`ยืนยัน`}</Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};
