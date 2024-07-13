"use client";
import React, { useEffect, useState } from "react";
import OrderListTable from "./components/order-list-table";
import { TmanagementData, TOrderFormSearch } from "./common";
import { Button, Card, Collapse, Spin, TablePaginationConfig } from "antd";
import OrderServices from "./services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { ModuleFilter } from "./components/order-filter";
import { useForm } from "antd/es/form/Form";
import dayjs from "dayjs";

export default function Page() {
  const [formFilter] = useForm();
  const useAxiosAuth = UseAxiosAuth();
  const orderServices = OrderServices(useAxiosAuth);
  const [managementData, setManagementData] = useState<TmanagementData>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    orders: [],
    orderCount: 0,
  });
  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);
  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };
  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const ordersAll = await orderServices.findOrders(
      managementData.params,
      skip,
      take
    );

    setManagementData({
      ...managementData,
      loading: false,
      orders: ordersAll.data,
      orderCount: ordersAll.total,
    });
  };
  const onFilter = async (event: TOrderFormSearch) => {
    let params = {};
    if (event.orderId) {
      params = { ...params, orderId: { contains: event.orderId } };
    }
    if (event.cusNo) {
      params = { ...params, cusNo: { contains: event.cusNo } };
    }
    if (event.storeName) {
      params = { ...params, storeName: { contains: event.storeName } };
    }
    if (event.createdAt && event.createdAt[0] && event.createdAt[1]) {
      params = {
        ...params,
        createdAt: {
          gte: dayjs(event.createdAt[0]).toISOString(),
          lte: dayjs(event.createdAt[1]).toISOString(),
        },
      };
    }
    setManagementData({
      ...managementData,
      params: params,
      loading: true,
    });
  };
  return (
    <Spin spinning={managementData.loading} size="large">
      <Card styles={{ body: { padding: 5 } }}>
        <div className=" flex justify-between pb-2">
          <div className=" font-bold text-2xl ">Orders List</div>
          {/* <Button type="primary">Add</Button> */}
        </div>
      </Card>

      <Card styles={{ body: { padding: 5 } }}>
        <Card styles={{ body: { padding: 5 } }}>
          <Collapse
            className="mb-5"
            items={[
              {
                key: "1",
                label: "Filter",
                children: (
                  <ModuleFilter formFilter={formFilter} onFilter={onFilter} />
                ),
              },
            ]}
            defaultActiveKey={["1"]}
            ghost
          />
        </Card>
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <OrderListTable
          // dataSource={managementData.orders}
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
