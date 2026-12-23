"use client";
import { tr } from "@/app/lib/pif/i18n";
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
  TbillPackImage,
  TDatasourceReport,
  TFilterReport,
  TmanagementDataReportBill,
  TReportBillApiDetail,
  TReportBillDetail,
} from "./common";
import { useForm } from "antd/es/form/Form";
import { ReportFilter } from "./components/filter";
import { ReportTable } from "./components/table";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ReportBillServices from "./services/report-pack.service";
import dayjs from "dayjs";
import { ReportDetail } from "./components/modal";
import { ReportBillApiDetail } from "./components/modal-api";
import UserServices from "../../users-management/users/services/index.service";
import { SorterResult } from "antd/es/table/interface";

export default function ProductPage() {
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const reportBillServices = ReportBillServices(useAxiosAuth);
  const [dropdownUser, setDropdownUser] = useState<any[]>([]);
  const [formFilter] = useForm();
  const [sorter, setSorter] = useState<{
    field: string;
    order: "asc" | "desc";
  }>({ field: "id", order: "asc" });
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
      loading: false,
      dataReportBill: [],
      dataReportBillCount: 0,
    });
  const [dataReportDetail, setDataReportDetail] = useState<TReportBillDetail[]>(
    []
  );
  const [dataReportApi, setDataReportApi] = useState<TReportBillApiDetail[]>(
    []
  );
  const [dataReportDetailImagesPack, setDataReportDetailImagesPack] = useState<
    TbillPackImage[]
  >([]);
  const [dataReportDetailImagesCheck, setDataReportDetailImagesCheck] =
    useState<TbillPackImage[]>([]);
  const [modalDetailStatus, setModalDetailStatus] = useState<boolean>(false);
  const [modalApiStatus, setModalApiStatus] = useState<boolean>(false);

  useEffect(() => {
    masterData();
    if (managementData.loading) {
      featchData();
    }
  }, [managementData.loading]);

  const onClickDetail = async (billId: string) => {
    const billReportDetail =
      await reportBillServices.findReportBillDetailByBillId(billId);
    const billReportDetailImage =
      await reportBillServices.findImageReportBillDetailByBillId(billId);
    setDataReportDetailImagesPack(billReportDetailImage.billPackImages);
    setDataReportDetailImagesCheck(billReportDetailImage.billCheckImages);
    setDataReportDetail(billReportDetail);
    setModalDetailStatus(true);
  };

  const onClickApi = async (billId: string) => {
    const billReportDetailApi =
      await reportBillServices.findReportBillDetailApiByBillId(billId);
    setDataReportApi(billReportDetailApi);
    setModalApiStatus(true);
  };

  const masterData = async () => {
    const user = await userServices.findAllUser();
    setDropdownUser(user);
  };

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
      take,
      sorter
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
    if (event.startDate && event.endDate) {
      const start = event.startDate;
      const end = event.endDate;
      if (start > end) {
        return message.warning(tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด"));
      }
    }
    setManagementData({
      ...managementData,
      params: {
        ...event,
        date: [
          dayjs(event.startDate).startOf("date"),
          dayjs(event.endDate).endOf("date"),
        ],
      },
      loading: true,
      pagination: { ...managementData.pagination, current: 1 },
    });
  };

  const onChangePagination = (
    pagination: TablePaginationConfig,
    filters: Record<string, any | null>,
    sorter: SorterResult<any> | SorterResult<any>[]
  ) => {
    const convertSort = sorter as SorterResult<any>;
    if (convertSort?.field && convertSort.order) {
      const sortKey = convertSort.field as string;
      const sort: {
        field: string;
        order: "asc" | "desc";
      } = {
        field: sortKey,
        order: convertSort.order === "ascend" ? "asc" : "desc",
      };
      setSorter(sort);
    } else {
      setSorter({ field: "id", order: "asc" });
    }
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
            <div className=" font-bold text-2xl ">{tr("รายละเอียดบิล")}</div>
          </div>
        }
      >
        <ReportFilter
          formFilter={formFilter}
          onFilter={onFilter}
          dropdownUser={dropdownUser}
        />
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
        dataReportDetail={dataReportDetail}
        setModalDetailStatus={setModalDetailStatus}
        modalDetailStatus={modalDetailStatus}
        dataReportDetailImagesPack={dataReportDetailImagesPack}
        dataReportDetailImagesCheck={dataReportDetailImagesCheck}
      />
      <ReportBillApiDetail
        dataReportApi={dataReportApi}
        setModalApiStatus={setModalApiStatus}
        modalApiStatus={modalApiStatus}
      />
    </Spin>
  );
}
