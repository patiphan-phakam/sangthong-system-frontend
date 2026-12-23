"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Card, Form, message, Spin, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import { ComponentFilter } from "./components/filter";
import { TFilter, TmanagementData } from "./common";
import dayjs from "dayjs";
import { ComponentTable } from "./components/table";
import { SorterResult } from "antd/es/table/interface";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import ReportDriverServices from "./services/index.service";
import { useRouter } from "next/navigation";

export default function DriverReportPage() {
  const useAxiosAuth = UseAxiosAuth();
  const reportServiceApi = ReportDriverServices(useAxiosAuth);
  const router = useRouter();
  const [formFilter] = Form.useForm();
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
    loading: false,
    dataSource: [],
    dataSourceTotal: 0,
  });
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [search, setSearch] = useState<any>({});
  const [sorter, setSorter] = useState<{
    field: string;
    order: "asc" | "desc";
  }>({ field: "id", order: "asc" });

  useEffect(() => {
    if (managementData.loading) {
      featchData();
    }
  }, [managementData.loading]);

  const featchData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const res = await reportServiceApi.findAll(
      take,
      skip,
      managementData.params
    );
    setManagementData({
      ...managementData,
      dataSource: res.data,
      dataSourceTotal: res.total,
      loading: false,
    });
  };

  const onFilter = async (event: TFilter) => {
    if (event.startDate && event.endDate) {
      const start = event.startDate;
      const end = event.endDate;
      if (start > end) {
        return message.warning(tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด"));
      }
    }
    let searchName;
    if (event.name) {
      searchName = event.name;
      setSearch({ name: event.name });
    }
    setManagementData({
      ...managementData,
      params: {
        startDate: {
          gte: dayjs(event.startDate).startOf("date").toISOString(),
          lte: dayjs(event.endDate).endOf("date").toISOString(),
        },
        name: { contains: searchName },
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
    setPagination({ ...pagination });
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  const onClickDetail = (driverId: string) => {
    router.push(`transports-detail/${driverId}`);
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        styles={{ body: { padding: 5 } }}
        title={
          <div className=" flex justify-between pb-2">
            <div className=" font-bold text-2xl ">{tr("รายละเอียดการขนส่ง")}</div>
          </div>
        }
      >
        <ComponentFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <ComponentTable
          managementData={managementData}
          onChangePagination={onChangePagination}
          onClickDetail={onClickDetail}
        />
      </Card>
    </Spin>
  );
}
