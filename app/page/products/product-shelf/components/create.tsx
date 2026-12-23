import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Modal, Space } from "antd";
import React from "react";
import {
  ProductShelfCreateInput,
  TmanageDataProductShelf,
} from "../common/product-barcode.type";

type Props = {
  managementData: TmanageDataProductShelf;
  onCancelModal: () => void;
  form: FormInstance;
  onFinish: (event: ProductShelfCreateInput, status: string) => void;
};

export const ProductShelfCreate: React.FC<Props> = ({
  form,
  onFinish,
  managementData,
  onCancelModal,
}) => {
  return (
    <Modal
      title={managementData.titleModal}
      open={managementData.statusModal}
      onCancel={onCancelModal}
      footer={[]}
    >
      <Form
        form={form}
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 18 }}
        onFinish={(e) => onFinish(e, managementData.titleModal)}
      >
        <Form.Item<ProductShelfCreateInput>
          label="Pro :"
          name={"proId"}
          className=" m-1"
          rules={[{ required: true, message: tr("โปรดระบุ") }]}
        >
          <Input />
        </Form.Item>
        <Form.Item<ProductShelfCreateInput>
          label="shelf :"
          name={"shelfId"}
          className=" m-1"
          rules={[{ required: true, message: tr("โปรดระบุ") }]}
        >
          <Input />
        </Form.Item>
        <div className=" flex justify-end">
          <Form.Item className=" m-1">
            <Space>
              <Button type="primary" htmlType="submit">{tr("ยืนยัน")}</Button>
              <Button onClick={onCancelModal}>{tr("ยกเลิก")}</Button>
            </Space>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
