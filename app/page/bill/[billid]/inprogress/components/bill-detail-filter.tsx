import { tr } from "@/app/lib/pif/i18n";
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
  Image,
} from "antd";
import React, { useState } from "react";
import BillServices from "../../../services/bill.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import {
  TdataBillCheckDetail,
  TdataBillCheckDetailCreate,
  TmanagementDataBillCheck,
} from "../common/bill-check";
import BillCheckServices from "../services/bill-check.service";
import AudioPlayer from "../../AudioPlay";

type Props = {
  formFilter: FormInstance;
  managementData: TmanagementDataBillCheck;
  setManagementData: (data: TmanagementDataBillCheck) => void;
};

export const BillDetailFilter: React.FC<Props> = ({
  formFilter,
  managementData,
  setManagementData,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const billServices = BillServices(useAxiosAuth);
  const [formSearch] = useForm();
  const [formSearchBarCode] = useForm();
  const [modalConfrim, setModalConfrim] = useState<boolean>(false);
  const [dataSearch, setDataSearch] = useState<TdataBillCheckDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [isFail, setIsFail] = useState<boolean>(false);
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

  const conFrimSelect = async (bcdId: string) => {
    if (bcdId === undefined) return;
    formFilter.resetFields();
    setModalConfrim(true);
    const data = dataSearch.filter(
      (item: TdataBillCheckDetail) => item.bcdId === bcdId
    );
    const resProductUnit = await billServices.findProductUnit(data[0].proId);
    setOptionProductUnit(resProductUnit);
    formFilter.setFieldsValue({
      proImage: `/api/images/products/${data[0].proImage}`,
      bcdId: data[0].bcdId,
      billId: data[0].billId,
      proName: data[0].proName,
      proId: data[0].proId,
      proNum: 0,
      proUnit: resProductUnit[0].id,
      proPrice: data[0].proPrice,
      proPriceTotal: data[0].proPriceTotal,
      orderNum: data[0].orderNum,
      proNo: data[0].proNo,
    });
  };

  const onValidateProNum = (value: number): Promise<string | undefined> =>
    billCheckServices.validateProNum(formFilter.getFieldValue("bcdId"), value);

  const onValidateProUnit = (value: string): Promise<string | undefined> =>
    billCheckServices.validateProUnit(
      formFilter.getFieldValue("bcdId"),
      formFilter.getFieldValue("proId"),
      value
    );

  const findDataBillDetail = async (event: string) => {
    setLoading(true);
    if (event === "") {
      return setLoading(false);
    }
    const query = {
      billId: managementData.params.billId,
      search: event,
    };
    const { data } = await billCheckServices.findBillCheckDetailByBillId(query);
    setDataSearch(data);
    setLoading(false);
  };

  const onSubmitProduct = async (event: TdataBillCheckDetailCreate) => {
    const validationFailReason = await billCheckServices.validateDuplicate(
      event.bcdId
    );
    if (validationFailReason) {
      return message.error(validationFailReason);
    }
    await billCheckServices.updateBillCheckDetail(event.bcdId, "COMPLETE");
    setManagementData({
      ...managementData,
      loading: true,
    });
    message.success(tr("สำเร็จ"));
    formSearch.resetFields();
    setDataSearch([]);
    setModalConfrim(false);
  };

  const searchBarCode = async (event: { barcode: string }) => {
    if (event && event.barcode) {
      const resUpdate = await billCheckServices.searchProductBarCodeBillCheck(
        managementData.params.billId,
        event.barcode
      );
      if (resUpdate) {
        setIsSuccess(true);
        setTimeout(() => setIsSuccess(false), 500);
        message.success(tr("บันทึกแล้ว"));
        formSearchBarCode.setFieldValue("barcode", "");
        setManagementData({
          ...managementData,
          loading: true,
        });
      } else {
        setIsFail(true);
        setTimeout(() => setIsFail(false), 500);
      }
    }
  };

  return (
    <>
      <Form form={formSearch}>
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item
            name={"billDetailId"}
            rules={[{ required: true, message: tr("โปรดเลือกข้อมูล!") }]}
          >
            <Select
              loading={loading}
              disabled={
                managementData.dataBillCheck?.status === "NEW" ? true : false
              }
              allowClear
              filterOption={false}
              showSearch
              placeholder={
                managementData.dataBillCheck?.status === "NEW"
                  ? tr("กรุณากดเริ่มบิล!")
                  : tr("ค้นหาสินค้า")
              }
              onSearch={findDataBillDetail}
              onChange={conFrimSelect}
              options={dataSearch.map((item: TdataBillCheckDetail) => ({
                value: item.bcdId,
                label: item.proName,
              }))}
            />
          </Form.Item>
          <Form form={formSearchBarCode} onValuesChange={searchBarCode}>
            <Form.Item name={"barcode"}>
              <Input className="w-full" placeholder="bar code" />
            </Form.Item>
          </Form>
        </div>
      </Form>
      <AudioPlayer
        src={`${process.env.BACKEND_URL}/api/voice-file/mp3/success`}
        playOnSuccess={isSuccess}
      />
      <AudioPlayer
        src={`${process.env.BACKEND_URL}/api/voice-file/mp3/fail`}
        playOnSuccess={isFail}
      />
      <Modal
        title={tr("ยืนยันการ เช็คของ")}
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
            <Form.Item name={"proImage"} label={tr("รูปภาพ")} className=" m-2">
              <Image
                width="50%"
                height="50%"
                src={
                  formFilter.getFieldValue("proImage")
                    ? formFilter.getFieldValue("proImage")
                    : `error`
                }
                fallback="data:image/png;base64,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"
              />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item name={"orderNum"} hidden>
              <Input />
            </Form.Item>
            <Form.Item name={"bcdId"} hidden>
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
            <Form.Item<TdataBillCheckDetailCreate>
              name={"proName"}
              label={tr("ชื่อสินค้า")}
              className=" m-2"
            >
              <Input className=" border-none" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillCheckDetailCreate>
              name={"proId"}
              label={tr("รหัสสินค้า")}
              className=" m-2"
            >
              <Input className=" border-none" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillCheckDetailCreate>
              name={"proNum"}
              label={tr("จำนวน")}
              className=" m-2"
              rules={[
                { required: true, message: tr("กรุณากรอกข้อมูล") },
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
            <Form.Item<TdataBillCheckDetailCreate>
              name={"proUnit"}
              label={tr("หน่วย")}
              className=" m-2"
              rules={[
                { required: true, message: tr("กรุณากรอกข้อมูล") },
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
                  }) => ({ value: item.id, label: item.unitName })
                )}
              />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillCheckDetailCreate>
              name={"proPrice"}
              label={tr("ราคาต่อหน่วย")}
              className=" m-2"
            >
              <InputNumber className=" w-full" readOnly />
            </Form.Item>
          </Col>
          <Col span={24} md={20}>
            <Form.Item<TdataBillCheckDetailCreate>
              name={"proPriceTotal"}
              label={tr("ราคารวมต่อสินค้า")}
              className=" m-2"
            >
              <InputNumber className=" w-full" readOnly />
            </Form.Item>
          </Col>
          <div className=" flex justify-end">
            <Form.Item>
              <Button type="primary" htmlType="submit">
                {tr("ยืนยัน")}
              </Button>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
};
