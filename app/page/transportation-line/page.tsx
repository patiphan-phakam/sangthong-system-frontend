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
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
  TmanagementData,
} from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { TransportTable } from "./components/transportion-table";
import { TransportCreat } from "./components/transportion-create";
import { TransportFilter } from "./components/transportion-filter";
import { useForm } from "antd/es/form/Form";
import TransportServices from "./services/index.service";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const moduleServices = TransportServices(useAxiosAuth);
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
    dataTransport: [],
    dataTransportCount: 0,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resTransportAll = await moduleServices.findTransports(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataTransport: resTransportAll.data,
      dataTransportCount: resTransportAll.total,
    });
  };

  const onClickModal = async (
    status: "create" | "edit",
    record: TdataTransport | null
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

  const onFinish = async (event: TdataTransportUpdateDto) => {
    if (managementData.titleModal === "edit") {
      await moduleServices
        .updateTransport(String(event.tptlId), {
          ...event,
          updatedAt: new Date(),
        })
        .then(({ data, err }) => {
          message.success("success");
        })
        .catch((err) => {
          console.log(err);
          message.error("error");
        });
    } else {
      await moduleServices
        .createTransport(event)
        .then((response) => {
          message.success("success");
        })
        .catch((err) => {
          console.log(err);
          message.error("error");
        });
    }
    form.resetFields();
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const onFilter = async (event: TdataTransportCreateDto) => {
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
            <div className=" ont-bold text-2xl">Transport</div>
            <Button type="primary" onClick={() => onClickModal("create", null)}>
              Add
            </Button>
          </div>
        }
      >
        <TransportFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }} title={`ข้อมูล`}>
        <TransportTable
          onClickModal={onClickModal}
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
        <TransportCreat
          form={form}
          managementData={managementData}
          onCancelModal={onCancelModal}
          onFinish={onFinish}
        />
      </Card>
    </Spin>
  );
}
