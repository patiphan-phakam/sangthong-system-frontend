"use client";
import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Divider,
  message,
  Spin,
  Tabs,
  TablePaginationConfig,
  Modal,
  UploadFile,
} from "antd";

export default function OrderDetailPage() {
  const fetchData = async () => {};

  return (
    <Spin spinning={false} size="large">
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Order Detail</div>
      </Divider>

      <Card styles={{ body: { padding: 15 } }}></Card>
    </Spin>
  );
}
