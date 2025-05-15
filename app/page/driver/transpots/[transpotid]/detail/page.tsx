"use client";
import { Card, Spin } from "antd";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import DriverServices from "../../../services/index.service";
import { TDriverDetail } from "../../../common";
import DriverDetailTable from "./components/driver-detail-table";
export default function CheckTranspot() {
  const params = useParams<{
    transpotid: string;
  }>();
  const trId = params.transpotid;
  const useAxiosAuth = UseAxiosAuth();
  const driverServices = DriverServices(useAxiosAuth);

  const [loading, setLoading] = useState<boolean>(true);
  const [driverDetails, setDriverDetails] = useState<TDriverDetail[]>([]);
  useEffect(() => {
    if (loading) {
      fetchData();
    }
  }, []);
  const fetchData = async () => {
    const dataList = await driverServices.driverDetailFindByTrid(trId);
    console.log(dataList);
    if (dataList) {
      setDriverDetails(dataList);
    } else {
      setDriverDetails([]);
    }
    setLoading(false);
  };

  return (
    <Spin spinning={loading}>
      <Card styles={{ body: { padding: 1 } }} className="w-full">
        {/* <div>{params.transpotid}</div> */}
        <DriverDetailTable trId={trId} driverDetails={driverDetails} />
      </Card>
    </Spin>
  );
}
