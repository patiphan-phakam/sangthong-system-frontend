"use client";
import React, { useEffect, useState } from "react";
import { Breadcrumb, Card, Divider, Spin, TablePaginationConfig } from "antd";
import { CarManagementCreate } from "./components/car-management-create";
import { CarManagementTable } from "./components/car-management-table";

export default function Page() {
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<any[]>([]);

  useEffect(() => {
    if (loading) fecthData();
  }, [loading]);

  const fecthData = () => {
    const res = {
      data: [
        {
          key: "1",
          name: "Mike",
          age: 32,
          address: "10 Downing Street",
        },
        {
          key: "2",
          name: "John",
          age: 42,
          address: "10 Downing Street",
        },
      ],
      total: 2,
    };
    setDataSource(res.data);
    setPagination({ ...pagination, total: res.total });
    setLoading(false);
  };
  const onSubmitSave = () => {};
  const onSubmitEdit = () => {};

  function onChangePagination(pagination: TablePaginationConfig): void {
    setPagination({ ...pagination });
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
