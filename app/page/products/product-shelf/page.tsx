"use client";
import {
  Button,
  Card,
  Form,
  Input,
  message,
  Spin,
  TablePaginationConfig,
} from "antd";
import React, { useEffect, useState } from "react";
import { ProductShelfTable } from "./components/table";
import { useForm } from "antd/es/form/Form";
import {
  ProductShelfCreateInput,
  TmanageDataProductShelf,
} from "./common/product-barcode.type";
import { ProductShelfCreate } from "./components/create";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ProductShelfServices from "./services/product-barcode.service";

export default function ProductShelfPage() {
  const useAxiosAuth = UseAxiosAuth();
  const [form] = useForm();
  const [formFilter] = Form.useForm();
  const [managementData, setManagementData] = useState<TmanageDataProductShelf>(
    {
      pagination: {
        total: 0,
        current: 1,
        pageSize: 10,
      },
      params: {},
      titleModal: "",
      loading: true,
      statusModal: false,
      dataProductShelf: [],
      dataProductShelfCount: 0,
    }
  );
  const productShelfServices = ProductShelfServices(useAxiosAuth);

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    console.log(managementData)
    const result = await productShelfServices.findAll(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      dataProductShelf: result.data,
      dataProductShelfCount: result.total,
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

  const onFinish = async (event: ProductShelfCreateInput) => {
    await productShelfServices.create({
      ...event,
      level: 1,
    });
    message.success("create success");
    form.resetFields();
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const onCancelModal = async () => {
    form.resetFields();
    setManagementData({ ...managementData, statusModal: false });
  };

  const onSubmitFilters = async (form: ProductShelfCreateInput) => {
    const { shelfId, proId } = form;
    setManagementData({
      ...managementData,
      params: {
        shelfId: shelfId ? { contains: shelfId } : undefined,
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
          <div className=" font-bold text-2xl ">Product Shelf</div>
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
            <Form.Item<ProductShelfCreateInput>
              label="Shelf :"
              name={"shelfId"}
              className=" m-1"
            >
              <Input />
            </Form.Item>
            <Form.Item<ProductShelfCreateInput>
              label="Pro :"
              name={"proId"}
              className=" m-1"
            >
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
          <ProductShelfTable
            onClickModal={onClickModal}
            managementData={managementData}
            onChangePagination={onChangePagination}
          />
          <ProductShelfCreate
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
