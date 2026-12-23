import { tr } from "@/app/lib/pif/i18n";
import { Button, ConfigProvider, Tag } from "antd";
import Link from "next/link";
import React from "react";

export interface props {
  updateStatus: (type: "START" | "COMPLETE") => void;
  trid: string;
  data: any;
}

const FormTranspotBill: React.FC<props> = ({
  updateStatus,
  trid,
  data,
}): React.ReactElement => {
  return (
    <>
      <div className="flex justify-between mx-5 mb-2">
        <div></div>
        <div className="flex gap-2 ">
          <Button
            type="default"
            onClick={() => updateStatus("START")}
            disabled={data.status === "START" || data.status === "COMPLETE"}
          >{tr("เริ่ม")}</Button>
          {/* <Button
            type="primary"
            onClick={() => updateStatus("STOP")}
            danger
            disabled={
              !data.status ||
              data.status === "COMPLETE" ||
              data.status === "STOP"
            }
          >{`หยุด`}</Button> */}
          <Button
            type="primary"
            onClick={() => updateStatus("COMPLETE")}
            disabled={
              !data.status ||
              data.status === "COMPLETE" ||
              data.status === "STOP"
            }
          >{tr("เสร็จสิ้น")}</Button>
          <Link href={`/page/driver/transpots/${trid}/detail`}>
            <ConfigProvider theme={{ token: { colorPrimary: "#1677FF" } }}>
              <Button type="primary">{tr("ดูข้อมูล")}</Button>
            </ConfigProvider>
          </Link>
        </div>
      </div>
    </>
  );
};
export default FormTranspotBill;
