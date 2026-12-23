"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import {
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
        message.success(tr("สร้าง Customer สำเร็จ"));
        router.push("/page/customers-management/customers");
      })
      .catch((err) => {
        message.error(tr("ผิดพลาด กรุณาลองใหม่"));
      });
  }

  return (
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={<div className=" font-bold text-2xl ">{tr("เพิ่มลูกค้า")}</div>}
      >
        <CustomerCreateForm
          addCustomerForm={addCustomerForm}
          onCreateCustomer={onCreateCustomer}
        />
      </Card>
    </Spin>
  );
}
