"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import { Button, Card, Collapse, Spin, TablePaginationConfig } from "antd";
import UserTable from "./components/user-table";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import UserServices from "./services/index.service";
import { useForm } from "antd/es/form/Form";
import { UserFilter } from "./components/user-filter";
import { ITUsersSearchForm } from "./common";

export default function UserPage() {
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
    if (loading) {
      fetchData();
    }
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
      <Card
        styles={{ body: { padding: 15 } }}
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">{tr("จัดการผู้ใช้งาน")}</div>
            <Button
              href="/page/users-management/users/create-user"
              type="primary"
            >{tr("เพิ่ม")}</Button>
          </div>
        }
      >
        <UserFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <UserTable
          dataSource={dataSource}
          pagination={pagination}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
