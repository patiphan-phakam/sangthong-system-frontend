"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import OrderTable from "./components/order-list-table";
import { TmanagementOrder, TOrderFormSearch } from "./common";
import { Button, Card, Collapse, Spin, TablePaginationConfig } from "antd";
import OrderServices from "./services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { OrderFilter } from "./components/order-filter";
import { useForm } from "antd/es/form/Form";
import dayjs from "dayjs";

export default function Page() {
  const [formFilter] = useForm();
  const useAxiosAuth = UseAxiosAuth();
  const orderServices = OrderServices(useAxiosAuth);
  const [managementData, setManagementData] = useState<TmanagementOrder>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: false,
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
    if (event.startDate && event.endDate) {
      params = {
        ...params,
        createdAt: {
          gte: dayjs(event.startDate).toISOString(),
          lte: dayjs(event.endDate).toISOString(),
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
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">{tr("รายการออเดอร์")}</div>
            <div></div>
          </div>
        }
        styles={{ body: { padding: 15 } }}
      >
        <OrderFilter formFilter={formFilter} onFilter={onFilter} />
      </Card>

      <Card styles={{ body: { padding: 5 } }}>
        <OrderTable
          // dataSource={managementData.orders}
          managementData={managementData}
          onChangePagination={onChangePagination}
        />
      </Card>
    </Spin>
  );
}
