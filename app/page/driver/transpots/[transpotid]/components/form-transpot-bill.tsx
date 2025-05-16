import { Button } from "antd";
import Link from "next/link";
import React from "react";

export interface props {
  updateStatus: (type: string) => void;
  trid: string;
  data: any;
}

const FormTranspotBill: React.FC<props> = ({
  updateStatus,
  trid,
  data,
}): React.ReactElement => {
  console.log(data.status);
  return (
    <>
      <div className="flex justify-end gap-2 mb-2">
        <Button
          type="default"
          onClick={() => updateStatus("START")}
          disabled={data.status === "START" || data.status === "COMPLETE"}
        >{`เริ่ม`}</Button>
        <Button
          type="primary"
          onClick={() => updateStatus("STOP")}
          danger
          disabled={data.status === "COMPLETE"}
        >{`หยุด`}</Button>
        <Button
          type="primary"
          onClick={() => updateStatus("COMPLETE")}
          disabled={data.status === "COMPLETE"}
        >{`เสร็จสิ้น`}</Button>
        <Link href={`/page/driver/transpots/${trid}/detail`}>
          <Button type="primary">{`ดูข้อมูล`}</Button>
        </Link>
      </div>
    </>
  );
};
export default FormTranspotBill;
