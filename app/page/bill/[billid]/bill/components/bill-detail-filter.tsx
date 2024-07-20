import {
  Button,
  Col,
  Form,
  FormInstance,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
} from "antd";
import React, { useState } from "react";
import { TdataBillWithdrawDetailCreate, TdataBillDetail } from "../../../common";
import BillServices from "../../../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";

type Props = {
  formFilter: FormInstance;
  onSubmitProduct: (event: TdataBillWithdrawDetailCreate) => void;
};

export const BillDetailFilter: React.FC<Props> = ({
  formFilter,
  onSubmitProduct,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [modalConfrim, setModalConfrim] = useState<boolean>(false);
  const dataMock: TdataBillDetail[] = [
    {
      id: 1,
      billDetailId: "0002",
      billId: "ac659859-784c-4195-8c49-819e7aec1ed7",
      orderId: "OR1720860678942",
      orderNum: "1",
      proId: "2",
      proNo: "ก298",
      proName: "โกเฟ้น",
      proNum: 5,
      proUnit: "กล่องเล็ก",
      proPrice: "78.00",
      proPriceTotal: "390.00",
      createdAt: "2024-07-15T15:43:04.901Z",
      updatedAt: "2024-07-15T15:43:04.901Z",
    },
    {
      id: 2,
      billDetailId: "0003",
      billId: "ac659859-784c-4195-8c49-819e7aec1ed7",
      orderId: "OR1720860678942",
      orderNum: "1",
      proId: "3",
      proNo: "ก299",
      proName: "คอลเกต",
      proNum: 5,
      proUnit: "กล่องเล็ก",
      proPrice: "78.00",
      proPriceTotal: "390.00",
      createdAt: "2024-07-20T14:40:33.653Z",
      updatedAt: "2024-07-20T14:40:33.653Z",
    },
  ];

  const mockDataUnit = [
    {
      name: "โหล",
    },
    {
      name: "ขวด",
    },
    {
      name: "ลัง",
    },
    {
      name: "กล่องเล็ก",
    },
  ];

  const conFrimSelect = async (billDetailId: string) => {
    setModalConfrim(true);
    const data = dataMock.filter(
      (item: TdataBillDetail) => item.billDetailId === billDetailId
    );
    console.log(data[0]);
    formFilter.setFieldsValue({
      billDetailId: data[0].billDetailId,
      proName: data[0].proName,
      proId: data[0].proId,
      proNum: 0,
      proUnit: mockDataUnit[0].name,
      proPrice: data[0].proPrice,
      proPriceTotal: data[0].proPriceTotal,
    });
  };

  const onValidateProNum = (value: number): Promise<string | undefined> =>
    billServices.validateProNum(
      formFilter.getFieldValue("billDetailId"),
      value
    );

  const onValidateProUnit = (value: string): Promise<string | undefined> =>
    billServices.validateProUnit(
      formFilter.getFieldValue("billDetailId"),
      value
    );

  const onChangUnit = async (value: number, option: any) => {
    const validationFailReason = await onValidateProUnit(option.label);
    if (validationFailReason) {
      return message.error(validationFailReason);
    }
  };

  return (
    <>
      <Form>
        <div className=" grid grid-cols-2 pb-2">
          <Input placeholder="ค้นหาข้อมูล" />
        </div>
        <div className=" grid grid-cols-2">
          <Form.Item
            name={"billDetailId"}
            rules={[{ required: true, message: "โปรดเลือกข้อมูล!" }]}
          >
            <Select
              showSearch
              allowClear
              placeholder="Select a person"
              optionFilterProp="label"
              onChange={conFrimSelect}
              options={dataMock.map((item: TdataBillDetail) => ({
                value: item.billDetailId,
                label: item.proName,
              }))}
            />
          </Form.Item>
        </div>
      </Form>
      <Modal
        title="ยืนยันการ เบิกบิล"
        open={modalConfrim}
        // onOk={handleOk}
        onCancel={() => setModalConfrim(false)}
        footer={[]}
      >
        <Form
          form={formFilter}
          labelCol={{ sm: 4, md: 8 }}
          onFinish={onSubmitProduct}
        >
          <Col span={24} md={20}>
            <Form.Item name={"billDetailId"} hidden>
              <Input />
            </Form.Item>
            <Form.Item<TdataBillWithdrawDetailCreate> name={"proName"} label="ชื่อสินค้า" className=" m-2">
              <Input className=" border-none" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate> name={"proId"} label="รหัสสินค้า" className=" m-2">
              <Input className=" border-none" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proNum"}
              label="จำนวน"
              className=" m-2"
              rules={[
                { required: true, message: "กรุณากรอกข้อมูล" },
                {
                  validator: async (rule, value, callback) => {
                    const validationFailReason = await onValidateProNum(value);
                    if (validationFailReason) {
                      throw new Error(validationFailReason);
                    }
                  },
                },
              ]}
            >
              <InputNumber className=" w-full" />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proUnit"}
              label="หน่วย"
              className=" m-2"
              rules={[
                { required: true, message: "กรุณากรอกข้อมูล" },
                {
                  validator: async (rule, value, callback) => {
                    const validationFailReason = await onValidateProUnit(value);
                    if (validationFailReason) {
                      throw new Error(validationFailReason);
                    }
                  },
                },
              ]}
            >
              <Select
                options={mockDataUnit.map((item: { name: string }) => ({
                  value: item.name,
                  label: item.name,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate> name={"proPrice"} label="ราคาต่อหน่วย" className=" m-2">
              <InputNumber className=" w-full" />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proPriceTotal"}
              label="ราคารวมต่อสินค้า"
              className=" m-2"
            >
              <InputNumber className=" w-full" />
            </Form.Item>
          </Col>
          <div className=" flex justify-end">
            <Form.Item>
              <Button type="primary" htmlType="submit">
                Submit
              </Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};
