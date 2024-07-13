"use client";
import {
  Button,
  Card,
  Collapse,
  Divider,
  Spin,
  TablePaginationConfig,
  message,
} from "antd";
import React, { useEffect, useState } from "react";
import {
  TdataBill,
  TdataBillCreateDto,
  TdataBillUpdateDto,
  TmanagementData,
} from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "./services/bill.service";
import { BillTable } from "./components/bill-table";
import { BillFilter } from "./components/bill-filter";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [form] = useForm();
  const [formFilter] = useForm();
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    dataBill: [],
    dataBillCount: 0,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    // const skip =
    //   (Number(managementData.pagination.current) - 1) *
    //   Number(managementData.pagination.pageSize);
    // const take = Number(managementData.pagination.pageSize);
    // const resbillAll = await billServices.findBills({
    //   ...managementData.params,
    //   skip,
    //   take
    // });
    setManagementData({
      ...managementData,
      loading: false,
    //   dataBill: resbillAll.data,
    //   dataBillCount: resbillAll.total,
    });
  };

  const onClickModal = async (
    status: "create" | "edit",
    record: TdataBill | null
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

  const onCancelModal = async () => {
    form.resetFields();
    setManagementData({ ...managementData, statusModal: false });
  };

  const onFinish = async (event: TdataBillUpdateDto) => {
    // if (managementData.titleModal === "edit") {
    //   await billServices
    //     .updateBill(String(event.id), event)
    //     .then((response) => {
    //       message.success("success");
    //     })
    //     .catch((err) => {
    //       console.log(err);
    //       message.error("error");
    //     });
    // } else {
    //   await billServices
    //     .createBill(event)
    //     .then((response) => {
    //       message.success("success");
    //     })
    //     .catch((err) => {
    //       console.log(err);
    //       message.error("error");
    //     });
    // }
    // form.resetFields();
    // setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const onFilter = async (event: TdataBillCreateDto) => {
    setManagementData({
      ...managementData,
      params: event,
      loading: true,
    });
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
        title={
          <div className="flex justify-between pb-2">
            <div className=" ont-bold text-2xl">Bill</div>
            {/* <Button type="primary" onClick={() => onClickModal("create", null)}>
              Add
            </Button> */}
          </div>
        }
      >
        <BillFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <BillTable
          onClickModal={onClickModal}
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
        {/* <BillCreat
          form={form}
          managementData={managementData}
          onCancelModal={onCancelModal}
          onFinish={onFinish}
        /> */}
      </Card>
    </Spin>
  );
}
