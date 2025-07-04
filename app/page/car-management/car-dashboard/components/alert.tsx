import { Alert } from "antd";
import React from "react";

const AlertPage = () => {
  return (
    <div>
      <Alert
        message="รถทะเบียน 1กข 1234 ครบกำหนดตรวจสภาพวันนี้"
        type="warning"
        className="mb-2"
      />
      <Alert
        message="รถทะเบียน 3งจ 9012 เกินกำหนดตรวจสภาพมาแล้ว 3 วัน"
        type="error"
      />
    </div>
  );
};

export default AlertPage;
