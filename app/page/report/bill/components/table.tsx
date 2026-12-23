import { tr } from "@/app/lib/pif/i18n";
import { Button, Table, TablePaginationConfig, TableProps } from "antd";
import React from "react";
import {
  TbillCheckUserReport,
  TbillPackUserReport,
  TbillWithdrawUser,
  TDatasourceReport,
  TmanagementDataReportBill,
} from "../common";
import { formatDateTime } from "@/utils";
import { SorterResult } from "antd/es/table/interface";

type Props = {
  managementData: TmanagementDataReportBill;
  onChangePagination: (
    pagination: TablePaginationConfig,
    filters: Record<string, any | null>,
    sorter: SorterResult<any> | SorterResult<any>[]
  ) => void;
  onClickDetail: (billId: string) => void;
  onClickApi: (billId: string) => void;
};

export const ReportTable: React.FC<Props> = ({
  managementData,
  onChangePagination,
  onClickDetail,
  onClickApi,
}) => {
  const columns: TableProps<TDatasourceReport>["columns"] = [
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      render: (data: string, records: TDatasourceReport, index: number) =>
        managementData.pagination.current && managementData.pagination.pageSize
          ? managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            index +
            1
          : null,
    },
    {
      title: tr("วันที่"),
      dataIndex: "billDate",
      key: "billDate",
      sorter: true,
      render: formatDateTime,
    },
    {
      title: tr("เลขที่บิล"),
      dataIndex: "billId",
      key: "billId",
      sorter: true,
    },
    {
      title: tr("รหัสร้าน"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      sorter: true,
    },
    {
      title: tr("ชื่อร้านค้า"),
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: tr("เบิก"),
      dataIndex: ["billWithdrawUser", "nickName"],
      key: "billWithdrawUser",
      render: (value: string) => value || "",
    },
    {
      title: tr("เช็ก"),
      dataIndex: ["billCheckUser", "nickName"],
      key: "billCheckUser",
      render: (value: string, record: TDatasourceReport, index) => value || "",
    },
    {
      title: tr("แพ็ก"),
      dataIndex: ["billPackUser", "nickName"],
      key: "billPackUser",
      render: (value: string, record: TDatasourceReport, index) => value || "",
    },
    {
      title: tr("ดูรายละเอียด"),
      dataIndex: "billId",
      key: "billId",
      render: (value: string) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickDetail(value)}
          >{tr("รายละเอียด")}</Button>
        </div>
      ),
    },
    {
      title: tr("ดู API"),
      dataIndex: "billId",
      key: "billId",
      render: (value: string) => (
        <div className=" flex space-x-2">
          <Button size="small" type="primary" onClick={() => onClickApi(value)}>{tr("ดู API")}</Button>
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
