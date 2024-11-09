"use client";
import {
  Button,
  Card,
  Collapse,
  Divider,
  Spin,
  TablePaginationConfig,
  Timeline,
  TimelineItemProps,
  message,
} from "antd";
import React, { useEffect, useState } from "react";
import {
  ITCustomer,
  ITTransport,
  ITTransportForm,
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
  TmanagementData,
} from "../common";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import TransportServices from "../services/index.service";
import { useParams } from "next/navigation";
import {
  HomeTwoTone,
  HomeOutlined,
  LikeTwoTone,
  LikeOutlined,
  ShopTwoTone,
  ShopOutlined,
  CheckCircleTwoTone,
} from "@ant-design/icons";

export default function Page() {
  const { transid } = useParams();
  const useAxiosAuth = UseAxiosAuth();
  const transportServices = TransportServices(useAxiosAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [transport, setTranspot] = useState<TdataTransport>();
  // const [transpotLineManage, setTranspotLineManage] = useState<
  //   | {
  //       tptlId: string;
  //       transpotLine: ITTransport[];
  //     }
  //   | undefined
  // >();
  const [lineItems, setLineItems] = useState<TimelineItemProps[]>([]);
  useEffect(() => {
    if (transid && loading == true) featchData(String(transid));
  }, [transid, loading]);

  const featchData = async (tptlId: string) => {
    const transport = await transportServices.findTransportsByTptlId(tptlId);
    setTranspot(transport);
    const lines = await transportServices.findTransportsLineByTptlId(tptlId);
    // setTranspotLineManage({ tptlId: tptlId, transpotLine: lines.data });
    if (lines.data && lines.data.length > 0) {
      const items = lines.data.map((line, index) => ({
        children: line.Customer?.storeName ? line.Customer?.storeName : "",
        // color: "green",
        dot: <div style={{ fontSize: "25px" }}>{index + 1}</div>,
      }));
      setLineItems([
        {
          dot: (
            <HomeTwoTone style={{ fontSize: "20px" }} twoToneColor="#00a191" />
          ),

          children: "Start",
        },
        ...items,
        {
          dot: (
            <CheckCircleTwoTone
              twoToneColor="#00a191"
              style={{ fontSize: "20px" }}
            />
          ),
          children: "End",
        },
      ]);
    }

    setLoading(false);
  };

  return (
    <Spin spinning={loading} size="large">
      {/* <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" ont-bold text-2xl">Transport Line</div>
            <div></div>
          </div>
        }
      > {transport ?
      <div></div>:<></>}</Card> */}
      <Card
        title={
          <div className="flex justify-between pb-2">
            <div className=" font-bold text-2xl">
              สายการขนส่ง :{transport?.name}
            </div>
            <div></div>
          </div>
        }
        styles={{ body: { padding: 5 } }}
      >
        <div className=" grid grid-cols-1 md:grid-cols-2">
          <Timeline
            mode="alternate"
            style={{ fontSize: "30px", margin: 20 }}
            items={lineItems}
          />
        </div>
      </Card>
    </Spin>
  );
}
