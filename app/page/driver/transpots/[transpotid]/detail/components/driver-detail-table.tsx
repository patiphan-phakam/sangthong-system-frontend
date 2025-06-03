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
  onShowModalImage: (
    frameId: string,
    billId: string,
    type: "pack" | "check"
  ) => void;
  onShowSignature: (driverDetail: TDriverDetail) => void;
}
const DriverDetailTable: React.FC<props> = ({
  trId,
  driverDetails,
  onActionDriverDetaill,
  onShowModalImage,
  onShowSignature,
}): React.ReactElement => {
  const columns: TableColumnsType<TDriverDetail> = [
    {
      title: "No.",
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (value, record, index) => index + 1,
    },
    // { title: "รหัสบิล", dataIndex: "billId", key: "billId" },
    { title: "ชื่อลูกค้า", dataIndex: "cusName", key: "cusName" },
    {
      title: "รหัสร้าน",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    { title: "ชื่อร้านค้า", dataIndex: "storeName", key: "storeName" },
    {
      title: "รูปเช็คของ",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      render: (value, record, index) => (
        <Button
          type="link"
          onClick={() =>
            onShowModalImage(record?.frameId || "", value, "check")
          }
        >
          แสดง
        </Button>
      ),
    },
    {
      title: "รูปแพ็คของ",
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      render: (value, record, index) => (
        <Button
          type="link"
          onClick={() => onShowModalImage(record?.frameId || "", value, "pack")}
        >
          แสดง
        </Button>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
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
      render(value, record, index) {
        return formatNumberWithCommas(value);
      },
    },
    {
      title: "จำนวนเงินที่ชำระ",
      dataIndex: "paymentPrice",
      key: "paymentPrice",
      align: "right",
      render: (value, record, index) =>
        value ? formatNumberWithCommas(value) : "",
    },
    {
      title: "การชำระ",
      dataIndex: "paymentType",
      key: "paymentType",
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
    {
      title: "ลายเซ็นต์",
      dataIndex: "id",
      key: "id",
      render: (value, record, index) => (
        <>
          <Button type="primary" onClick={() => onShowSignature(record)}>
            แสดง
          </Button>
        </>
      ),
    },
    {
      title: "Action",
      dataIndex: "id",
      key: "id",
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
