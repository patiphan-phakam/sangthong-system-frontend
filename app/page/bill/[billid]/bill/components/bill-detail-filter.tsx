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
import {
  TdataBillWithdrawDetailCreate,
  TdataBillDetail,
  TmanagementDataDetail,
} from "../../../common";
import BillServices from "../../../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";

type Props = {
  formFilter: FormInstance;
  managementData: TmanagementDataDetail;
  setManagementData: (data: TmanagementDataDetail) => void;
};

export const BillDetailFilter: React.FC<Props> = ({
  formFilter,
  managementData,
  setManagementData,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [formSearch] = useForm();
  const [modalConfrim, setModalConfrim] = useState<boolean>(false);
  const [dataSearch, setDataSearch] = useState<TdataBillDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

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
    if (billDetailId === undefined) return;
    formFilter.resetFields();
    setModalConfrim(true);
    const data = dataSearch.filter(
      (item: TdataBillDetail) => item.billDetailId === billDetailId
    );
    formFilter.setFieldsValue({
      billDetailId: data[0].billDetailId,
      billId: data[0].billId,
      proName: data[0].proName,
      proId: data[0].proId,
      proNum: 0,
      proUnit: mockDataUnit[0].name,
      proPrice: data[0].proPrice,
      proPriceTotal: data[0].proPriceTotal,
      orderNum: data[0].orderNum,
      proNo: data[0].proNo,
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

  const findDataBillDetail = async (event: string) => {
    if (event === "") return setDataSearch([]);
    setLoading(true);
    const billId = formSearch.getFieldValue("billId");
    const query = {
      billId: billId,
      search: event,
    };
    const resSearch = await billServices.findBillDetails(query);
    setDataSearch(resSearch.data);
    setLoading(false);
  };

  const onSubmitProduct = async (event: TdataBillWithdrawDetailCreate) => {
    const validationFailReason = await billServices.validateDuplicate(
      event.billId,
      event.proNo
    );
    if (validationFailReason) {
      return message.error(validationFailReason);
    }
    await billServices.updateBill(event.billId, {
      billWithdrawStatus: "INPROGRESS",
    });
    await billServices.updateBillWithdraw(event.billId, {
      status: "INPROGRESS",
    });
    await billServices.createBillWithdrawDetail(event);
    setManagementData({
      ...managementData,
      loading: true,
    });
    message.success("สำเร็จ");
    formSearch.resetFields();
    setDataSearch([]);
    setModalConfrim(false);
  };

  return (
    <>
      <Form form={formSearch}>
        <div className=" grid grid-cols-2">
          <Form.Item
            name={"billDetailId"}
            rules={[{ required: true, message: "โปรดเลือกข้อมูล!" }]}
          >
            <Select
              loading={loading}
              disabled={managementData.dataBillWithdraw === null ? true : false}
              showSearch
              allowClear
              placeholder={
                managementData.dataBillWithdraw === null
                  ? "กรุณากดเริ่มบิล!"
                  : "ค้นหาสินค้า"
              }
              optionFilterProp="label"
              onSearch={findDataBillDetail}
              onChange={conFrimSelect}
              options={dataSearch.map((item: TdataBillDetail) => ({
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
            <Form.Item name={"orderNum"} hidden>
              <Input />
            </Form.Item>
            <Form.Item name={"proNo"} hidden>
              <Input />
            </Form.Item>
            <Form.Item name={"billId"} hidden>
              <Input />
            </Form.Item>
            <Form.Item name={"billDetailId"} hidden>
              <Input />
            </Form.Item>
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proName"}
              label="ชื่อสินค้า"
              className=" m-2"
            >
              <Input className=" border-none" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proId"}
              label="รหัสสินค้า"
              className=" m-2"
            >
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
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proPrice"}
              label="ราคาต่อหน่วย"
              className=" m-2"
            >
              <InputNumber className=" w-full" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillWithdrawDetailCreate>
              name={"proPriceTotal"}
              label="ราคารวมต่อสินค้า"
              className=" m-2"
            >
              <InputNumber className=" w-full" readOnly />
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
