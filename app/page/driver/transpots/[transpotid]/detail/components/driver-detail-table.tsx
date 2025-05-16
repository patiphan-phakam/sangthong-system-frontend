import { TDriverDetail } from "@/app/page/driver/common";
import { formatNumberWithCommas } from "@/utils";
import {
  Button,
  Card,
  Input,
  InputNumber,
  Select,
  Table,
  TableColumnsType,
  Tag,
} from "antd";
import React from "react";
interface props {
  trId: string;
  driverDetails: TDriverDetail[];
  onActionDriverDetaill: (driverDetail: TDriverDetail) => void;
}
const DriverDetailTable: React.FC<props> = ({
  trId,
  driverDetails,
  onActionDriverDetaill,
}): React.ReactElement => {
  const columns: TableColumnsType<TDriverDetail> = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      align: "center",
      width: "100px",
      render: (value, record, index) => index + 1,
    },
    { title: "Bill Id", dataIndex: "billId", key: "billId", width: "200px" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: "200px",
      align: "center",
      render: (value, record, index) =>
        value === "COMPLETE" ? (
          <Tag color="green">Complete</Tag>
        ) : (
          <Tag>Waiting</Tag>
        ),
    },
    {
      title: "ราคารวม",
      dataIndex: "billPrice",
      key: "billPrice",
      align: "right",
      width: "200px",
      render(value, record, index) {
        return formatNumberWithCommas(value);
      },
    },
    {
      title: "จำนวนเงินที่ชำระ",
      dataIndex: "paymentPrice",
      key: "paymentPrice",
      align: "right",
      width: "200px",
      render: (value, record, index) =>
        value ? formatNumberWithCommas(value) : "",
    },
    {
      title: "การชำระ",
      dataIndex: "paymentType",
      key: "paymentType",
      width: "300px",
    },
    // {
    //   title: "ถ่ายรูปรับของ",
    //   dataIndex: "driverDetailBillImage",
    //   key: "driverDetailBillImage",
    //   render: (value, record, index) => <></>,
    // },
    // {
    //   title: "ถ่ายรูปรับเงิน",
    //   dataIndex: "driverDetailPaymentImage",
    //   key: "driverDetailPaymentImage",
    //   render: (value, record, index) => <></>,
    // },
    {
      title: "กรอกคืนของ",
      dataIndex: "return",
      key: "return",
    },
    // {
    //   title: "ถ่ายรูปคืนของ",
    //   dataIndex: "driverDetailReturnImage",
    //   key: "driverDetailReturnImage",
    //   render: (value, record, index) => <></>,
    // },
    {
      title: "Action",
      dataIndex: "id",
      key: "id",
      width: "100px",
      render: (value, record, index) => (
        <>
          <Button type="primary" onClick={() => onActionDriverDetaill(record)}>
            เลือก
          </Button>
        </>
      ),
    },
  ];
  return (
    <div>
      <Card>
        <Table
          dataSource={driverDetails}
          columns={columns}
          rowKey={"id"}
          scroll={{ x: "max-content" }}
          pagination={false}
        />
      </Card>
    </div>
  );
};

export default DriverDetailTable;
