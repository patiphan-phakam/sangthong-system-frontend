"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  Collapse,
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
import { useForm } from "antd/es/form/Form";
import { UserFilter } from "./components/user-filter";
import { ITUsersSearchForm } from "./common";
import { useSession } from "next-auth/react";

export default function UserPage() {
  // const { data: sesson } = useSession();
  const useAxiosAuth = UseAxiosAuth();
  const userServices = UserServices(useAxiosAuth);
  const [formFilter] = useForm();
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [search, setSearch] = useState<object>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<any[]>([]);
  useEffect(() => {
    if (loading === true) fetchData();
  }, [loading]);
  async function fetchData() {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const res = await userServices.findUsers(search, skip, take);
    if (res.data) {
      const datatable = await Promise.all(
        res.data.map(async (data) => ({
          ...data,
          profileImage: await getImageFile(data.userId),
        }))
      );
      setDataSource(datatable);
    }

    setPagination({ ...pagination, total: res.total });
    setLoading(false);
  }

  function onChangePagination(pagination: TablePaginationConfig): void {
    setPagination({ ...pagination });
    setLoading(true);
  }
  const onFilter = async (event: ITUsersSearchForm) => {
    let search = {};
    if (event.name) {
      search = {
        ...search,
        OR: [
          { firstName: { contains: event.name } },
          { lastName: { contains: event.name } },
        ],
      };
    }
    if (event.idCardCode) {
      search = { ...search, idCardCode: { contains: event.idCardCode } };
    }
    setSearch({
      ...search,
    });
    setPagination({ ...pagination, current: 1 });
    setLoading(true);
  };
  async function getImageFile(userId: string) {
    const image = await userServices.getUserImageByUserId(userId);
    return image;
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
            title: "Users",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">User</div>
      </Divider>
      <Card styles={{ body: { padding: 5 } }}>
        {" "}
        <div className=" flex justify-end mb-5">
          {/* <Link href={"/page/user/create-user"} className=" mb-5"> */}
          <Button
            href="/page/users-management/users/create-user"
            type="primary"
          >
            Add User
          </Button>
          {/* </Link> */}
        </div>
        <Collapse
          className=" mb-5"
          items={[
            {
              key: "1",
              label: "Filter",
              children: (
                <UserFilter formFilter={formFilter} onFilter={onFilter} />
              ),
            },
          ]}
          defaultActiveKey={["1"]}
          ghost
        />
        <UserTable
          dataSource={dataSource}
          pagination={pagination}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
