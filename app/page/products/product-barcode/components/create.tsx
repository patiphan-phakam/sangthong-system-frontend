import { Button, Form, FormInstance, Input, Modal, Space } from "antd";
import React from "react";
import {
  ProductBarcodeCreateInput,
  TmanageDataProductBarcode,
} from "../common/product-barcode.type";

type Props = {
  managementData: TmanageDataProductBarcode;
  onCancelModal: () => void;
  form: FormInstance;
  onFinish: (event: ProductBarcodeCreateInput, status: string) => void;
};

export const ProductBarcodeCreate: React.FC<Props> = ({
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
        <Form.Item
          label="รหัสสินค้า :"
          name={"proId"}
          className=" m-1"
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="บาร์โค้ด :"
          name={"barcode"}
          className=" m-1"
          rules={[{ required: true, message: "โปรดระบุ" }]}
        >
          <Input />
        </Form.Item>
        <div className=" flex justify-end">
          <Form.Item className=" m-1">
            <Space>
              <Button type="primary" htmlType="submit">
                ยืนยัน
              </Button>
              <Button onClick={onCancelModal}>ยกเลิก</Button>
            </Space>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
