"use client";
import { Card } from "antd";
import React from "react";
import FormTranspotBill from "./components/form-transpot-bill";
import { useParams } from "next/navigation";
import DetailBill from "./components/detail-bill";

export default function CheckTranspot() {
  const params = useParams<{
    transpotid: string;
  }>();
  const updateStatus = async (type: string) => {
    console.log(type);
  };

  return (
    <div>
      <Card styles={{ body: { padding: 1 } }} className="w-full">
        <div>
          <DetailBill />
        </div>
        <div>
          <FormTranspotBill
            updateStatus={updateStatus}
            trid={params.transpotid}
          />
        </div>
      </Card>
    </div>
  );
}
