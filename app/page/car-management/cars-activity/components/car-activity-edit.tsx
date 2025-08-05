import { CarOutlined } from "@ant-design/icons";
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
} from "antd";
import React, { useState } from "react";
import { InForm } from "../common";

export interface props {
  openModalEdit: boolean;
  formEdit: FormInstance;
  setOpenModalEdit: (status: boolean) => void;
  onSubmitEdit: (form: InForm) => void;
}

export const CarActivityEdit: React.FC<props> = ({
  openModalEdit,
  formEdit,
  setOpenModalEdit,
  onSubmitEdit,
}): React.ReactElement => {
  const [checktypeactivity, setCheckTypeActivity] = useState<string>(
    formEdit.getFieldValue("wayOfCalculator")
  );
  return (
    <>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {`แก้ไขข้อมูล`}
          </div>
        }
        open={openModalEdit}
        onCancel={() => {
          setOpenModalEdit(false), formEdit.resetFields();
        }}
        footer={false}
      >
        <Form
          form={formEdit}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmitEdit}
        >
          <Form.Item name={`name`} label={`ชื่อการจัดการ :`} required>
            <Input />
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
                  setOpenModalEdit(false), formEdit.resetFields();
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
