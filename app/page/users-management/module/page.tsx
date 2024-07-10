"use client";
import {
  Breadcrumb,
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
  TdataModule,
  TdataModuleCreateDto,
  TdataModuleUpdateDto,
  TmanagementData,
} from "./common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ModuleTable } from "./components/module-table";
import { ModuleCreat } from "./components/module-creat";
import { ModuleFilter } from "./components/module-filter";
import { useForm } from "antd/es/form/Form";
import ModuleServices from "./services/index.service";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const moduleServices = ModuleServices(useAxiosAuth);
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
    dataModule: [],
    dataModuleCount: 0,
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resModuleAll = await moduleServices.findModules(
      managementData.params,
      skip,
      take
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataModule: resModuleAll.data,
      dataModuleCount: resModuleAll.total,
    });
  };

  const onClickModal = async (
    status: "create" | "edit",
    record: TdataModule | null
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

  const onFinish = async (event: TdataModuleUpdateDto) => {
    if (managementData.titleModal === "edit") {
      await moduleServices
        .updateModule(String(event.id), event)
        .then((response) => {
          message.success("success");
        })
        .catch((err) => {
          console.log(err);
          message.error("error");
        });
    } else {
      await moduleServices
        .createModule(event)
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

  const onFilter = async (event: TdataModuleCreateDto) => {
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
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },
          {
            title: "Module Management",
          },

          {
            title: "Module",
          },
        ]}
      />
      {/* <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Module</div>
      </Divider> */}
      <Card styles={{ body: { padding: 5 } }}>
        <div className=" flex justify-between pb-2">
          <div className=" font-bold text-2xl ">Module</div>
          <Button type="primary" onClick={() => onClickModal("create", null)}>
            Add
          </Button>
        </div>
      </Card>

      <Card styles={{ body: { padding: 5 } }}>
        <Collapse
          className="mb-5"
          items={[
            {
              key: "1",
              label: "Filter",
              children: (
                <ModuleFilter formFilter={formFilter} onFilter={onFilter} />
              ),
            },
          ]}
          defaultActiveKey={["1"]}
          ghost
        />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <ModuleTable
          onClickModal={onClickModal}
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
        <ModuleCreat
          form={form}
          managementData={managementData}
          onCancelModal={onCancelModal}
          onFinish={onFinish}
        />
      </Card>
    </Spin>
  );
}
