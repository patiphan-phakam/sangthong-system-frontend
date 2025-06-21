import {
  TdataTransport,
  TransportationRouteListCheck,
} from "@/app/page/frame/common";
import { formatDate, formatDateTimeTh } from "@/utils";
import { Button, Table, TablePaginationConfig } from "antd";
import Link from "next/link";
import React from "react";

export interface props {
  onChangePagination: (pagination: TablePaginationConfig) => void;
  pagination: TablePaginationConfig;
  dataSource: { data: TransportationRouteListCheck[]; total: number };
  onShowList: (trid: string) => void;
  onChooseTranspot: (record: TransportationRouteListCheck) => void;
}

const TranspotsTables: React.FC<props> = ({
  onChangePagination,
  pagination,
  dataSource,
  onShowList,
  onChooseTranspot,
}): React.ReactElement => {
  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "name",
      key: "name",
      align: "center",
      render: (
        id: number,
        record: TransportationRouteListCheck,
        index: number
      ) =>
        pagination.current && pagination.pageSize
          ? (pagination.current - 1) * pagination.pageSize + index + 1
          : "",
    },
    {
      title: "สายขนส่ง",
      dataIndex: "detailnames",
      key: "detailnames",
    },
    {
      title: "รถ",
      dataIndex: "carName",
      key: "carName",
    },
    // {
    //   title: "จำนวนชิ้น",
    //   dataIndex: "piecesNum",
    //   key: "piecesNum",
    // },
    // {
    //   title: "จำนวนลัง",
    //   dataIndex: "cratesNum",
    //   key: "cratesNum",
    // },
    {
      title: "วันที่สร้าง",
      dataIndex: "createAt",
      key: "createAt",
      render: (date: string) => formatDateTimeTh(date),
    },
    {
      title: "เช็ครายการ",
      dataIndex: "trid",
      key: "trid",
      align: "center",
      render: (
        trid: string,
        record: TransportationRouteListCheck,
        index: number
      ) => (
        <Button type="link" onClick={() => onShowList(trid)}>
          แสดง
        </Button>
      ),
    },
    {
      title: "ดำเนินการ",
      dataIndex: "trid",
      key: "trid",
      align: "center",
      render: (
        transpotid: string,
        record: TransportationRouteListCheck,
        index: number
      ) => (
        <Button type="link" onClick={() => onChooseTranspot(record)}>
          เลือก
        </Button>
      ),
    },
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={dataSource.data}
        columns={columns}
        pagination={{ ...pagination, total: dataSource.total }}
        onChange={onChangePagination}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TranspotsTables;
