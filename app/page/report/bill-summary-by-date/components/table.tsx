import { Table, TablePaginationConfig } from "antd";
import React from "react";
import { ITypeBillSummary } from "../common";
import { formatDateTh } from "@/utils";
import { SorterResult } from "antd/es/table/interface";

export interface prop {
  dataSource: {
    data: ITypeBillSummary[];
    total: number;
  };
  pagination: TablePaginationConfig;
  onChangePagination: (
    pagination: TablePaginationConfig,
    filters: Record<string, any | null>,
    sorter: SorterResult<any> | SorterResult<any>[]
  ) => void;
}

const TableReportBillSummary: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}): React.ReactElement => {
  const columns: any = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) =>
        pagination.current && pagination.pageSize
          ? pagination.pageSize * (pagination.current - 1) + index + 1
          : null,
    },
    {
      title: "วันที่",
      dataIndex: "date",
      key: "date",
      sorter: true,
      render: formatDateTh,
    },
    {
      title: "ชื่อพนักงาน",
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) => {
        return records.user.firstName && records.user.lastName
          ? `${records.user.firstName} ${records.user.lastName}`
          : "";
      },
    },
    {
      title: "ชื่อเล่น",
      dataIndex: ["user", "nickname"],
      key: ["user", "nickname"],
    },
    { title: "บิลเบิก", dataIndex: "withdraw", sorter: true, key: "withdraw" },
    {
      title: "จำนวนรายการ",
      dataIndex: "withdrawItem",
      sorter: true,
      key: "withdrawItem",
    },
    { title: "บิลเช็ค", dataIndex: "check", sorter: true, key: "check" },
    {
      title: "จำนวนรายการ",
      dataIndex: "checkItem",
      sorter: true,
      key: "checkItem",
    },
    { title: "บิลแพ็ค", dataIndex: "pack", sorter: true, key: "pack" },
    { title: "จำนวนลัง", dataIndex: "packItem", sorter: true, key: "packItem" },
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
        rowKey={(e: any) => e.id}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TableReportBillSummary;
