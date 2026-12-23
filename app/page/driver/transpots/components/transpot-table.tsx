import { tr } from "@/app/lib/pif/i18n";
import {
  TdataTransport,
  TransportationRouteListCheck,
} from "@/app/page/frame/common";
import { formatDate, formatDateTimeTh, formatNumberWithCommas } from "@/utils";
import { Button, Table, TablePaginationConfig } from "antd";
import { ColumnsType } from "antd/es/table";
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
  const columns: ColumnsType<any> = [
    {
      title: tr("ดำเนินการ"),
      dataIndex: "trid",
      key: "trid",
      align: "center",
      width: 50,
      render: (
        transpotid: string,
        record: TransportationRouteListCheck,
        index: number
      ) => (
        <Button type="link" onClick={() => onChooseTranspot(record)}>{tr("เลือก")}</Button>
      ),
    },
    {
      title: tr("เช็ครายการ"),
      dataIndex: "trid",
      key: "trid",
      align: "center",
      width: 50,
      render: (
        trid: string,
        record: TransportationRouteListCheck,
        index: number
      ) => (
        <Button type="link" onClick={() => onShowList(trid)}>{tr("แสดง")}</Button>
      ),
    },
    // {
    //   title: "ลำดับ",
    //   dataIndex: "name",
    //   key: "name",
    //   align: "center",
    //   render: (
    //     id: number,
    //     record: TransportationRouteListCheck,
    //     index: number
    //   ) =>
    //     pagination.current && pagination.pageSize
    //       ? (pagination.current - 1) * pagination.pageSize + index + 1
    //       : "",
    // },
    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createAt",
      key: "createAt",
      width: 100,
      render: (date: string) => formatDateTimeTh(date),
    },
    {
      title: tr("สายขนส่ง"),
      dataIndex: "detailnames",
      key: "detailnames",
      width: 100,
    },
    {
      title: tr("รถ"),
      dataIndex: "carName",
      key: "carName",
      width: 100,
    },
    {
      title: tr("ราคารวม"),
      dataIndex: "totalPrice",
      key: "totalPrice",
      width: 100,
      render: (data: number) => (data ? formatNumberWithCommas(data) : "-"),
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
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={dataSource.data}
        columns={columns}
        pagination={{
          ...pagination,
          total: dataSource.total,
          showSizeChanger: true,
        }}
        onChange={onChangePagination}
        rowKey={`id`}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TranspotsTables;
