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
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import CustomerCreateForm from "./components/customer-edit-form";
import { useForm } from "antd/es/form/Form";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CustomerServices from "../services/index.service";
import { ITCustomerForm } from "../common";
export default function CreateCustomerPage() {
  const { id } = useParams();
  const router = useRouter();
  const useAxiosAuth = UseAxiosAuth();
  const customerServices = CustomerServices(useAxiosAuth);
  const [addCustomerForm] = useForm();
  const [loading, setLoading] = useState<boolean>(false);

  async function onCreateCustomer(createForm: ITCustomerForm) {
    delete createForm["confirmPassword"];
    const data: ITCustomerForm = {
      ...createForm,
      longitude: parseFloat(createForm.longitude || "0"),
      latitude: parseFloat(createForm.latitude || "0"),
    };
    await customerServices
      .updateCustomer(id.toString(), data)
      .then((data) => {
        message.success(tr("แก้ไข Customer สำเร็จ"));
        setLoading(true);
      })
      .catch((err) => {
        message.error(tr("ผิดพลาด กรุณาลองใหม่"));
      });
  }

  useEffect(() => {
    if (id) {
      customerServices
        .findById(id.toString())
        .then((data) => {
          addCustomerForm.setFieldsValue(data);
          setLoading(false);
        })
        .catch((err) => {
          message.error(tr("ไม่พบข้อมูลลูกค้า"));
        });
    }
  }, [id, loading]);

  return (
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={<div className=" font-bold text-2xl ">{tr("แก้ไขลูกค้า")}</div>}>
        <CustomerCreateForm
          addCustomerForm={addCustomerForm}
          onCreateCustomer={onCreateCustomer}
        />
      </Card>
    </Spin>
  );
}
