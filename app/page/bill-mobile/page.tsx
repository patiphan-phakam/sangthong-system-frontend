"use client";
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
import { getRangeDate } from "@/utils";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const [form] = useForm();
  const [formFilter] = useForm();
  const [paginationDetail, setPaginationDetail] = useState<any>({
    total: 0,
    current: 1,
    pageSize: 100,
  });
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 100,
    },
    params: {
      date: [
        dayjs(new Date()).startOf("date").subtract(3, "day"),
        dayjs(new Date()).endOf("date").add(3, "day"),
      ],
      rangeDate: "threedays",
    },
    titleModal: "",
    loading: false,
    statusModal: false,
    dataBill: [],
    dataBillCount: 0,
  });
  const [dataDetail, setDataDetail] = useState<any>();
  const [dataBillDetail, setDataBillDetail] = useState<any>();

  useEffect(() => {
    const saved = localStorage.getItem("search-form");
    if (!saved) {
      // formFilter.setFieldValue("date", [
      //   dayjs(new Date()).startOf("date").subtract(3, "day"),
      //   dayjs(new Date()).endOf("date").add(3, "day"),
      // ]);
      formFilter.setFieldValue(
        "startDate",
        dayjs(new Date()).startOf("date").subtract(3, "day")
      );

      formFilter.setFieldValue(
        "endDate",
        dayjs(new Date()).endOf("date").add(3, "day")
      );
      formFilter.setFieldValue("rangeDate", "threedays");
      setManagementData({
        ...managementData,
        pagination: { current: 1, pageSize: 100 },
        loading: true,
      });
    } else {
      const searchJson = JSON.parse(saved);
      if (searchJson.rangeDate) {
        const newDate = getRangeDate(searchJson.rangeDate);
        if (newDate) {
          searchJson["startDate"] = newDate[0];
          searchJson["endDate"] = newDate[1];
        }
      }
      formFilter.setFieldsValue(searchJson);
      setManagementData({
        ...managementData,
        pagination: { current: 1, pageSize: 100 },
        params: searchJson,
        loading: true,
      });
    }
  }, []);

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  // useEffect(() => {
  //   const saved = localStorage.getItem("search-form");
  //   if (saved) {
  //     const parsed = JSON.parse(saved);
  //     if (parsed.date) {
  //       parsed.date = [dayjs(parsed.date[0]), dayjs(parsed.date[1])];
  //     }
  //     formFilter.setFieldsValue(parsed);
  //   }
  // }, [formFilter]);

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
    dayjs(new Date()).startOf("date"), dayjs(new Date()).endOf("date");
    setManagementData({
      ...managementData,
      pagination: { current: 1, pageSize: 100 },
      params: {
        ...event,
        startDate: dayjs(event.startDate).startOf("date"),
        endDate: dayjs(event.endDate).endOf("date"),
      },
      loading: true,
    });
    localStorage.setItem("search-form", JSON.stringify(event));
  };

  const showConfirm = async (id: number) => {
    Modal.confirm({
      title: "แน่ใจแล้วใช่ไหม ?",
      icon: <ExclamationCircleFilled />,
      content: "ยืนยันการจบบิน",
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      async onOk() {
        const resDel = await billServices.CompleteBill(id);
        if (resDel) {
          message.success("Bill Status Success");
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
    setPaginationDetail({ ...paginationDetail, current: 1, pageSize: 100 });
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className="font-bold text-2xl">{`Bill`}</div>
            <Link href={"/page/bill/create-bill"}>
              <Button type="primary">เพิ่ม</Button>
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
          setPaginationDetail={setPaginationDetail}
          paginationDetail={paginationDetail}
        />
      </Card>
    </Spin>
  );
}
