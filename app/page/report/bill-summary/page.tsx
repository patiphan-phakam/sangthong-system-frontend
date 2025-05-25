"use client";
import { Card, Spin, TablePaginationConfig } from "antd";
import React, { useEffect, useState } from "react";
import FiltersReportBillSummary from "./components/filters";
import { useForm } from "antd/es/form/Form";
import TableReportBillSummary from "./components/table";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import UserServices from "../../users-management/users/services/index.service";

const BillSummary: React.FC = (): React.ReactElement => {
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const [formFilter] = useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [dropdownUser, setDropdownUser] = useState<any[]>([]);
  const [dataSource, setDataSource] = useState<any[]>([]);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [params, setParams] = useState<any>({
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
    setDataSource([]);
    setLoading(false);
  };

  const onFilter = async (event: any) => {
    setParams(event);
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
      <Spin spinning={loading} size="large">
        <Card
          styles={{ body: { padding: 5 } }}
          title={
            <div className=" flex justify-between pb-2">
              <div className=" font-bold text-2xl ">Report Bill Summary</div>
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
