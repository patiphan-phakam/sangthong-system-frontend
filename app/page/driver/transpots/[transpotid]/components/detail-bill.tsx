import { Card } from "antd";
import React from "react";

const DetailBill: React.FC = (): React.ReactElement => {
  return (
    <div>
      <Card title={`รายละเอียดของสายขนส่ง`}>
        <div>{`คนเช็คโครง`}</div>
        <div>{`ชื่อสายขนส่ง`}</div>
        <div>{`คนอ่านโครง`}</div>
        <div>{`จำนวนชิ้น`}</div>
        <div>{`คนรับของ`}</div>
        <div>{`จำนวนลัง`}</div>
      </Card>
    </div>
  );
};

export default DetailBill;
