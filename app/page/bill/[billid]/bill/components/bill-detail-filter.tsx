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
  Spin,
} from "antd";
import React, { useState } from "react";
import {
  TdataBillWithdrawDetailCreate,
  TdataBillWithDrawDetail,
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
  const [dataSearch, setDataSearch] = useState<TdataBillWithDrawDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [optionProductUnit, setOptionProductUnit] = useState<
    {
      id: number;
      unitId: null;
      orderUnit: number;
      unitName: string;
      unitNum: number;
      unitNumPrice: number;
      unitNumCheck: number;
      createdAt: string;
      updatedAt: null;
      proId: string;
    }[]
  >([]);

  const conFrimSelect = async (bwddId: string) => {
    if (bwddId === undefined) return;
    formFilter.resetFields();
    setModalConfrim(true);
    const data = dataSearch.filter(
      (item: TdataBillWithDrawDetail) => item.bwddId === bwddId
    );
    const resProductUnit = await billServices.findProductUnit(data[0].proId);
    setOptionProductUnit(resProductUnit);
    formFilter.setFieldsValue({
      bwddId: data[0].bwddId,
      billId: data[0].billId,
      proName: data[0].proName,
      proId: data[0].proId,
      proNum: 0,
      proUnit: resProductUnit[0].unitName,
      proPrice: data[0].proPrice,
      proPriceTotal: data[0].proPriceTotal,
      orderNum: data[0].orderNum,
      proNo: data[0].proNo,
    });
  };

  const onValidateProNum = (value: number): Promise<string | undefined> =>
    billServices.validateProNum(formFilter.getFieldValue("bwddId"), value);

  const onValidateProUnit = (value: string): Promise<string | undefined> =>
    billServices.validateProUnit(formFilter.getFieldValue("bwddId"), value);

  const findDataBillDetail = async (event: string) => {
    setLoading(true);
    if (event === "") {
      return setLoading(false);
    }
    const query = {
      billId: managementData.params.billId,
      search: event,
    };
    const { data } = await billServices.findBillWithDrawDetailByBillId(query);
    setDataSearch(data);
    setLoading(false);
  };

  const onSubmitProduct = async (event: TdataBillWithdrawDetailCreate) => {
    const validationFailReason = await billServices.validateDuplicate(
      event.bwddId
    );
    if (validationFailReason) {
      return message.error(validationFailReason);
    }
    await billServices.updateBillWithdrawDetail(event.bwddId, "COMPLETE");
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
              disabled={
                managementData.dataBillWithdraw?.status === "NEW" ? true : false
              }
              allowClear
              filterOption={false}
              showSearch
              placeholder={
                managementData.dataBillWithdraw?.status === "NEW"
                  ? "กรุณากดเริ่มบิล!"
                  : "ค้นหาสินค้า"
              }
              onSearch={findDataBillDetail}
              onChange={conFrimSelect}
              options={dataSearch.map((item: TdataBillWithDrawDetail) => ({
                value: item.bwddId,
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
        onCancel={() => {
          formSearch.resetFields();
          setModalConfrim(false);
        }}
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
            <Form.Item name={"bwddId"} hidden>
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
                options={optionProductUnit.map(
                  (item: {
                    id: number;
                    unitId: null;
                    orderUnit: number;
                    unitName: string;
                    unitNum: number;
                    unitNumPrice: number;
                    unitNumCheck: number;
                    createdAt: string;
                    updatedAt: null;
                    proId: string;
                  }) => ({ value: item.unitName, label: item.unitName })
                )}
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
