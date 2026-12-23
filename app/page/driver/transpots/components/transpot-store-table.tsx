import { tr } from "@/app/lib/pif/i18n";
import {
  TdataTransport,
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "@/app/page/frame/common";
import { formatDate } from "@/utils";
import { Button, Table, TablePaginationConfig } from "antd";
import { ColumnsType } from "antd/es/table";
import Link from "next/link";
import React from "react";

export interface props {
  dataSource: { data: TransportationRouteListCheckDetail[]; total: number };
}

const TranspotsStoreTables: React.FC<props> = ({
  dataSource,
}): React.ReactElement => {
  const columns: ColumnsType<any> = [
    {
      title: tr("ลำดับ"),
      dataIndex: "name",
      key: "name",
      align: "center",
      width: 50,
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
      title: tr("รหัสร้าน"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      width: 50,
    },
    {
      title: tr("ชื่อร้าน"),
      dataIndex: "storeName",
      key: "storeName",
      width: 150,
    },
    {
      title: tr("จำนวนลัง"),
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      width: 100,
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
