import {
  Button,
  Table,
  TablePaginationConfig,
  TableProps,
  Tooltip,
  Typography,
} from "antd";
import React, { useEffect, useState } from "react";
import { TdataBill, TmanagementData } from "../common";
import {
  checkBillStatus,
  checkStatusBill,
  checkStatusBillMobile,
} from "@/utils/check-status";
import { formatDateTh, formatDateTime, formatNumberWithCommas } from "@/utils";
import Paragraph from "antd/es/typography/Paragraph";

type Props = {
  onClickModal: (status: "detail", record: TdataBill) => void;
  managementData: TmanagementData;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  showConfirm: (id: number) => void;
};
export const BillTable: React.FC<Props> = ({
  onClickModal,
  managementData,
  onChangePagination,
  showConfirm,
}) => {
  const { Paragraph, Text } = Typography;
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 767);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 767);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const columns: TableProps<TdataBill>["columns"] = [
    {
      title: "No",
      dataIndex: "id",
      key: "id",
      render: (id: number, row: TdataBill, index: number) => {
        checkBillStatus;
        if (
          managementData.pagination.current &&
          managementData.pagination.pageSize
        ) {
          return (
            managementData.pagination.pageSize *
              (managementData.pagination.current - 1) +
            1 +
            index
          );
        }
        return null;
      },
    },
    {
      title: "...",
      dataIndex: "billId",
      key: "billId",
      fixed: !isMobile && "right",
      width: !isMobile ? "7%" : "auto",
      align: "center",
      render: (billId: string, record: TdataBill) =>
        checkStatusBillMobile(record, billId),
    },
    {
      title: "รหัสลูกค้า",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      render: (value: string) => (value ? value : `-`),
    },
    {
      title: "ชื่อร้าน",
      dataIndex: "storeName",
      key: "storeName",
      render: (event: string) => {
        return (
          <div className="w-32">
            <Tooltip title={event}>
              <Text ellipsis>{event}</Text>
            </Tooltip>
          </div>
        );
      },
    },
    {
      title: "ประเภทการจัดส่ง",
      dataIndex: "deliveryStatus",
      key: "deliveryStatus",
      render: checkBillStatus,
    },
    {
      title: "วันที่",
      dataIndex: "createdAt",
      key: "createdAt",
      render: formatDateTime,
    },
    {
      title: "เลขที่บิล",
      dataIndex: "billId",
      key: "billId",
    },
    {
      title: "ยอดรวม",
      dataIndex: "totalPrice",
      key: "totalPrice",
      align: "right",
      render: formatNumberWithCommas,
    },
    {
      title: "หมายเหตุ",
      dataIndex: "remark",
      key: "remark",
      render: (data) => (data && data !== "null" ? data : ""),
    },
    {
      title: "สถานะบิล",
      dataIndex: "billStatus",
      key: "billStatus",
      align: "center",
      render: checkBillStatus,
    },
    {
      title: "จำนวนลัง",
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
    },
    {
      title: "รายละเอียด",
      dataIndex: "billId",
      key: "billId",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="default"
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
      key: "billId",
      render: (billId: number, record: TdataBill) => (
        <div className=" flex space-x-2">
          <Button
            size="small"
            type="primary"
            onClick={() => showConfirm(billId)}
            disabled={
              record.billStatus === "CANCEL" || record.billStatus === "COMPLETE"
                ? true
                : false
            }
          >
            จบบิล
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Table
      size="small"
      dataSource={managementData.dataBill}
      columns={columns}
      pagination={{ defaultPageSize: 100, total: managementData.dataBillCount }}
      onChange={onChangePagination}
      rowKey={(data, index?: number) => data.id}
      scroll={{ x: "max-content" }}
    />
  );
};
