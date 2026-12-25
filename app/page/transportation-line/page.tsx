"use client";
import { tr } from "@/app/lib/pif/i18n";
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
  ITCustomer,
  ITTransport,
  ITTransportForm,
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
import TransportionManage from "./components/transportion-manage";
import TransportAutoBind from "./components/transportion-auto-bind";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const transportServices = TransportServices(useAxiosAuth);
  const [form] = useForm();
  const [formFilter] = useForm();
  const [customerList, setCustomerList] = useState<ITCustomer[]>([]);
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
  const [transpotLineManage, setTranspotLineManage] = useState<
    | {
        tptlId: string;
        transpotLine: ITTransport[];
      }
    | undefined
  >();
  const [autoBind, setAutoBind] = useState(false);

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const resTransportAll = await transportServices.findTransports(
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
    status: "create" | "edit" | "delete",
    record: TdataTransport | null
  ) => {
    if (status === "edit" || status === "delete") {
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
      await transportServices
        .updateTransport(String(event.tptlId), {
          ...event,
          updatedAt: new Date(),
        })
        .then(({ data, err }) => {
          message.success(tr("บันทึกแล้ว"));
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || tr("บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        });
    } else if (managementData.titleModal === "delete") {
      console.log(event);
      await transportServices
        .deleteTransport(event.tptlId)
        .then(({ data, err }) => {
          message.success(tr("ลบแล้ว"));
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || tr("ลบไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        });
    } else {
      await transportServices
        .createTransport(event)
        .then((response) => {
          message.success(tr("เพิ่มแล้ว"));
        })
        .catch((err) => {
          console.log(err);
          message.error(err?.response?.data?.message || tr("เพิ่มไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        });
    }
    form.resetFields();
    setManagementData({ ...managementData, loading: true, statusModal: false });
  };

  const onFilter = async (event: TdataTransportCreateDto) => {
    const filter = { name: { contains: event.name } };
    setManagementData({
      ...managementData,
      params: filter,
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

  async function onSaveRoadMap(
    transpotId: string,
    trabspotLine: ITTransportForm[]
  ): Promise<void> {
    const form = trabspotLine.map((data, index) => ({
      cusId: data.cusId,
      level: index + 1,
      cusName: data.cusName,
      tptlId: transpotId,
    }));
    await transportServices
      .setTranspotLine(transpotId, form)
      .then(({ data, err }) => {
        message.success(tr("บันทึกแล้ว"));
        onManageLine(transpotId);
      })
      .catch((err) => {
        console.log(err);
        message.error(err?.response?.data?.message || tr("บันทึกไม่สำเร็จ — ลองใหม่อีกครั้ง"));
      });
  }

  async function onManageLine(tptlId: string): Promise<void> {
    const customers = await transportServices.findCustomerList();

    const lines = await transportServices.findTransportsLineByTptlId(tptlId);
    const selectedList = lines.data.map((line) => line.cusId);
    const customersOpt = customers.filter(
      (cus) => !selectedList.includes(cus.cusId)
    );

    setCustomerList(customersOpt);
    setTranspotLineManage({ tptlId: tptlId, transpotLine: lines.data });
  }

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">{tr("สายการขนส่ง")}</div>
            <div className="flex gap-2">
              <Button onClick={() => setAutoBind(true)}>{tr("ผูกร้านจากรหัสลูกค้า")}</Button>
              <Button type="primary" onClick={() => onClickModal("create", null)}>{tr("เพิ่ม")}</Button>
            </div>
          </div>
        }
        styles={{ body: { padding: 15 } }}
      >
        <TransportFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }} title={tr("ข้อมูล")}>
        <TransportTable
          onClickModal={onClickModal}
          managementData={managementData}
          onChangePagination={onChangePagination}
          onManageLine={onManageLine}
        />
        <TransportCreat
          form={form}
          managementData={managementData}
          onCancelModal={onCancelModal}
          onFinish={onFinish}
        />
        {transpotLineManage ? (
          <TransportionManage
            customerList={customerList}
            onSaveRoadMap={onSaveRoadMap}
            transpotLineManage={transpotLineManage}
            handleCloseModal={function (): void {
              setTranspotLineManage(undefined);
            }}
          />
        ) : (
          <></>
        )}
        <TransportAutoBind
          open={autoBind}
          services={transportServices}
          onClose={() => setAutoBind(false)}
        />
      </Card>
    </Spin>
  );
}
