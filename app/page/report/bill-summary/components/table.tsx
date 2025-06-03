import { Table, TableColumnsType, TablePaginationConfig } from "antd";
import React from "react";
import { ITypeBillSummary } from "../common";
import { formatDateTh } from "@/utils";

export interface prop {
  dataSource: {
    data: ITypeBillSummary[];
    total: number;
  };
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}

const TableReportBillSummary: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}): React.ReactElement => {
  const columns: TableColumnsType<ITypeBillSummary> = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) =>
        pagination.current && pagination.pageSize
          ? pagination.pageSize * (pagination.current - 1) + index + 1
          : null,
    },
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: formatDateTh,
    },
    {
      title: "ชื่อพนักงาน",
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) => {
        return records.firstName && records.lastName
          ? `${records.firstName} ${records.lastName}`
          : "";
      },
    },
    {
      title: "ชื่อเล่น",
      dataIndex: "nickname",
      key: "nickname",
    },
    { title: "บิลเบิก", dataIndex: "withdraw", key: "id" },
    { title: "จำนวนรายการ", dataIndex: "withdrawItem", key: "id" },
    { title: "บิลเช็ค", dataIndex: "check", key: "id" },
    { title: "จำนวนรายการ", dataIndex: "checkItem", key: "id" },
    { title: "บิลแพ็ค", dataIndex: "pack", key: "id" },
    { title: "จำนวนลัง", dataIndex: "packItem", key: "id" },
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={dataSource.data}
        columns={columns}
        pagination={{ ...pagination, total: dataSource.total }}
        onChange={onChangePagination}
        rowKey={(e: any) => e.id}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TableReportBillSummary;
