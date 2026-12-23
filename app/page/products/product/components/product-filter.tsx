import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input } from "antd";
import React from "react";

export interface props {
  FormFilter: FormInstance;
  onFilter: (event: {
    nameThai: string;
    barcode: string;
    TypeNo: string;
    proId: string;
  }) => void;
}

export const ProductFilter: React.FC<props> = ({ FormFilter, onFilter }) => {
  return (
    <>
      <Form form={FormFilter} onFinish={onFilter} layout="vertical">
        <div className=" grid md:grid-cols-4 gap-2">
          <div>
            <Form.Item name={"proId"} className="m-0" label={tr("รหัสสินค้า")}>
              <Input />
            </Form.Item>
          </div>
          <div>
            <Form.Item
              name={"nameThai"}
              className="m-0"
              label={tr("ชื่อสินค้า (ไทย)")}
            >
              <Input />
            </Form.Item>
          </div>

          <div>
            <Form.Item name={"barcode"} className="m-0" label="Barcode">
              <Input />
            </Form.Item>
          </div>
          <div>
            <Form.Item name={"TypeNo"} className="m-0" label="TypeNo">
              <Input />
            </Form.Item>
          </div>
        </div>
        <div className=" flex justify-end">
          <Form.Item className="m-0 pt-1">
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </Form.Item>
        </div>
      </Form>
    </>
  );
};
