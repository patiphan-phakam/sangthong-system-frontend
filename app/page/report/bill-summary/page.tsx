"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Card, message, Spin, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import FiltersReportBillSummary from "./components/filters";
import { useForm } from "antd/es/form/Form";
import TableReportBillSummary from "./components/table";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import UserServices from "../../users-management/users/services/index.service";
import ReportBillSummaryServices from "./services/index.service";
import { ITypeBillSummary } from "./common";
import dayjs from "dayjs";
import { SorterResult } from "antd/es/table/interface";

const BillSummary: React.FC = (): React.ReactElement => {
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const reportbillsummaryservices = ReportBillSummaryServices(useAxiosAuth);
  const [formFilter] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [dropdownUser, setDropdownUser] = useState<any[]>([]);
  const [dataSource, setDataSource] = useState<{
    data: ITypeBillSummary[];
    total: number;
  }>({ data: [], total: 0 });
  const [sorter, setSorter] = useState<{
    field: string;
    order: "asc" | "desc";
  }>({ field: "id", order: "asc" });
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [params, setParams] = useState<{
    date: dayjs.Dayjs[] | string | undefined;
    userId: string | undefined;
  }>({
    date: undefined,
    userId: undefined,
  });

  const masterData = async () => {
    const user = await userServices.findAllUser();
    setDropdownUser(user);
  };

  useEffect(() => {
    masterData();
    if (loading) fecthData();
  }, [loading, params]);

  const fecthData = async () => {
    const current = Number(pagination.current) - 1;
    const pageSize = Number(pagination.pageSize);
    const skip = current * pageSize;
    const take = pageSize;
    const resBillAll = await reportbillsummaryservices.findReportBill(
      params,
      skip,
      take,
      sorter
    );
    setDataSource(resBillAll);
    setLoading(false);
  };

  const onFilter = async (event: {
    startDate: dayjs.Dayjs;
    endDate: dayjs.Dayjs;
    userId: string;
  }) => {
    if (event.startDate && event.endDate) {
      const start = event.startDate;
      const end = event.endDate;
      if (start > end) {
        return message.warning(tr("กรุณาเลือกวันที่เริ่ม น้อยกว่า วันที่สิ้นสุด"));
      }
    }
    const filter = {
      date: [
        dayjs(event.startDate).startOf("date"),
        dayjs(event.endDate).endOf("date"),
      ],
      userId: event.userId,
    };
    setParams(filter);
    setPagination({
      current: 1,
      pageSize: 10,
    });
    setLoading(true);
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
    setLoading(true);
  };

  return (
    <div>
      <Spin spinning={loading} size="large">
        <Card
          styles={{ body: { padding: 5 } }}
          title={
            <div className=" flex justify-between pb-2">
              <div className=" font-bold text-2xl ">{tr("สรุปบิล")}</div>
            </div>
          }
        >
          <FiltersReportBillSummary
            formFilter={formFilter}
            dropdownUser={dropdownUser}
            onFilter={onFilter}
          />
        </Card>
        <Card styles={{ body: { padding: 5 } }}>
          <TableReportBillSummary
            onChangePagination={onChangePagination}
            dataSource={dataSource}
            pagination={pagination}
          />
        </Card>
      </Spin>
    </div>
  );
};

export default BillSummary;
