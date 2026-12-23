import { tr } from "@/app/lib/pif/i18n";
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
        >{tr("เพิ่ม")}</Button>
      </div>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {tr("สร้าง")}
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
            <Form.Item name={`carId`} label={tr("รถยนต์")} required>
              <Select placeholder={tr("เลือก")} options={optionsCars} />
            </Form.Item>
            <Form.Item name={`acId`} label={tr("ประเภทการจัดการ")} required>
              <Select placeholder={tr("เลือก")} options={optionsActivity} />
            </Form.Item>
          </div>
          <Form.Item name={`userId`} label={tr("ผู้ใช้")} required>
            <Select placeholder={tr("เลือก")} options={optionsUser} />
          </Form.Item>
          <Form.Item name={`detail`} label={tr("รายละเอียด :")} required>
            <Input.TextArea maxLength={100} showCount />
          </Form.Item>
          <Form.Item name={`note`} label={tr("หมายเหตุ")}>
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
              >{tr("ยกเลิก")}</Button>
            </Form.Item>
            <Form.Item>
              <Button htmlType="submit" type="primary">{tr("ยืนยัน")}</Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};
