import { Button, Table, TablePaginationConfig, TableProps } from "antd";
import React from "react";
import { TDataSource, TmanagementData } from "../common";
import { SorterResult } from "antd/es/table/interface";

type Props = {
  managementData: TmanagementData;
  onChangePagination: (
    pagination: TablePaginationConfig,
    filters: Record<string, any | null>,
    sorter: SorterResult<any> | SorterResult<any>[]
  ) => void;
  onClickDetail: (id: number) => void;
};

export const ComponentTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  onClickDetail,
}) => {
  const columns: TableProps<TDataSource>["columns"] = [
    {
      title: "ลำดับ",
      dataIndex: "id",
      key: "id",
      render: (data: string, records: TDataSource, index: number) =>
        managementData.pagination.current && managementData.pagination.pageSize
          ? managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            index +
            1
          : null,
    },
    {
      title: "สายขนส่ง",
      dataIndex: "detailnames",
      key: "detailnames",
      sorter: true,
    },
    {
      title: "วันที่สร้าง",
      dataIndex: "createAt",
      key: "createAt",
      sorter: true,
    },
    {
      title: "วันที่ส่งของ",
      dataIndex: "updateAt",
      key: "updateAt",
      sorter: true,
    },
    {
      title: "รถ",
      dataIndex: "car",
      key: "car",
    },
    {
      title: "คนส่ง",
      dataIndex: "username",
      key: "username",
      render: (value: string) => value || "",
    },
    {
      title: "สถานะ",
      dataIndex: "status",
      key: "status",
      render: (value: string, record: TDataSource, index) => value || "",
    },
    {
      title: "รายละเอียด",
      dataIndex: "id",
      key: "id",
      render: (value: number) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickDetail(value)}
          >
            รายละเอียด
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataReportBill}
      columns={columns}
      pagination={{
        ...managementData.pagination,
        total: managementData.dataReportBillCount,
      }}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: " max-content" }}
    />
  );
};
