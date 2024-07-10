"use client";
import React from "react";
import OrderListTable from "./components/orderListTable";

export default function Page() {
  return (
    <div>
      <OrderListTable
        dataSource={[]}
        pagination={{ total: 10 }}
        onChangePagination={() => {}}
      />
    </div>
  );
}
