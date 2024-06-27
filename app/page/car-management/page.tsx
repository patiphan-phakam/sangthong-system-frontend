"use client";
import React, { useEffect, useState } from "react";
import { Breadcrumb, Card, Divider, Spin, TablePaginationConfig } from "antd";
import useAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CarManagementService from "./services";
import { CarManagementCreate } from "./components/car-management-create";
import { CarManagementTable } from "./components/car-management-table";
import { ITypeCar } from "./common";

export default function Page() {
  const useAuth = useAxiosAuth();
  const carmanagementservice = CarManagementService(useAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<ITypeCar[]>([]);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 0,
    pageSize: 10,
  });

  useEffect(() => {
    if (loading) fecthData();
  }, [loading]);

  const fecthData = async () => {
    const result = await carmanagementservice.findAll(pagination);
    setDataSource(result.data);
    setPagination({ total: result.count });
    setLoading(false);
  };
  const onSubmitSave = () => {};
  const onSubmitEdit = () => {};

  function onChangePagination(pagination: TablePaginationConfig): void {
    console.log(pagination);
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = pagination.pageSize;
    setPagination({ ...pagination, pageSize: take, current: skip });
    setLoading(true);
  }

  return (
    <div>
      <Spin spinning={loading} size="large">
        <Breadcrumb
          className=" mt-2"
          items={[
            {
              href: "/page/",
              title: "Home",
            },
            {
              title: "Car Management",
            },
          ]}
        />
        <Divider orientation="left" orientationMargin="0">
          <div className=" font-bold text-2xl ">{`Car Management`}</div>
        </Divider>
        <Card styles={{ body: { padding: 15 } }}>
          <div>
            <CarManagementCreate />
          </div>
          <div>
            <CarManagementTable
              dataSource={dataSource}
              pagination={pagination}
              onChangePagination={onChangePagination}
              onShowEditModal={function (id: number | undefined): void {
                throw new Error("Function not implemented.");
              }}
            />
          </div>
        </Card>
      </Spin>
    </div>
  );
}
