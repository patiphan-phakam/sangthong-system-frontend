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
      title: "No",
      dataIndex: "no",
      key: "no",
    },
    {
      title: "Date",
      dataIndex: "billDate",
      key: "billDate",
      sorter: true,
      render: formatDateTime,
    },
    {
      title: "BillId",
      dataIndex: "billId",
      key: "billId",
      sorter: true,
    },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      sorter: true,
    },
    {
      title: "ชื่อร้านค้า",
      dataIndex: "storeName",
      key: "storeName",
    },
    {
      title: "เบิก",
      dataIndex: "billWithdrawUser",
      key: "billWithdrawUser",
      render: (value: TbillWithdrawUser, record: TDatasourceReport, index) => {
        if (value) {
          return `${value.nickName}`;
        } else {
          return "";
        }
      },
    },
    {
      title: "เช็ก",
      dataIndex: "billCheckUser",
      key: "billCheckUser",
      render: (
        value: TbillCheckUserReport,
        record: TDatasourceReport,
        index
      ) => {
        if (value) {
          return `${value.nickName}`;
        } else {
          return "";
        }
      },
    },
    {
      title: "แพ็ก",
      dataIndex: "billPackUser",
      key: "billPackUser",
      render: (
        value: TbillPackUserReport,
        record: TDatasourceReport,
        index
      ) => {
        if (value) {
          return `${value.nickName}`;
        } else {
          return "";
        }
      },
    },
    {
      title: "ดูรายละเอียด",
      dataIndex: "billId",
      key: "billId",
      render: (value: string) => (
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
    {
      title: "ดู API",
      dataIndex: "billId",
      key: "billId",
      render: (value: string) => (
        <div className=" flex space-x-2">
          <Button size="small" type="primary" onClick={() => onClickApi(value)}>
            ดู API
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
