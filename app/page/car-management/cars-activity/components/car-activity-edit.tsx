import { CarOutlined } from "@ant-design/icons";
import { Button, Form, FormInstance, Input, Modal, Switch } from "antd";
import React from "react";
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
            <Input />
          </Form.Item>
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
