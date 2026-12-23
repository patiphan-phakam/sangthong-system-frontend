import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Input, Modal, Space } from "antd";
import React from "react";
import { ITCustomerSearchForm } from "../common";

type Props = {
  formFilter: FormInstance<ITCustomerSearchForm>;
  onFilter: (event: ITCustomerSearchForm) => void;
};

export const CustomerFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  return (
    <Form form={formFilter} onFinish={onFilter} layout="vertical">
      <div className=" grid md:grid-cols-4 gap-4">
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={`Membersoft`}
            name={`cusIdMembersoft`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={tr("ชื่อ")}
            name={`name`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={tr("ร้านค้า")}
            name={`storeName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={tr("ประเภทลูกค้า")}
            name={`cusTypeNo`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={tr("รหัสราคา")}
            name={`cusPriceNo`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={tr("อีเมล")}
            name={`email`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<ITCustomerSearchForm>
            label={tr("ที่อยู่")}
            name={`address`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Space>
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
