import { tr } from "@/app/lib/pif/i18n";
import { CarOutlined } from "@ant-design/icons";
import { Button, Form, FormInstance, Input, Modal, Select, Switch } from "antd";
import React from "react";
import { InForm } from "../common";

export interface props {
  openModalEdit: boolean;
  formEdit: FormInstance;
  setOpenModalEdit: (status: boolean) => void;
  onSubmitEdit: (form: InForm) => void;
  optionsCars: { value: string; label: string }[];
  optionsActivity: { value: string; label: string }[];
  optionsUser: { value: string; label: string }[];
}

export const CarActivityLogEdit: React.FC<props> = ({
  openModalEdit,
  formEdit,
  setOpenModalEdit,
  onSubmitEdit,
  optionsCars,
  optionsActivity,
  optionsUser,
}): React.ReactElement => {
  return (
    <>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {tr("แก้ไขข้อมูล")}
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
                  setOpenModalEdit(false), formEdit.resetFields();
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
