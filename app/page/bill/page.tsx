"use client";
import { tr } from "@/app/lib/pif/i18n";
import {
  Button,
  Card,
  Collapse,
  Divider,
  Modal,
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
import Link from "next/link";
import { ExclamationCircleFilled } from "@ant-design/icons";
import dayjs from "dayjs";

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
    params: {
      date: [
        dayjs(new Date()).startOf("date"),
        dayjs(new Date()).endOf("date"),
      ],
    },
    titleModal: "",
    loading: true,
    statusModal: false,
    dataBill: [],
    dataBillCount: 0,
  });
  const [dataDetail, setDataDetail] = useState<any>();
  const [dataBillDetail, setDataBillDetail] = useState<any>();

  useEffect(() => {
    formFilter.setFieldValue("date", [
      dayjs(new Date()).startOf("date"),
      dayjs(new Date()).endOf("date"),
    ]);
    formFilter.setFieldValue("rangeDate", "toDay");
  }, []);

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);

    const resBillAll = await billServices.findBills(
      {
        ...managementData.params,
      },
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

  const showConfirm = async (id: number) => {
    Modal.confirm({
      title: tr("แน่ใจแล้วใช่ไหม ?"),
      icon: <ExclamationCircleFilled />,
      content: tr("สถานะบิลจะเปลี่ยนเป็น COMPLETE"),
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        const resDel = await billServices.CompleteBill(id);
        if (resDel) {
          message.success(tr("จบบิลแล้ว"));
          setManagementData({
            ...managementData,
            loading: true,
          });
        }
      },
      onCancel() {},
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
    if (status === "detail") {
      setDataDetail(record);
      setDataBillDetail(record?.billDetail);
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

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className="font-bold text-2xl">{tr("บิล")}</div>
            <Link href={"/page/bill/create-bill"}>
              <Button type="primary">{tr("เพิ่ม")}</Button>
            </Link>
          </div>
        }
        styles={{ body: { padding: 15 } }}
      >
        <BillFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <BillTable
          onClickModal={onClickModal}
          managementData={managementData}
          onChangePagination={onChangePagination}
          showConfirm={showConfirm}
        />
        <BillDetail
          form={dataDetail}
          managementData={managementData}
          onCancelModal={onCancelModal}
          dataBillDetail={dataBillDetail}
        />
      </Card>
    </Spin>
  );
}
