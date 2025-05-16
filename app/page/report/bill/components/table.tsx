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

type Props = {
  managementData: TmanagementDataReportBill;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  onClickDetail: (record: TDatasourceReport) => void;
  onClickApi: (record: TDatasourceReport) => void;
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
      render: formatDateTime,
    },
    {
      title: "BillId",
      dataIndex: "billId",
      key: "billId",
    },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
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
          return `${value.firstName} ${value.lastName}`;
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
          return `${value.firstName} ${value.lastName}`;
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
          return `${value.firstName} ${value.lastName}`;
        } else {
          return "";
        }
      },
    },
    {
      title: "ดูรายละเอียด",
      dataIndex: "id",
      key: "id",
      render: (value: number, record: TDatasourceReport) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickDetail(record)}
          >
            รายละเอียด
          </Button>
        </div>
      ),
    },
    {
      title: "ดู API",
      dataIndex: "id",
      key: "id",
      render: (value: number, record: TDatasourceReport) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickApi(record)}
          >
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
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
    />
  );
};
