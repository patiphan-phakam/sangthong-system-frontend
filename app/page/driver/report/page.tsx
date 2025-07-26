"use client";
import { Card, message, Spin, TablePaginationConfig } from "antd";
import React, { useState } from "react";
import { ComponentFilter } from "./components/filter";
import { useForm } from "antd/es/form/Form";
import { TFilter, TmanagementData } from "./common";
import dayjs from "dayjs";
import { ComponentTable } from "./components/table";
import { SorterResult } from "antd/es/table/interface";
import router from "next/router";

export default function DriverReportPage() {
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
    loading: false,
    dataReportBill: [],
    dataReportBillCount: 0,
  });
  const [sorter, setSorter] = useState<{
    field: string;
    order: "asc" | "desc";
  }>({ field: "id", order: "asc" });

  const onFilter = async (event: TFilter) => {
    if (event.startDate && event.endDate) {
      const start = event.startDate;
      const end = event.endDate;
      if (start > end) {
        return message.warning("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด");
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

  const onClickDetail = (id:number) => {
    router.push(`driver/report/${id}`)
  };

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card
        styles={{ body: { padding: 5 } }}
        title={
          <div className=" flex justify-between pb-2">
            <div className=" font-bold text-2xl ">Report</div>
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
