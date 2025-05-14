import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Modal,
  Select,
} from "antd";
import React from "react";
import { CarOutlined } from "@ant-design/icons";
import { TdataTransport } from "@/app/page/frame/common";
import { TUser } from "../types/driverCalendar.type";

const { RangePicker } = DatePicker;

export interface props {
  formAdd: FormInstance;
  onSubmitSave: () => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
  transportations: TdataTransport[];
  userAll: TUser[];
}

export const DriverCalendarCreate: React.FC<props> = ({
  onSubmitSave,
  setOpenModalAdd,
  openModalAdd,
  formAdd,
  transportations,
  userAll,
}) => {
  return (
    <>
      <div>
        <Button
          type="primary"
          onClick={() => {
            setOpenModalAdd(true);
          }}>{`เพิ่ม`}</Button>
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
        footer={false}>
        <Form
          form={formAdd}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmitSave}>
          <Form.Item
            name={`userId`}
            label={`ชื่อ :`}
            rules={[{ required: true, message: "กรุณากรอกข้อมูล" }]}>
            <Select
              options={userAll.map((user) => ({
                value: user.userId,
                label: user.nickname,
              }))}
            />
          </Form.Item>
          <Form.Item
            name={`transportId`}
            label={`สายขนส่ง :`}
            rules={[{ required: true, message: "กรุณากรอกข้อมูล" }]}>
            <Select
              options={transportations.map((transpot) => ({
                value: transpot.tptlId,
                label: ` ${transpot.name}`,
              }))}
            />
          </Form.Item>
          <Form.Item name={`date`} label={`วันที่ :`} required>
            <RangePicker
              showTime={{ format: "HH:mm" }}
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item name={`note`} label={`หมายเหตุ :`}>
            <Input.TextArea />
          </Form.Item>
          <div className="flex justify-end gap-2">
            <Form.Item>
              <Button
                onClick={() => {
                  setOpenModalAdd(false), formAdd.resetFields();
                }}
                type="primary"
                danger>{`ยกเลิก`}</Button>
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
