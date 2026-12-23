// ส่วนกลางตารางขนส่ง (หน้า hr/transport, hr/my-transport)
import dayjs from "dayjs";

export const TIERS = ["near", "mid", "far"] as const;
export const TIER_LABEL: Record<string, string> = { near: "ใกล้", mid: "กลาง", far: "ไกล" };
export const TIER_COLOR: Record<string, string> = { near: "green", mid: "gold", far: "volcano" };
export const ROLE_LABEL: Record<string, string> = { driver: "คนขับ", helper: "เด็กรถ" };
export const WEEKDAYS = [
  { value: 1, label: "จ." },
  { value: 2, label: "อ." },
  { value: 3, label: "พ." },
  { value: 4, label: "พฤ." },
  { value: 5, label: "ศ." },
  { value: 6, label: "ส." },
  { value: 7, label: "อา." },
];
const WD = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
export const thDate = (d: string) => `${WD[dayjs(d).day()]} ${dayjs(d).format("DD/MM")}`;
