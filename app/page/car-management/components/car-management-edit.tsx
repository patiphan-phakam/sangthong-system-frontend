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

export const CarManagementEdit: React.FC<props> = ({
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
            {` Update Car`}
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
              defaultChecked={formEdit.getFieldValue("carId")}
            />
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
