import { tr } from "@/app/lib/pif/i18n";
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
  const gotoMap = (latitude: string, longitude: string) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    window.open(url, "_blank");
  };
  const columns: TableColumnsType<TDriverDetail> = [
    {
      title: tr("จัดการ"),
      dataIndex: "id",
      key: "id",
      width: 50,
      render: (value, record, index) => (
        <>
          <Button type="link" onClick={() => onActionDriverDetaill(record)}>{tr("เลือก")}</Button>
        </>
      ),
    },
    {
      title: tr("ลายเซ็นต์"),
      dataIndex: "id",
      key: "id",
      width: 50,
      render: (value, record, index) => (
        <>
          <Button type="link" onClick={() => onShowSignature(record)}>{tr("ลายเซ็นต์")}</Button>
        </>
      ),
    },
    {
      title: tr("สถานะ"),
      dataIndex: "status",
      key: "status",
      align: "center",
      render: (value, record, index) =>
        value === "COMPLETE" ? (
          <Tag color="green">{tr("เสร็จแล้ว")}</Tag>
        ) : (
          <Tag>{tr("รอดำเนินการ")}</Tag>
        ),
    },
    {
      title: tr("ลำดับ"),
      dataIndex: "id",
      key: "id",
      align: "center",
      render: (value, record, index) => index + 1,
      width: 50,
    },
    // { title: "รหัสบิล", dataIndex: "billId", key: "billId" },
    // { title: "ชื่อลูกค้า", dataIndex: "cusName", key: "cusName" },
    {
      width: 50,
      title: tr("รหัสร้าน"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
    },
    {
      title: tr("ชื่อร้านค้า"),
      dataIndex: "storeName",
      key: "storeName",
      width: 100,
    },
    {
      title: tr("แผนที่"),
      dataIndex: "latitude",
      key: "storeName",
      align: "center",
      render: (value, record, index) =>
        record.latitude && record.longitude ? (
          <Button
            type="link"
            onClick={() =>
              gotoMap(String(record.latitude), String(record.longitude))
            }
          >{tr("แผนที่")}</Button>
        ) : (
          ""
        ),
    },
    {
      title: tr("จำนวนลัง"),
      dataIndex: "numberCrates",
      key: "numberCrates",
      align: "center",
      render: (value, record, index) => formatNumberWithCommas(Number(value)),
    },
    {
      title: tr("รูปเช็คของ"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      render: (value, record, index) => (
        <Button
          type="link"
          onClick={() =>
            onShowModalImage(record?.frameId || "", value, "check")
          }
        >{tr("รูปเช็ค")}</Button>
      ),
    },
    {
      title: tr("รูปแพ็คของ"),
      dataIndex: "cusIdMembersoft",
      key: "cusIdMembersoft",
      align: "center",
      render: (value, record, index) => (
        <Button
          type="link"
          onClick={() => onShowModalImage(record?.frameId || "", value, "pack")}
        >{tr("รูปลัง")}</Button>
      ),
    },

    {
      title: tr("ราคารวม"),
      dataIndex: "billPrice",
      key: "billPrice",
      align: "right",
      render(value, record, index) {
        return formatNumberWithCommas(value);
      },
    },
    {
      title: tr("จำนวนเงินที่ชำระ"),
      dataIndex: "payment",
      key: "payment",
      // align: "right",
      render: (value, record, index) => (
        <div>
          {record.payment ? (
            <div>
              {record.payment.cash && (
                <div>{tr("เงินสด :")}{" "}{formatNumberWithCommas(record.payment.cash)}
                </div>
              )}
              {record.payment.check && (
                <div>{tr("เช็ค :")}{" "}{formatNumberWithCommas(record.payment.check)}</div>
              )}
              {record.payment.transfer && (
                <div>{tr("โอน :")}{" "}{formatNumberWithCommas(record.payment.transfer)}
                </div>
              )}
              {record.payment.credit && (
                <div>{tr("เครดิต :")}{" "}{formatNumberWithCommas(record.payment.credit)}
                </div>
              )}
            </div>
          ) : (
            "-"
          )}
        </div>
      ),
    },
    // {
    //   title: "การชำระ",
    //   dataIndex: "paymentType",
    //   key: "paymentType",
    // },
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
      title: tr("แก้ไขโดย"),
      dataIndex: "userName",
      key: "userName",
    },
    {
      title: tr("กรอกคืนของ"),
      dataIndex: "return",
      key: "return",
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
