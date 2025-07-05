import { Alert } from "antd";
import React from "react";
import { ITypeDashboardCar } from "../common";

export interface props {
  data: ITypeDashboardCar[];
}

const AlertPage: React.FC<props> = ({ data }): React.ReactElement => {
  return (
    <div>
      {(() => {
        const alerts = data
          .filter((e) => e.daysLeft || e.nextCheck)
          .map((values) => {
            let color: "warning" | "error" | undefined;
            let text = "";

            const nextCheck =
              values.nextCheck !== null ? Number(values.nextCheck) : null;
            const daysLeft = values.daysLeft !== null ? values.daysLeft : null;

            // ใกล้ถึงรอบ
            if (
              (nextCheck !== null && nextCheck > 0 && nextCheck <= 1000) ||
              (daysLeft !== null && daysLeft > 0 && daysLeft <= 1)
            ) {
              color = "warning";
              text = "ใกล้ถึงวันเช็คสภาพ";
            }
            // เกินกำหนด
            else if (
              (nextCheck !== null && nextCheck < 0) ||
              (daysLeft !== null && daysLeft < 0)
            ) {
              color = "error";
              text = "เลยกำหนดเช็คสภาพ";
            } else {
              return null;
            }

            return (
              <Alert
                key={values.carRegistration}
                message={`รถทะเบียน ${values.carRegistration} ${text}`}
                type={color}
                className="mb-2"
              />
            );
          })
          .filter(Boolean); // ลบ null ออก

        return alerts.length > 0 ? (
          alerts
        ) : (
          <Alert message="ไม่มีข้อมูล" type="info" />
        );
      })()}
    </div>
  );
};

export default AlertPage;
