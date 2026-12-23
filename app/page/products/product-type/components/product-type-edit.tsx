import { tr } from "@/app/lib/pif/i18n";
import { CarOutlined } from "@ant-design/icons";
import { Button, Form, FormInstance, Input, Modal, Switch } from "antd";
import React from "react";

export interface props {
  openModalEdit: boolean;
  formEdit: FormInstance;
  setOpenModalEdit: (status: boolean) => void;
  onSubmitEdit: (form: any) => void;
}

export const ProductTypeEdit: React.FC<props> = ({
  openModalEdit,
  formEdit,
  setOpenModalEdit,
  onSubmitEdit,
}) => {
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
          <Form.Item name={`name`} label={tr("ชื่อ :")} required>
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
