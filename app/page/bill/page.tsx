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
  TbillFilter,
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
import { BillDetail } from "./components/bill-detail";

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
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);

    const resBillAll = await billServices.findBills(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataBill: resBillAll.data,
      dataBillCount: resBillAll.total,
    });
  };

  const onFilter = async (event: TbillFilter) => {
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

  const onClickModal = async (status: "detail", record: TdataBill | null) => {
    console.log(record);

    if (status === "detail") {
      form.setFieldsValue(record);
    }
    setManagementData({
      ...managementData,
      statusModal: true,
      titleModal: status,
    });
  };

  // const onCancelModal = async () => {
  //   form.resetFields();
  //   setManagementData({ ...managementData, statusModal: false });
  // };

  // const onFinish = async (event: TdataModuleUpdateDto) => {
  //   if (managementData.titleModal === "edit") {
  //     await moduleServices
  //       .updateModule(String(event.id), event)
  //       .then((response) => {
  //         message.success("success");
  //       })
  //       .catch((err) => {
  //         console.log(err);
  //         message.error("error");
  //       });
  //   } else {
  //     await moduleServices
  //       .createModule(event)
  //       .then((response) => {
  //         message.success("success");
  //       })
  //       .catch((err) => {
  //         console.log(err);
  //         message.error("error");
  //       });
  //   }
  //   form.resetFields();
  //   setManagementData({ ...managementData, loading: true, statusModal: false });
  // };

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
        <BillDetail form={form} managementData={managementData} />
      </Card>
    </Spin>
  );
}
