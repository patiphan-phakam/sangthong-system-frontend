"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Button, Modal, TablePaginationConfig, message } from "antd";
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
import { ExclamationCircleFilled, PlusOutlined } from "@ant-design/icons";
import { PageCard } from "@/app/lib/pif/page-card";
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
    pageSize: 10,
  });
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {
      date: [dayjs(new Date()).startOf("date"), dayjs(new Date()).endOf("date")],
      rangeDate: "toDay",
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
      formFilter.setFieldValue("startDate", dayjs(new Date()).startOf("date"));

      formFilter.setFieldValue("endDate", dayjs(new Date()).endOf("date"));
      formFilter.setFieldValue("rangeDate", "toDay");
      setManagementData({
        ...managementData,
        pagination: { current: 1, pageSize: 10 },
        loading: true,
      });
    } else {
      const searchJson = JSON.parse(saved);
      if (searchJson.billStatus === "COMPLATE") searchJson.billStatus = "COMPLETE"; // ค่าที่สะกดผิดซึ่งเคยบันทึกไว้ในเครื่อง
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
        pagination: { current: 1, pageSize: 10 },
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
    try {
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
    } catch (e: any) {
      // เดิมไม่ดัก error → ตัวโหลดหมุนค้างทั้งหน้า
      message.error(e?.response?.data?.message || tr("โหลดรายการบิลไม่สำเร็จ — กดค้นหาอีกครั้ง"));
      setManagementData({ ...managementData, loading: false, dataBill: [], dataBillCount: 0 });
    }
  };

  const onFilter = async (event: TbillFilter) => {
    dayjs(new Date()).startOf("date"), dayjs(new Date()).endOf("date");
    setManagementData({
      ...managementData,
      pagination: { current: 1, pageSize: 10 },
      params: {
        ...event,
        startDate: dayjs(event.startDate).startOf("date"),
        endDate: dayjs(event.endDate).endOf("date"),
      },
      loading: true,
    });
    localStorage.setItem("search-form", JSON.stringify(event));
  };

  const showConfirm = async (billId: string) => {
    Modal.confirm({
      title: tr("จบบิล {0}?", billId),
      icon: <ExclamationCircleFilled />,
      content: tr("สถานะบิลจะเปลี่ยนเป็น เสร็จ"),
      okText: tr("จบบิล"),
      cancelText: tr("ยกเลิก"),
      async onOk() {
        try {
          const res = await billServices.CompleteBill(billId as any);
          if (res) {
            message.success(tr("จบบิล {0} แล้ว", billId));
            setManagementData({
              ...managementData,
              loading: true,
            });
          }
        } catch (e: any) {
          message.error(e?.response?.data?.message || tr("จบบิลไม่สำเร็จ — ลองใหม่อีกครั้ง"));
        }
      },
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
    setPaginationDetail({ ...paginationDetail, current: 1, pageSize: 10 });
  };

  return (
    <div>
      <PageCard
        title={tr("บิล — เบิก / เช็ค / แพ็ก")}
        extra={
          <Link href={"/page/bill/create-bill"}>
            <Button type="primary" icon={<PlusOutlined />}>{tr("สร้างบิล")}</Button>
          </Link>
        }
      >
        <BillFilter formFilter={formFilter} onFilter={onFilter} />
      </PageCard>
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
    </div>
  );
}
