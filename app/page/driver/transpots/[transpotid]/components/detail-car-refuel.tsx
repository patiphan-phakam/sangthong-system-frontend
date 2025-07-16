import { Card, Table, Tag } from "antd";
import React from "react";
import { TDetailCarRefuel } from "../../../common";
import { formatDateTimeTh, formatNumberWithCommas } from "@/utils";

export interface props {
  data: TDetailCarRefuel[];
}

const DetailCarRefuel: React.FC<props> = ({ data }): React.ReactElement => {
  return (
    <div className="p-4">
      <Table
        columns={[
          {
            key: "updatedAt",
            dataIndex: "updatedAt",
            title: "เวลา",
            render: (value) => formatDateTimeTh(value),
          },
          {
            key: "lastMiles",
            dataIndex: "lastMiles",
            title: "เลขไมค์",
            align: "right",
            render: (value) => formatNumberWithCommas(value),
          },
          {
            key: "price",
            dataIndex: "price",
            title: "ราคาน้ำมัน (บาท)",
            align: "right",
            render: (value) => formatNumberWithCommas(value),
          },
        ]}
        dataSource={data}
      />
    </div>
  );
};

export default DetailCarRefuel;
