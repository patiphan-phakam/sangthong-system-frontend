"use client";
import React from "react";
import OrderListTable from "./components/orderListTable";
import { Breadcrumb, Divider } from "antd";

export default function Page() {
  return (
    <div>
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },
          {
            title: "Order",
          },

          {
            title: "Order List",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Customer</div>
      </Divider>
      <OrderListTable
        dataSource={[]}
        pagination={{ total: 10 }}
        onChangePagination={() => {}}
      />
    </div>
  );
}
