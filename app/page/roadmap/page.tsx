"use client";
import React, { useEffect, useState } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  Divider,
  Spin,
  TablePaginationConfig,
} from "antd";
import RoadmapTable from "./components/roadmap-table";
import Link from "next/link";
import { PaginationConfig } from "antd/es/config-provider/context";
import { EuroOutlined } from "@ant-design/icons";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { skip } from "node:test";

export default function Page() {
  const useAxiosAuth = UseAxiosAuth();

  const [loading, setLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<any[]>([]);

  useEffect(() => {
    if (loading === true) fetchData();
  }, [loading]);
  async function fetchData() {
    setLoading(false);
  }

  return (
    <Spin spinning={loading} size="large">
      <Breadcrumb
        className=" mt-2"
        items={[
          {
            href: "/page/",
            title: "Home",
          },

          {
            title: "UseRoadmaprs",
          },
        ]}
      />
      <Divider orientation="left" orientationMargin="0">
        <div className=" font-bold text-2xl ">Roadmap</div>
      </Divider>
      <Card styles={{ body: { padding: 15 } }}>
        <RoadmapTable
        //  dataSource={dataSource}
        />
      </Card>
    </Spin>
  );
}
