"use client";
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
  useEffect(() => {
    if (loading === true) fetchData();
  }, [loading]);
  async function fetchData() {
    const skip = (Number(pagination.current) - 1) * Number(pagination.pageSize);
    const take = Number(pagination.pageSize);
    const res = await customerServices.findCustomers({}, skip, take);
    setDataSource(res.data);
    setPagination({ ...pagination, total: res.total });
    setLoading(false);
  }

  function onChangePagination(pagination: TablePaginationConfig): void {
    setPagination({ ...pagination });
    setLoading(true);
  }
  const onFilter = async (event: ITCustomerSearchForm) => {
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

    setSearch({
      ...search,
    });
    setPagination({ ...pagination, current: 1 });
    setLoading(true);
  };
  return (
    // <Spin spinning={loading} size="large">
    //   <Divider orientation="left" orientationMargin="0">
    //     <div className=" font-bold text-2xl ">Customer</div>
    //   </Divider>
    //   <Card styles={{ body: { padding: 5 } }}>
    //     <div className=" flex justify-end mb-5">
    //       {/* <Link href={"/page/customer/create-customer"} className=" mb-5"> */}
    //       <Button
    //         href="/page/customers-management/customers/create-customer"
    //         type="primary"
    //       >
    //         Add Customer
    //       </Button>
    //       {/* </Link> */}
    //     </div>
    //     <Collapse
    //       className="mb-5"
    //       items={[
    //         {
    //           key: "1",
    //           label: "Filter",
    //           children: (
    //             <CustomerFilter formFilter={formFilter} onFilter={onFilter} />
    //           ),
    //         },
    //       ]}
    //       defaultActiveKey={["1"]}
    //       ghost
    //     />
    //     <CustomerTable
    //       dataSource={dataSource}
    //       pagination={pagination}
    //       onChangePagination={onChangePagination}
    //     />
    //   </Card>
    // </Spin>
    <Spin spinning={loading} size="large">
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" ont-bold text-2xl">รายการลูกค้า</div>
            <div>
              <Button
                href="/page/customers-management/customers/create-customer"
                type="primary"
              >
                Add Customer
              </Button>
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
