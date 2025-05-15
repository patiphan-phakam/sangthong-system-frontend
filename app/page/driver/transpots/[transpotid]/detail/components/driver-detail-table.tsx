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
} from "antd";
import React from "react";
interface props {
  trId: string;
  driverDetails: TDriverDetail[];
}
const DriverDetailTable: React.FC<props> = ({
  trId,
  driverDetails,
}): React.ReactElement => {
  const columns: TableColumnsType<TDriverDetail> = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (value, record, index) => index + 1,
    },
    { title: "Bill Id", dataIndex: "billId", key: "billId", width: "200px" },
    {
      title: "จำนวนเงินที่ต้องชำระ",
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
      width: "200px",
      render: (value, record, index) => (
        <InputNumber defaultValue={value} style={{ width: "200px" }} />
      ),
    },
    {
      title: "เลือกการชำระ",
      dataIndex: "paymentType",
      key: "paymentType",
      width: "200px",
      render: (value) => (
        <Select
          style={{ width: "200px" }}
          defaultValue={value}
          options={[{ value: "type1" }, { value: "type2" }]}
        />
      ),
    },
    {
      title: "ถ่ายรูปรับของ",
      dataIndex: "driverDetailBillImage",
      key: "driverDetailBillImage",
      render: (value, record, index) => <></>,
    },
    {
      title: "ถ่ายรูปรับเงิน",
      dataIndex: "driverDetailPaymentImage",
      key: "driverDetailPaymentImage",
      render: (value, record, index) => <></>,
    },
    {
      title: "กรอกคืนของ",
      dataIndex: "return",
      key: "return",
      render: (value, record, index) => (
        <Input defaultValue={value} style={{ width: "200px" }} />
      ),
    },
    {
      title: "ถ่ายรูปคืนของ",
      dataIndex: "driverDetailReturnImage",
      key: "driverDetailReturnImage",
      render: (value, record, index) => <></>,
    },
    {
      title: "Action",
      dataIndex: "driverDetailReturnImage",
      key: "driverDetailReturnImage",
      render: (value, record, index) => (
        <>
          <Button type="primary">ยืนยัน</Button>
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
          rowKey={(e: TDriverDetail) => e.id}
          scroll={{ x: "max-content" }}
          pagination={false}
        />
      </Card>
    </div>
  );
};

export default DriverDetailTable;
