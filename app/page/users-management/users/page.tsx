"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  Divider,
  Spin,
  TablePaginationConfig,
} from "antd";
import UserTable from "./components/user-table";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import UserServices from "./services/index.service";
import { skip } from "node:test";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<any[]>([]);

  useEffect(() => {
    if (loading === true) fetchData();
  }, [loading]);
  async function fetchData() {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const res = await userServices.findUsers({}, skip, take);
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
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },
          {
            title: "User Management",
          },

          {
            title: "User",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">User</div>
      </Divider>
      <Card styles={{ body: { padding: 15 } }}>
        <div className=" flex justify-end">
          {/* <Link href={"/page/user/create-user"} className=" mb-5"> */}
          <Button
            href="/page/users-management/users/create-user"
            type="primary"
          >
            Add User
          </Button>
          {/* </Link> */}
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
