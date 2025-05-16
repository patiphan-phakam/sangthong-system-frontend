"use client";
import {
  Breadcrumb,
  Button,
  Card,
  Collapse,
  Divider,
  message,
  Spin,
  TablePaginationConfig,
} from "antd";
import React, { useEffect, useState } from "react";
import {
  TDatasourceReport,
  TFilterReport,
  TmanagementDataReportBill,
} from "./common";
import { useForm } from "antd/es/form/Form";
import { ReportFilter } from "./components/filter";
import { ReportTable } from "./components/table";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ReportBillServices from "./services/report-pack.service";
import dayjs from "dayjs";
import { ReportDetail } from "./components/modal";

export default function ProductPage() {
  const useAxiosAuth = UseAxiosAuth();
  const reportBillServices = ReportBillServices(useAxiosAuth);
  const [formFilter] = useForm();
  const [formDetail] = useForm();
  const [managementData, setManagementData] =
    useState<TmanagementDataReportBill>({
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
      loading: true,
      dataReportBill: [],
      dataReportBillCount: 0,
    });
  const [modalDetailStatus, setModalDetailStatus] = useState<boolean>(false);
  const [modalApi, setModalApi] = useState<boolean>(false);

  useEffect(() => {
    formFilter.setFieldValue("date", [
      dayjs(new Date()).startOf("date"),
      dayjs(new Date()).endOf("date"),
    ]);
    formFilter.setFieldValue("rangeDate", "toDay");
  }, []);

  useEffect(() => {
    featchData();
  }, [managementData.loading]);

  const onClickDetail = async (record: TDatasourceReport | null) => {
    formDetail.setFieldsValue({});
    setModalDetailStatus(true);
    setManagementData({
      ...managementData,
    });
  };

  const onClickApi = () => {};

  const featchData = async () => {
    const current = Number(managementData.pagination.current) - 1;
    const pageSize = Number(managementData.pagination.pageSize);
    const skip = current * pageSize;
    const take = pageSize;
    const resBillAll = await reportBillServices.findReportBill(
      {
        ...managementData.params,
      },
      skip,
      take
    );
    setManagementData({
      ...managementData,
      loading: false,
      dataReportBill: resBillAll.data.map(
        (item: TDatasourceReport, index: number) => ({ ...item, no: index + 1 })
      ),
      dataReportBillCount: resBillAll.total,
    });
  };

  const onFilter = async (event: TFilterReport) => {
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
        styles={{ body: { padding: 5 } }}
        title={
          <div className=" flex justify-between pb-2">
            <div className=" font-bold text-2xl ">Report Bill</div>
          </div>
        }
      >
        <ReportFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <ReportTable
          managementData={managementData}
          onChangePagination={onChangePagination}
          onClickDetail={onClickDetail}
          onClickApi={onClickApi}
        />
      </Card>
      <ReportDetail
        formDetail={formDetail}
        setModalDetailStatus={setModalDetailStatus}
        modalDetailStatus={modalDetailStatus}
      />
    </Spin>
  );
}
