import { tr } from "@/app/lib/pif/i18n";
export type TypeDateFilter =
  | "toDay"
  | "yesTerDay"
  | "thisWeek"
  | "lastWeek"
  | "thisMouth"
  | "lastMonth"
  | "yearToDay"
  | "threedays";

export const optionsDateFilter = [
  { value: "toDay", label: tr("วันนี้") },
  { value: "yesTerDay", label: tr("เมื่อวาน") },
  { value: "threedays", label: tr("ก่อน-หลังวันนี้ 3 วัน") },
  { value: "thisWeek", label: tr("สัปดาห์นี้") },
  { value: "lastWeek", label: tr("สัปดาห์ที่แล้ว") },
  { value: "thisMouth", label: tr("เดือนนี้") },
  { value: "lastMonth", label: tr("เดือนที่แล้ว") },
  { value: "yearToDay", label: tr("ต้นปีถึงวันนี้") },
];

export const optionNumber = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
  { value: 6, label: "6" },
  { value: 7, label: "7" },
  { value: 8, label: "8" },
  { value: 9, label: "9" },
];
