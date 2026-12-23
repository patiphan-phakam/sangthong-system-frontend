import { tr } from "@/app/lib/pif/i18n";
import { Table, TableColumnsType, TablePaginationConfig } from "antd";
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
  const columns: TableColumnsType<ITypeBillSummary> = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) =>
        pagination.current && pagination.pageSize
          ? pagination.pageSize * (pagination.current - 1) + index + 1
          : null,
    },
    {
      title: tr("ชื่อพนักงาน"),
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) => {
        return records.firstName && records.lastName
          ? `${records.firstName} ${records.lastName}`
          : "";
      },
    },
    {
      title: tr("ชื่อเล่น"),
      dataIndex: "nickname",
      key: "nickname",
    },
    { title: tr("บิลเบิก"), dataIndex: "withdraw", key: "withdraw", sorter: true },
    {
      title: tr("จำนวนรายการ"),
      dataIndex: "withdrawItem",
      key: "withdrawItem",
      sorter: true,
    },
    { title: tr("บิลเช็ค"), dataIndex: "check", key: "check", sorter: true },
    {
      title: tr("จำนวนรายการ"),
      dataIndex: "checkItem",
      key: "checkItem",
      sorter: true,
    },
    { title: tr("บิลแพ็ค"), dataIndex: "pack", key: "pack", sorter: true },
    { title: tr("จำนวนลัง"), dataIndex: "packItem", key: "packItem", sorter: true },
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
