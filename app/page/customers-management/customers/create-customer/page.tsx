"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  Divider,
  message,
  Spin,
  TablePaginationConfig,
} from "antd";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import CustomerCreateForm from "./components/customer-create-form";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CustomerServices from "../services/index.service";
import { ITCustomerForm } from "../common";
export default function CreateCustomerPage() {
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const customerServices = CustomerServices(useAxiosAuth);
  const [addCustomerForm] = useForm();
  const [loading, setLoading] = useState<boolean>(false);

  async function onCreateCustomer(createForm: ITCustomerForm) {
    delete createForm["confirmPassword"];
    await customerServices
      .createCustomer(createForm)
      .then((data) => {
        message.success("สร้าง Customer สำเร็จ");
        router.push("/page/customers-management/customers");
      })
      .catch((err) => {
        message.error("ผิดพลาด กรุณาลองใหม่");
      });
  }

  return (
    <Spin spinning={loading} size="large">
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },
          { title: "Customers Management" },
          { href: "/page/customers-management/customers", title: "Customers" },
          {
            title: "Create Customer",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Create Customer</div>
      </Divider>
      <Card styles={{ body: { padding: 15 } }}>
        <CustomerCreateForm
          addCustomerForm={addCustomerForm}
          onCreateCustomer={onCreateCustomer}
        />
      </Card>
    </Spin>
  );
}
