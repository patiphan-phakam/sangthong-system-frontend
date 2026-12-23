"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Card, Form, message, TablePaginationConfig, UploadFile } from "antd";
import React, { useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import FrameServices from "../services/index.service";
import { TransportationRouteListCheck } from "../common";
import TableReadCheck from "./components/table";
import { FiltersReadCheck } from "./components/filters";
import dayjs, { Dayjs } from "dayjs";

const ReadCheckPage: React.FC = (): React.ReactElement => {
  const [formDetail] = Form.useForm();
  const useAxiosAuth = UseAxiosAuth();
  const frameservices = FrameServices(useAxiosAuth);
  const [loading, setLoading] = useState<boolean>(false);
  const [onFilters, setOnFilters] = useState<{
    tptlName: { contains: string };
    createdAt: {
      gte: string | Date | undefined;
      lte: string | Date | undefined;
    };
  }>({
    tptlName: { contains: "" },
    createdAt: {
      gte: new Date(dayjs().startOf("date").toString()),
      lte: new Date(dayjs().endOf("date").toString()),
    },
  });
  const [frameData, setFrameData] = useState<{
    data: any[];
    total: number;
  }>({ data: [], total: 0 });
  const [optionsTrasportion, setOptionsTrasportion] = useState<
    { value: string; label: string; createAt: string }[]
  >([]);
  const [messageApi, contextHolder] = message.useMessage();
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });

  useEffect(() => {
    if (loading) fecthData();
  }, [loading, onFilters]);
  useEffect(() => {
    formDetail.setFieldValue("createdAt", [
      dayjs().startOf("day"),
      dayjs().endOf("day"),
    ]);
    fecthMasterData();
  }, []);

  const fecthData = async () => {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const findAll = await frameservices.transportationRouteListCheck(
      take,
      skip,
      onFilters
    );
    const mapData = findAll.data.map((event: any, index: number) => {
      return { ...event, id: index };
    });
    setFrameData({ data: mapData, total: findAll.total });
    setLoading(false);
  };

  const fecthMasterData = async () => {
    const transportations = await frameservices.transportationRouteOptions();
    const transportationsOptions = transportations.map(
      (e: TransportationRouteListCheck) => {
        return { value: e.trid, label: e.detailnames, createAt: e.createAt };
      }
    );
    setOptionsTrasportion(transportationsOptions);
  };

  const onFilter = (event: {
    tptlName: string;
    startDate: Dayjs;
    endDate: Dayjs;
  }) => {
    const { tptlName, startDate, endDate } = event;
    let params: any = {};
    if (tptlName) {
      params = { ...params, tptlName: { contains: event.tptlName } };
    }
    if (startDate && endDate) {
      if (event.startDate && event.endDate) {
        const start = event.startDate;
        const end = event.endDate;
        if (start > end) {
          return message.warning(
            tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด")
          );
        }
      }
      params = {
        ...params,
        createdAt: {
          gte: dayjs(startDate).startOf("day").toISOString(),
          lte: dayjs(endDate).endOf("day").toISOString(),
        },
      };
    }
    setOnFilters(params);
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setPagination({ ...pagination });
    setLoading(true);
  };

  return (
    <div>
      {contextHolder}
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">{tr("รายละเอียดอ่านโครง")}</div>
          </div>
        }
        styles={{ body: { padding: 15 } }}
      >
        <FiltersReadCheck
          onFilter={onFilter}
          formDetail={formDetail}
          optionsTrasportion={optionsTrasportion}
        />
        <TableReadCheck
          frameData={frameData}
          pagination={pagination}
          onChangePagination={onChangePagination}
        />
      </Card>
    </div>
  );
};

export default ReadCheckPage;
