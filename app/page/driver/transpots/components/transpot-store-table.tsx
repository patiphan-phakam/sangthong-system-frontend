import {
  TdataTransport,
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "@/app/page/frame/common";
import { formatDate } from "@/utils";
import { Button, Table, TablePaginationConfig } from "antd";
import Link from "next/link";
import React from "react";

export interface props {
  dataSource: { data: TransportationRouteListCheckDetail[]; total: number };
}

const TranspotsStoreTables: React.FC<props> = ({
  dataSource,
}): React.ReactElement => {
  console.log(dataSource);

  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "name",
      key: "name",
      align: "center",
      render: (id: number, record: TdataTransport, index: number) => index + 1,
    },
    // {
    //   title: "แถว",
    //   dataIndex: "fdBillId",
    //   key: "fdBillId",
    //   render: (
    //     e: string,
    //     events: TransportationRouteListCheckDetail,
    //     index: number
    //   ) => {
    //     return events.rowpri && events.rowsec
    //       ? `${events.rowpri} . ${events.rowsec}`
    //       : "0 . 0";
    //   },
    // },
    // {
    //   title: "รหัสบิล",
    //   dataIndex: "fdBillId",
    //   key: "fdBillId",
    //   align: "center",
    // },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      render: (e: string) => {
        return e ? e : "0";
      },
    },
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={dataSource.data}
        columns={columns}
        pagination={false}
        rowKey={"id"}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TranspotsStoreTables;
