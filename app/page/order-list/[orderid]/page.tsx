"use client";
import { tr } from "@/app/lib/pif/i18n";
import React, { useEffect, useState } from "react";
import OrderListTable from "./components/order-detail-table";
import {
  TmanagementOrderDetail,
  TOrderDetailFormSearch,
  TOrderFormSearch,
} from "../common";
import { Button, Card, Collapse, Spin, TablePaginationConfig } from "antd";
import OrderServices from "../services/index.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { OrderDetailFilter } from "./components/order-detail-filter";
import { useForm } from "antd/es/form/Form";
import dayjs from "dayjs";
import { useParams } from "next/navigation";
import { OrderDescription } from "./components/order-description";

export default function OrderDetailPage() {
  const { orderid } = useParams();
  const [formFilter] = useForm();
  const useAxiosAuth = UseAxiosAuth();
  const orderServices = OrderServices(useAxiosAuth);
  const [managementData, setManagementData] = useState<TmanagementOrderDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 10,
    },
    params: {},
    titleModal: "",
    loading: true,
    statusModal: false,
    order: undefined,
    orderDetails: [],
    orderDetailCount: 0,
  });
  useEffect(() => {
    if (managementData.loading) featchData(orderid);
  }, [managementData.loading]);
  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };
  const featchData = async (orderid: string | string[]) => {
    if (orderid && typeof orderid === "string") {
      const skip =
        (Number(managementData.pagination.current) - 1) *
        Number(managementData.pagination.pageSize);
      const take = Number(managementData.pagination.pageSize);
      const ordersDetailAll = await orderServices.findOrdersDetailsByOrderId(
        { ...managementData.params, orderId: orderid },
        skip,
        take
      );
      const order = await orderServices.findOrderByOrderId(orderid);
      setManagementData({
        ...managementData,
        loading: false,
        orderDetails: ordersDetailAll.data,
        orderDetailCount: ordersDetailAll.total,
        order: order,
      });
    }
  };
  const onFilter = async (event: TOrderDetailFormSearch) => {
    let params = {};
    if (event.proNo) {
      params = { ...params, proNo: { contains: event.proNo } };
    }
    if (event.proName) {
      params = { ...params, proName: { contains: event.proName } };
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
          <div className=" font-bold text-2xl ">{tr("รายละเอียดการสั่งซื้อ")}</div>
          {/* <Button type="primary">เพิ่ม</Button> */}
        </div>
      </Card>
      <Card>
        <OrderDescription order={managementData.order} />
      </Card>
      <Card styles={{ body: { padding: 5 } }}>
        <Card styles={{ body: { padding: 5 } }}>
          <Collapse
            className="mb-5"
            items={[
              {
                key: "1",
                label: tr("ตัวกรอง"),
                children: (
                  <OrderDetailFilter
                    formFilter={formFilter}
                    onFilter={onFilter}
                  />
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
