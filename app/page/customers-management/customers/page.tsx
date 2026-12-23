"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Collapse,
  Divider,
  Spin,
  TablePaginationConfig,
} from "antd";
import CustomerTable from "./components/customer-table";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import CustomerServices from "./services/index.service";
import { skip } from "node:test";
import { ITCustomer, ITCustomerSearchForm } from "./common";
import { CustomerFilter } from "./components/customer-filter";
import { useForm } from "antd/es/form/Form";
import { FilterValue, SorterResult } from "antd/es/table/interface";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();
  const customerServices = CustomerServices(useAxiosAuth);
  const [formFilter] = useForm();
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    total: 0,
    current: 1,
    pageSize: 10,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<ITCustomer[]>([]);
  const [search, setSearch] = useState<object>({});
  const [sorter, setSorter] = useState<{
    field: string;
    order: "asc" | "desc";
  }>({ field: "id", order: "asc" });
  useEffect(() => {
    if (loading === true) fetchData();
  }, [loading]);
  async function fetchData() {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const res = await customerServices.findCustomers(
      search,
      skip,
      take,
      sorter
    );
    console.log(res);

    setDataSource(res.data);
    setPagination({ ...pagination, total: res.total });
    setLoading(false);
  }

  function onChangePagination(
    pagination: TablePaginationConfig,
    filters: Record<string, FilterValue | null>,
    sorter: SorterResult<ITCustomer> | SorterResult<ITCustomer>[]
  ): void {
    const convertSort = sorter as SorterResult<ITCustomer>;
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
  }
  const onFilter = async (event: ITCustomerSearchForm) => {
    let search = {};
    if (event.name) {
      const fullname = event.name.trim();
      const [firstName, ...lastNameParts] = fullname.split(" ");
      const lastName = lastNameParts.join(" ");
      if (fullname.includes(" ")) {
        search = {
          ...search,
          AND: [
            {
              firstName: { contains: firstName, mode: "insensitive" },
            },
            {
              lastName: { contains: lastName, mode: "insensitive" },
            },
          ],
        };
      } else {
        search = {
          ...search,
          OR: [
            { firstName: { contains: event.name, mode: "insensitive" } },
            { lastName: { contains: event.name, mode: "insensitive" } },
          ],
        };
      }
    }
    if (event.storeName) {
      search = {
        ...search,
        storeName: { contains: event.storeName },
      };
    }
    if (event.cusIdMembersoft) {
      search = {
        ...search,
        cusIdMembersoft: { contains: event.cusIdMembersoft },
      };
    }
    if (event.cusTypeNo) {
      search = {
        ...search,
        cusTypeNo: { contains: event.cusTypeNo },
      };
    }
    if (event.cusPriceNo) {
      search = {
        ...search,
        cusPriceNo: { contains: event.cusPriceNo },
      };
    }
    if (event.email) {
      search = {
        ...search,
        email: { contains: event.email },
      };
    }
    if (event.address) {
      search = {
        ...search,
        address: { contains: event.address },
      };
    }
    console.log(search);
    setSearch({
      ...search,
    });
    setPagination({ ...pagination, current: 1 });
    setLoading(true);
  };
  return (
    <Spin spinning={loading} size="large">
      <Card
        styles={{ body: { padding: 15 } }}
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">{tr("รายการลูกค้า")}</div>
            <div>
              <Button
                href="/page/customers-management/customers/create-customer"
                type="primary"
              >{tr("เพิ่ม")}</Button>
            </div>
          </div>
        }
      >
        <CustomerFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>

      <Card styles={{ body: { padding: 5 } }}>
        <CustomerTable
          dataSource={dataSource}
          pagination={pagination}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
