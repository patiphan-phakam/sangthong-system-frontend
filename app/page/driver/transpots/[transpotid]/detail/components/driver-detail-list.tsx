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
                    <Tag color="green">Complete</Tag>
                  ) : (
                    <Tag>Waiting</Tag>
                  )}
                </div>
              </div>
              <div className=" grid sm:grid-cols-3 md:grid-cols-6  gap-y-3 md:gap-x-10 ">
                <div>
                  <div className=" font-bold">Update By</div>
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
                >
                  รูปเช็ค
                </Button>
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
                >
                  รูปลัง
                </Button>
                <div></div>
                <Button
                  style={{ borderRadius: 0 }}
                  size="small"
                  type="primary"
                  ghost
                  onClick={() => onActionDriverDetaill(record)}
                >
                  รายละเอียด
                </Button>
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
                  >
                    แผนที่
                  </Button>
                ) : (
                  <Button
                    style={{ borderRadius: 0 }}
                    size="small"
                    type="primary"
                    ghost
                  >
                    ไม่มีแผนที่
                  </Button>
                )}
                <div>
                  <div className=" font-bold">จำนวนลัง </div>
                  {formatNumberWithCommas(Number(record.numberCrates))}
                </div>
                <div>
                  <div className=" font-bold">ราคารวม </div>
                  {formatNumberWithCommas(Number(record.billPrice))}
                </div>
                <div>
                  <div className=" font-bold">จำนวนเงินที่ชำระ</div>
                  {record.payment ? (
                    <div>
                      {record.payment.cash && (
                        <div>
                          เงินสด : {formatNumberWithCommas(record.payment.cash)}
                        </div>
                      )}
                      {record.payment.check && (
                        <div>
                          เช็ค : {formatNumberWithCommas(record.payment.check)}
                        </div>
                      )}
                      {record.payment.transfer && (
                        <div>
                          โอน :{" "}
                          {formatNumberWithCommas(record.payment.transfer)}
                        </div>
                      )}
                      {record.payment.credit && (
                        <div>
                          เครดิต :{" "}
                          {formatNumberWithCommas(record.payment.credit)}
                        </div>
                      )}
                    </div>
                  ) : (
                    "-"
                  )}
                </div>
                <div className=" col-span-3">
                  <div className=" font-bold">คืนของ</div>
                  {record.return || "-"}
                </div>
                <div className=" col-span-3 text-red-600">
                  <div className=" font-bold ">หมายเหตุ</div>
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
