import { Button, Form, FormInstance, Input, Modal, Select } from "antd";
import React from "react";
import { InForm } from "../common";
import { CarOutlined } from "@ant-design/icons";

export interface props {
  formAdd: FormInstance;
  onSubmitSave: (form: InForm) => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
  optionsCars: { value: string; label: string }[];
  optionsActivity: { value: string; label: string }[];
  optionsUser: { value: string; label: string }[];
}

export const CarActivityLogCreate: React.FC<props> = ({
  onSubmitSave,
  setOpenModalAdd,
  openModalAdd,
  formAdd,
  optionsCars,
  optionsActivity,
  optionsUser,
}) => {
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
          <div className="grid grid-cols-2 gap-2">
            <Form.Item name={`carId`} label={`รถยนต์`} required>
              <Select placeholder={`Please Select`} options={optionsCars} />
            </Form.Item>
            <Form.Item name={`acId`} label={`ประเภทการจัดการ`} required>
              <Select placeholder={`Please Select`} options={optionsActivity} />
            </Form.Item>
          </div>
          <Form.Item name={`userId`} label={`ผู้ใช้`} required>
            <Select placeholder={`Please Select`} options={optionsUser} />
          </Form.Item>
          <Form.Item name={`detail`} label={`รายละเอียด :`} required>
            <Input.TextArea maxLength={100} showCount />
          </Form.Item>
          <Form.Item name={`note`} label={`หมายเหตุ`}>
            <Input.TextArea maxLength={255} showCount />
          </Form.Item>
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
