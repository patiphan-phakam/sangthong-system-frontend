import { Table, TablePaginationConfig } from "antd";
import React from "react";

export interface prop {
  dataSource: any[];
  pagination: TablePaginationConfig;
  onChangePagination: (pagination: TablePaginationConfig) => void;
}

const TableReportBillSummary: React.FC<prop> = ({
  dataSource,
  pagination,
  onChangePagination,
}): React.ReactElement => {
  const columns = [
    { title: "No.", dataIndex: "", key: "" },
    { title: "ชื่อพนักงาน", dataIndex: "", key: "" },
    { title: "ชื่อลเล่น", dataIndex: "", key: "" },
    { title: "จำนวนบิลทั้งหมด", dataIndex: "", key: "" },
    { title: "บิลเบิก", dataIndex: "", key: "" },
    { title: "บิลเช็ค", dataIndex: "", key: "" },
    { title: "บิลแพ็ค", dataIndex: "", key: "" },
  ];
  return (
    <div>
      <Table
        size="small"
        dataSource={dataSource}
        // loading={loading}
        columns={columns}
        pagination={pagination}
        onChange={onChangePagination}
        rowKey={(e: any) => e.id}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
};

export default TableReportBillSummary;
