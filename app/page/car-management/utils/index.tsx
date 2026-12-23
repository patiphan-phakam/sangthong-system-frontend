import { tr } from "@/app/lib/pif/i18n";
import { Tag } from "antd";
import { ITypeDashboardCar } from "../car-dashboard/common";

export const validatesStatus = (record: ITypeDashboardCar) => {
  let color = "default";
  let text = tr("ปกติ");
  const nextCheck = record.nextCheck !== null ? Number(record.nextCheck) : null;
  const daysLeft = record.daysLeft !== null ? record.daysLeft : null;
  // ใกล้ถึงรอบ
  if (
    (nextCheck !== null && nextCheck > 0 && nextCheck <= 1000) ||
    (daysLeft !== null && daysLeft > 0 && daysLeft <= 1)
  ) {
    color = "gold";
    text = tr("ใกล้ถึงวันเช็คสภาพ");
  }
  // เกินกำหนด
  else if (
    (nextCheck !== null && nextCheck < 0) ||
    (daysLeft !== null && daysLeft < 0)
  ) {
    color = "red";
    text = tr("เลยกำหนดเช็คสภาพ");
  }

  return <Tag color={color}>{text}</Tag>;
};
