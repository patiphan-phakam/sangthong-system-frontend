import { tr } from "@/app/lib/pif/i18n";
import { TDriverDetail } from "@/app/page/driver/common";
import { formatNumberWithCommas } from "@/utils";
import {
  Button,
  Card,
  ConfigProvider,
  Divider,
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
  // onShowSignature: (driverDetail: TDriverDetail) => void;
}
const DriverDetailList: React.FC<props> = ({
  trId,
  driverDetails,
  onActionDriverDetaill,
  onShowModalImage,
  // onShowSignature,
}): React.ReactElement => {
  const gotoMap = (latitude: string, longitude: string) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    window.open(url, "_blank");
  };

  return (
    <div>
      <ConfigProvider>
        {/* <Card styles={{ body: { padding: "10px" } }}> */}
        {driverDetails.map((record, index) => (
          <Card styles={{ body: { padding: 5 } }} style={{ marginBottom: 10 }}>
            <div>
              <div className=" flex justify-between mb-2">
                <div className=" col-span-2 text-lg">
                  {record.cusIdMembersoft}:{record.storeName}
                </div>

                <div>
                  {record.status === "COMPLETE" ? (
                    <Tag color="green">{tr("เสร็จแล้ว")}</Tag>
                  ) : (
                    <Tag>{tr("รอดำเนินการ")}</Tag>
                  )}
                </div>
              </div>
              <div className=" grid sm:grid-cols-3 md:grid-cols-6  gap-y-3 md:gap-x-10 ">
                <div>
                  <div className=" font-bold">{tr("แก้ไขโดย")}</div>
                  {record.username || "-"}
                </div>
                <Button
                  style={{ borderRadius: 0 }}
                  size="small"
                  type="primary"
                  ghost
                  onClick={() =>
                    onShowModalImage(
                      record?.frameId || "",
                      record.cusIdMembersoft,
                      "check"
                    )
                  }
                >{tr("รูปเช็ค")}</Button>
                <Button
                  style={{ borderRadius: 0 }}
                  size="small"
                  type="primary"
                  ghost
                  onClick={() =>
                    onShowModalImage(
                      record?.frameId || "",
                      record.cusIdMembersoft,
                      "pack"
                    )
                  }
                >{tr("รูปลัง")}</Button>
                <div></div>
                <Button
                  style={{ borderRadius: 0 }}
                  size="small"
                  type="primary"
                  ghost
                  onClick={() => onActionDriverDetaill(record)}
                >{tr("รายละเอียด")}</Button>
                {/* <Button
                  style={{ borderRadius: 0 }}
                  size="small"
                  type="primary"
                  ghost
                  onClick={() => onShowSignature(record)}
                >
                  ลายเซ็นต์
                </Button> */}
                {record.latitude && record.longitude ? (
                  <Button
                    style={{ borderRadius: 0 }}
                    size="small"
                    type="primary"
                    ghost
                    onClick={() =>
                      gotoMap(String(record.latitude), String(record.longitude))
                    }
                  >{tr("แผนที่")}</Button>
                ) : (
                  <Button
                    style={{ borderRadius: 0 }}
                    size="small"
                    type="primary"
                    ghost
                  >{tr("ไม่มีแผนที่")}</Button>
                )}
                <div>
                  <div className=" font-bold">{tr("จำนวนลัง")}{" "}</div>
                  {formatNumberWithCommas(Number(record.numberCrates))}
                </div>
                <div>
                  <div className=" font-bold">{tr("ราคารวม")}{" "}</div>
                  {formatNumberWithCommas(Number(record.billPrice))}
                </div>
                <div>
                  <div className=" font-bold">{tr("จำนวนเงินที่ชำระ")}</div>
                  {record.payment ? (
                    <div>
                      {record.payment.cash && (
                        <div>{tr("เงินสด :")}{" "}{formatNumberWithCommas(record.payment.cash)}
                        </div>
                      )}
                      {record.payment.check && (
                        <div>{tr("เช็ค :")}{" "}{formatNumberWithCommas(record.payment.check)}
                        </div>
                      )}
                      {record.payment.transfer && (
                        <div>{tr("โอน :")}{" "}
                          {formatNumberWithCommas(record.payment.transfer)}
                        </div>
                      )}
                      {record.payment.credit && (
                        <div>{tr("เครดิต :")}{" "}
                          {formatNumberWithCommas(record.payment.credit)}
                        </div>
                      )}
                    </div>
                  ) : (
                    "-"
                  )}
                </div>
                <div className=" col-span-3">
                  <div className=" font-bold">{tr("คืนของ")}</div>
                  {record.return || "-"}
                </div>
                <div className=" col-span-3 text-red-600">
                  <div className=" font-bold ">{tr("หมายเหตุ")}</div>
                  {record.frameRemark || "-"}
                </div>
              </div>
            </div>
          </Card>
        ))}
        {/* </Card> */}
      </ConfigProvider>
    </div>
  );
};

export default DriverDetailList;
