import { tr } from "@/app/lib/pif/i18n";
import { Button, Table, TablePaginationConfig, TableProps } from "antd";
import React from "react";
import { TDataSource, TDriverUsers, TmanagementData } from "../common";
import { SorterResult } from "antd/es/table/interface";
import { formatDateTimeTh } from "@/utils";
import { TCarDetail } from "../[id]/common";

type Props = {
  managementData: TmanagementData;
  onChangePagination: (
    pagination: TablePaginationConfig,
    filters: Record<string, any | null>,
    sorter: SorterResult<any> | SorterResult<any>[]
  ) => void;
  onClickDetail: (driverId: string) => void;
};

export const ComponentTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  onClickDetail,
}) => {
  const columns: TableProps<TDataSource>["columns"] = [
    {
      title: tr("ลำดับ"),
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
      title: tr("สายขนส่ง"),
      dataIndex: "name",
      key: "name",
      sorter: true,
    },
    {
      title: tr("วันที่สร้าง"),
      dataIndex: "createdAt",
      key: "createdAt",
      sorter: true,
      render: (date: string) => formatDateTimeTh(date),
    },
    {
      title: tr("วันที่ส่งของ"),
      dataIndex: "startDate",
      key: "startDate",
      sorter: true,
      render: (date: string) => formatDateTimeTh(date),
    },
    {
      title: tr("รถ"),
      dataIndex: "carDetail",
      key: "carDetail",
      render: (carDetail: TCarDetail) => carDetail && carDetail.carName ,
    },
    {
      title: tr("คนส่ง"),
      dataIndex: "driverUsers",
      key: "driverUsers",
      render: (value: TDriverUsers[]) =>
        value.length > 0 ? value.map((item:TDriverUsers) => `[ ${item.name} ]`) : "",
    },
    {
      title: tr("สถานะ"),
      dataIndex: "status",
      key: "status",
      render: (value: string, record: TDataSource, index) => value || "",
    },
    {
      title: tr("รายละเอียด"),
      dataIndex: "driverId",
      key: "driverId",
      render: (driverId: string) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickDetail(driverId)}
          >{tr("รายละเอียด")}</Button>
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataSource}
      columns={columns}
      pagination={{
        ...managementData.pagination,
        total: managementData.dataSourceTotal,
      }}
      onChange={onChangePagination}
      rowKey={"id"}
      scroll={{ x: " max-content" }}
    />
  );
};
