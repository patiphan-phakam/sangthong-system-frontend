"use client";

import React from "react";
import { Modal, Form, Input, InputNumber, Button } from "antd";
import type { FormInstance } from "antd/es/form";
import { IProductUnit } from "../../types";

interface ProductUnitCreateModalProps {
  form: FormInstance<IProductUnit>;
  data: IProductUnit;
  open: boolean;
  onCancel: () => void;
  onSubmit: (values: IProductUnit) => void;
  action: string;
}

const ProductUnitCreateModal: React.FC<ProductUnitCreateModalProps> = ({
  form,
  open,
  onCancel,
  onSubmit,
  action,
}) => {
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onSubmit(values);
      form.resetFields();
    } catch (error) {
      console.error("Validation Failed:", error);
    }
  };

  return (
    <Modal
      open={open}
      title={
        action === "create" ? "Create Product Unit" : "Update Product Unit"
      }
      onCancel={() => {
        form.resetFields();
        onCancel();
      }}
      onOk={handleOk}
      okText={action === "create" ? "Create" : "Update"}
      cancelText="Cancel">
      <Form
        form={form}
        layout="vertical"
        name="product_unit_create_form"
        initialValues={{ unitNumCheck: 0 }}>
        <Form.Item
          name="unitName"
          label="ชื่อหน่วย"
          rules={[{ required: true, message: "กรอกชื่อหน่วย" }]}>
          <Input />
        </Form.Item>

        <Form.Item
          name="orderUnit"
          label="ลำดับหน่วย"
          rules={[{ required: true, message: "กรอกลำดับหน่วย" }]}>
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item
          name="unitNum"
          label="จำนวนต่อหน่วย"
          rules={[{ required: true, message: "กรอกจำนวนต่อหน่วย" }]}>
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item
          name="unitNumCheck"
          label="จำนวนต่อหน่วย (เช็ค)"
          rules={[
            { required: true, message: "กรอกจำนวนต่อหน่วย (เช็ค)" },
          ]}>
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item
          name="unitNumPrice"
          label="จำนวนต่อหน่วย (ราคา)"
          rules={[
            { required: true, message: "กรอกจำนวนต่อหน่วย (ราคา)" },
          ]}>
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ProductUnitCreateModal;
