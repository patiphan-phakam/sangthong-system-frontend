"use client";
// ปุ่มสลับภาษา ไทย / EN
import { Segmented } from "antd";
import { getLang, setLang, type Lang } from "./i18n";

export function LangSwitch({ size = "small" }: { size?: "small" | "middle" }) {
  return <Segmented size={size} value={getLang()} onChange={(v) => setLang(v as Lang)} options={[{ value: "th", label: "ไทย" }, { value: "en", label: "EN" }]} />;
}
