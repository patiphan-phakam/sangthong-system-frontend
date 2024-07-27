import {
  Button,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
  Tag,
} from "antd";
import React from "react";
import { TdataBill, TmanagementData } from "../common";
import { checkBillStatus, checkStatusBill } from "@/utils";

type Props = {
  onClickModal: (status: "detail", record: TdataBill) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
};
export const BillTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
}) => {
  const columns: TableProps<TdataBill>["columns"] = [
    {
      title: "No",
      dataIndex: "id",
      key: "id",
      width: "5%",
    },
    {
      title: "วันที่",
      dataIndex: "createdAt",
      key: "createdAt",
      width: "10%",
    },
    {
      title: "รหัสบิล",
      dataIndex: "billId",
      key: "billId",
      width: "15%",
    },
    {
      title: "รหัสลูกค้า",
      dataIndex: "cusId",
      key: "cusId",
      width: "15%",
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
      width: "10%",
    },
    {
      title: "ชื่อผู้สั่ง",
      dataIndex: "cusName",
      key: "cusName",
      width: "10%",
    },
    {
      title: "ยอดรวม",
      dataIndex: "totalPrice",
      key: "totalPrice",
      width: "10%",
    },
    {
      title: "หมายเหตุ",
      dataIndex: "remark",
      key: "remark",
      width: "10%",
    },
    {
      title: "สถานะบิล",
      dataIndex: "billStatus",
      width: "7%",
      key: "billStatus",
      fixed: "right",
      align: "center",
      render: (values: string, record: TdataBill) => {
        let billCheckStatus = checkBillStatus(record.billStatus);
        return (
          <div className=" flex justify-center">
            <Tag color={`${billCheckStatus}`}>{`${values}`}</Tag>
          </div>
        );
      },
    },
    {
      title: "รายละเอียด",
      dataIndex: "billId",
      width: "7%",
      key: "billId",
      fixed: "right",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => onClickModal("detail", record)}
          >
            รายละเอียด
          </Button>
        </div>
      ),
    },

    {
      title: "...",
      dataIndex: "billId",
      width: "20%",
      key: "billId",
      fixed: "right",
      align: "center",
      render: (billId: number, record: TdataBill) => {
        let billCheckStatus = checkStatusBill(record.billCheckStatus);
        let billWithdrawStatus = checkStatusBill(record.billWithdrawStatus);
        let billPackingStatus = checkStatusBill(record.billPackingStatus);
        return (
          <div className=" flex justify-center">
            <Space>
              <Button
                className={billWithdrawStatus}
                size="small"
                type="primary"
                href={`bill/${billId}/bill`}
              >
                เบิกบิล
              </Button>
              <Button
                className={billCheckStatus}
                size="small"
                type="primary"
                href={`bill/${billId}/inprogress`}
              >
                เช็คของ
              </Button>
              <Button
                className={billPackingStatus}
                size="small"
                type="primary"
                href={`bill/${billId}/pack`}
              >
                แพ็กของ
              </Button>
            </Space>
          </div>
        );
      },
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataBill}
      columns={columns}
      pagination={managementData.pagination}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: "max-content" }}
    />
  );
};
