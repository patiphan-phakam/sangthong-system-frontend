"use client";
import {
  Button,
  Card,
  Form,
  Input,
  message,
  Modal,
  Spin,
  TablePaginationConfig,
} from "antd";
import React, { useEffect, useState } from "react";
import { ProductBarcodeTable } from "./components/table";
import { useForm } from "antd/es/form/Form";
import {
  ProductBarcodeCreateInput,
  TmanageDataProductBarcode,
} from "./common/product-barcode.type";
import { ProductBarcodeCreate } from "./components/create";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ProductBarcodeServices from "./services/product-barcode.service";
import { ExclamationCircleFilled } from "@ant-design/icons";

export default function ProductBarcodePage() {
  const { confirm } = Modal;
  const useAxiosAuth = UseAxiosAuth();
  const [form] = useForm();
  const [formFilter] = Form.useForm();
  const [managementData, setManagementData] =
    useState<TmanageDataProductBarcode>({
      pagination: {
        total: 0,
        current: 1,
        pageSize: 10,
      },
      params: {},
      titleModal: "",
      loading: true,
      statusModal: false,
      dataProductBarcode: [],
      dataProductBarcodeCount: 0,
    });
  const productServices = ProductBarcodeServices(useAxiosAuth);

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const result = await productServices.findAll(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      dataProductBarcode: result.data,
      dataProductBarcodeCount: result.total,
      pagination: { ...managementData.pagination, total: result.total },
      loading: false,
    });
  };

  const onClickModal = async (status: "create" | "edit", record: any) => {
    if (status === "edit") {
      form.setFieldsValue(record);
    }
    setManagementData({
      ...managementData,
      statusModal: true,
      titleModal: status,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  const onFinish = async (event: ProductBarcodeCreateInput, status: string) => {
    if (!event?.proId || !event?.barcode) return;
    const { proId, barcode } = event;
    const check = await productServices.checkbeforeCreate(proId, barcode);
    if (check.proId === 200 && check.barcode === 200) {
      message.error("มี ProId และ barcode นี้อยู่แล้ว");
      return false;
    }
    if (check.proId === 200) {
      message.error("มี ProId นี้อยู่แล้ว");
      return false;
    }
    if (check.barcode === 200) {
      message.error("มี barcode นี้อยู่แล้ว");
      return false;
    }
    if (status === "create") {
      await productServices.create({
        ...event,
        unitName: "",
      });
      message.success("create success");
    } else {
      const barcodeId = form.getFieldValue("barcodeId");
      await productServices.update(barcodeId, { ...event });
      message.success("edit success");
    }
    form.resetFields();
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const showDeleteConfirm = (barcodeId: string) => {
    confirm({
      title: "ต้องการลบข้อมูลนี้หรือไม่?",
      icon: <ExclamationCircleFilled />,
      content: "ตรวจสอบข้อมูลก่อนลบ",
      okText: "ใช่",
      okType: "danger",
      cancelText: "ไม่",
      onOk: async () => {
        const del = await productServices.delete(barcodeId);
        if (del) {
          form.resetFields();
          setManagementData({ ...managementData, loading: true });
          message.success("delete success");
        }
      },
      onCancel() {
        console.log("Cancel");
      },
    });
  };

  const onCancelModal = async () => {
    form.resetFields();
    setManagementData({ ...managementData, statusModal: false });
  };

  const onSubmitFilters = async (form: { barcode: ""; proId: "" }) => {
    const { barcode, proId } = form;
    setManagementData({
      ...managementData,
      params: {
        barcode: barcode ? { contains: barcode } : undefined,
        proId: proId ? { contains: proId } : undefined,
      },
      loading: true,
    });
  };

  return (
    <Card
      styles={{ body: { padding: 5 } }}
      title={
        <div className=" flex justify-between pb-2">
          <div className=" font-bold text-2xl ">Product Barcode</div>
        </div>
      }
    >
      <Card styles={{ body: { padding: 5 } }}>
        <div className=" flex justify-end">
          <Button type="primary" onClick={() => onClickModal("create", null)}>
            สร้าง
          </Button>
        </div>
        <Form
          form={formFilter}
          layout="vertical"
          autoComplete="off"
          onFinish={onSubmitFilters}
        >
          <div className=" grid grid-cols-2 gap-2">
            <Form.Item label="รหัสสินค้า :" name={"proId"} className=" m-1">
              <Input />
            </Form.Item>
            <Form.Item label="บาร์โค้ด :" name={"barcode"} className=" m-1">
              <Input />
            </Form.Item>
          </div>
          <div className=" flex justify-end">
            <Form.Item className=" m-1">
              <Button htmlType="submit">ค้นหา</Button>
            </Form.Item>
          </div>
        </Form>
      </Card>
      <Spin spinning={managementData.loading} size="large">
        <Card styles={{ body: { padding: 5 } }}>
          <ProductBarcodeTable
            onClickModal={onClickModal}
            managementData={managementData}
            onChangePagination={onChangePagination}
            showDeleteConfirm={showDeleteConfirm}
          />
          <ProductBarcodeCreate
            form={form}
            managementData={managementData}
            onCancelModal={onCancelModal}
            onFinish={onFinish}
          />
        </Card>
      </Spin>
    </Card>
  );
}
