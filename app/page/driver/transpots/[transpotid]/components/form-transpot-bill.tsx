import { Button } from "antd";
import Link from "next/link";
import React from "react";

export interface props {
  updateStatus: (type: string) => void;
  trid: string;
}

const FormTranspotBill: React.FC<props> = ({
  updateStatus,
  trid,
}): React.ReactElement => {
  return (
    <>
      <div className="flex justify-end gap-2 mb-2">
        <Button
          type="default"
          onClick={() => updateStatus("START")}
        >{`เริ่ม`}</Button>
        <Button
          type="primary"
          onClick={() => updateStatus("STOP")}
          danger
        >{`หยุด`}</Button>
        <Button
          type="primary"
          onClick={() => updateStatus("COMPLETE")}
        >{`เสร็จสิ้น`}</Button>
        <Link href={`/page/driver/transpots/${trid}`}>
          <Button type="primary">{`ดูข้อมูล`}</Button>
        </Link>
      </div>
    </>
  );
};
export default FormTranspotBill;
