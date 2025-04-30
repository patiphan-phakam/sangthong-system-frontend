import { Button, DatePicker, Form, FormInstance, Input, Modal } from "antd";
import React from "react";
import { CarOutlined } from "@ant-design/icons";

const { RangePicker } = DatePicker;

export interface props {
  formAdd: FormInstance;
  onSubmitSave: (form: any) => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
}

export const DriverCalendarCreate: React.FC<props> = ({
  onSubmitSave,
  setOpenModalAdd,
  openModalAdd,
  formAdd,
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
          <Form.Item name={`dirverName`} label={`ชื่อ :`} required>
            <Input />
          </Form.Item>
          <Form.Item name={`driverDate`} label={`วันที่ :`} required>
            <RangePicker
              showTime={{ format: "HH:mm" }}
              style={{ width: "100%" }}
            />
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
