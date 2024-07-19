import {
  Button,
  Form,
  FormInstance,
  Input,
  Modal,
  Switch,
  Upload,
  UploadProps,
} from "antd";
import React from "react";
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
