import { Table, TablePaginationConfig } from "antd";
import React from "react";
import { ITypeBillSummary } from "../common";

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
  const columns = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      render: (_: number, records: ITypeBillSummary, index: number) =>
        pagination.current && pagination.pageSize
          ? pagination.pageSize * (pagination.current - 1) + index + 1
          : null,
    },
    { title: "ชื่อพนักงาน", dataIndex: "", key: "" },
    { title: "ชื่อเล่น", dataIndex: "", key: "" },
    { title: "บิลเบิก", dataIndex: "withdrawItem", key: "id" },
    { title: "บิลเช็ค", dataIndex: "checkItem", key: "id" },
    { title: "บิลแพ็ค", dataIndex: "packItem", key: "id" },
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
