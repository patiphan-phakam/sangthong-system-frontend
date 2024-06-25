'use client'
import React, { useEffect, useState } from "react";
import { Button, Card, Divider, Spin, TablePaginationConfig } from "antd";
import UserTable from "./components/user-table";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";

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
    // setLoading(false);
  }

  function onChangePagination(pagination: TablePaginationConfig): void {
    setPagination({ ...pagination });
    setLoading(true);
  }

  return (
    <Spin spinning={loading} size="large"  >
      <Card>
        <div className=" font-bold text-2xl mb-5">User</div>
        <div className=" flex justify-end">
          <Link href={""}>
            <Button type="primary">Add User</Button>
          </Link>
        </div>
        <UserTable
          dataSource={dataSource}
          pagination={pagination}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
