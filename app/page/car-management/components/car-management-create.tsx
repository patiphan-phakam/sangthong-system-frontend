import { Button, Form, FormInstance, Input, Modal, Switch } from "antd";
import React from "react";
import { InForm } from "../common";
import { CarOutlined } from "@ant-design/icons";

export interface props {
  formAdd: FormInstance;
  onSubmitSave: (form: InForm) => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
}

export const CarManagementCreate: React.FC<props> = ({
  onSubmitSave,
  setOpenModalAdd,
  openModalAdd,
  formAdd,
}) => {
  return (
    <>
      <div className=" flex justify-end mb-5">
        <Button
          type="primary"
          onClick={() => {
            setOpenModalAdd(true);
          }}
        >{`Add Car`}</Button>
      </div>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            <CarOutlined />
            {` New Car`}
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
          <Form.Item name={`carName`} label={`ชื่อรถยนต์ :`} required>
            <Input />
          </Form.Item>
          <div className="grid grid-cols-2 gap-2">
            <Form.Item name={`carBrand`} label={`ยี่ห้อ :`} required>
              <Input />
            </Form.Item>
            <Form.Item name={`carModel`} label={`รุ่นที่ผลิต :`} required>
              <Input />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Form.Item
              name={`carRegistration`}
              label={`ป้ายทะเบียน :`}
              required
            >
              <Input />
            </Form.Item>
            <Form.Item name={`carMileage`} label={`เลขไมล์ :`} required>
              <Input type="number" />
            </Form.Item>
          </div>
          <Form.Item name={`status`} label={`สถานะของรถยนต์ :`}>
            <Switch
              checkedChildren="พร้อมใช้งาน"
              unCheckedChildren="ไม่พร้อม"
              defaultChecked={true}
            />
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
