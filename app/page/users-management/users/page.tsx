"use client";
import React, { useEffect, useState } from "react";
import { Breadcrumb, Button, Card, Divider, Spin, TablePaginationConfig } from "antd";
import UserTable from "./components/user-table";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";

export default function Page() {
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  });
  async function fetchData() {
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
  }

  function onChangePagination(pagination: TablePaginationConfig): void {
    setPagination({ ...pagination });
    setLoading(true);
  }

  return (
    <Spin spinning={loading} size="large">
      <Breadcrumb className=" mt-2"
    items={[
      {
        href:'/page/',
        title: 'Home',
      },
      { 
        title:  'User Management',
      },
       
      {
        title: 'User',
      },
    ]}
  />
      <Divider orientation="left"  orientationMargin="0" ><div className=" font-bold text-2xl " >User</div></Divider>
      <Card styles={{ body: { padding: 15 } }}>
        <div className=" flex justify-end">
          <Link href={""} className=" mb-5">
            <Button type="primary">Add User</Button>
          </Link>
        </div>
        <UserTable
          dataSource={dataSource}
          pagination={pagination}
          onChangePagination={onChangePagination}
          onShowEditModal={function (id: number | undefined): void {
            throw new Error("Function not implemented.");
          }}
        />
      </Card>
    </Spin>
  );
}
