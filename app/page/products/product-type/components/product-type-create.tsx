import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Modal, Switch } from "antd";
import React from "react";
// import { InForm } from "../common";

export interface props {
  formAdd: FormInstance;
  onSubmitSave: (form: any) => void;
  setOpenModalAdd: (status: boolean) => void;
  openModalAdd: boolean;
}

export const ProductTypeCreate: React.FC<props> = ({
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
        >{`Add`}</Button>
      </div>
      <Modal
        title={
          <div className="flex justify-start gap-2">
            {/* <CarOutlined /> */}
            {`Product Type`}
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
          <Form.Item name={`name`} label={tr("ชื่อ :")} required>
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
