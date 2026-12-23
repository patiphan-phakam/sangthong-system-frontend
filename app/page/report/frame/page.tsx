"use client";
import {
  Breadcrumb,
  Button,
  Card,
  Collapse,
  Divider,
  message,
  Spin,
  TablePaginationConfig,
} from "antd";
import React, { useEffect, useState } from "react";
import { TmanageData, TproductCreateDto, TproductData } from "./common";
import { useForm } from "antd/es/form/Form";
import { ProductCreate } from "./components/product-create";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ProductServices from "./services/product.service";
import { ProductTable } from "./components/product-table";

export default function ProductPage() {
  const useAxiosAuth = UseAxiosAuth();
  const productServices = ProductServices(useAxiosAuth);
  const [form] = useForm();
  const [managementData, setManagementData] = useState<TmanageData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    dataProduct: [],
    dataProductCount: 0,
  });

  useEffect(() => {
    featchData();
  }, [managementData.loading]);

  const onClickModal = async (
    status: "create" | "edit",
    record: TproductData | null
  ) => {
    if (status === "edit") {
      form.setFieldsValue(record);
    }
    setManagementData({
      ...managementData,
      statusModal: true,
      titleModal: status,
    });
  };

  const featchData = async () => {
    // const resRoleAll = await roleServices.findRoles();
    // const treeData = findProduct(resRoleAll, null);
    setManagementData({
      ...managementData,
      loading: false,
    });
  };

  const onCancelModal = async () => {
    form.resetFields();
    setManagementData({ ...managementData, statusModal: false });
  };

  const onFinish = async (event: TproductCreateDto) => {
    if (managementData.titleModal === "edit") {
      // await moduleServices
      //   .updateModule(String(event.id), event)
      //   .then((response) => {
      //     message.success("บันทึกแล้ว");
      //   })
      //   .catch((err) => {
      //     console.log(err);
      //     message.error(err?.response?.data?.message || "บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง");
      //   });
    } else {
      await productServices
        .createProduct(event)
        .then(({ data }) => {
          message.success("เพิ่มแล้ว");
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || "เพิ่มไม่สำเร็จ — ลองใหม่อีกครั้ง");
        });
    }
    form.resetFields();
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        styles={{ body: { padding: 5 } }}
        title={
          <div className=" flex justify-between pb-2">
            <div className=" font-bold text-2xl ">Product</div>
            <Button type="primary" onClick={() => onClickModal("create", null)}>
              Add
            </Button>
          </div>
        }
      >
        Filter
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <ProductTable
          onClickModal={onClickModal}
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
        <ProductCreate
          form={form}
          managementData={managementData}
          onCancelModal={onCancelModal}
          onFinish={onFinish}
        />
      </Card>
    </Spin>
  );
}
