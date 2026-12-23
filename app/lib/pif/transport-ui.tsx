// ส่วนกลางตารางขนส่ง (หน้า hr/transport, hr/my-transport)
import { tr } from "@/app/lib/pif/i18n";
import dayjs from "dayjs";

export const TIERS = ["near", "mid", "far"] as const;
export const TIER_LABEL: Record<string, string> = { near: tr("ใกล้"), mid: tr("กลาง"), far: tr("ไกล") };
export const TIER_COLOR: Record<string, string> = { near: "green", mid: "gold", far: "volcano" };
export const ROLE_LABEL: Record<string, string> = { driver: tr("คนขับ"), helper: tr("เด็กรถ") };
export const WEEKDAYS = [
  { value: 1, label: tr("จ.") },
  { value: 2, label: tr("อ.") },
  { value: 3, label: tr("พ.") },
  { value: 4, label: tr("พฤ.") },
  { value: 5, label: tr("ศ.") },
  { value: 6, label: tr("ส.") },
  { value: 7, label: tr("อา.") },
];
const WD = [tr("อา."), tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส.")];
export const thDate = (d: string) => `${WD[dayjs(d).day()]} ${dayjs(d).format("DD/MM")}`;
