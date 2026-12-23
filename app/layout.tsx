"use client";
import "./globals.css";
import AuthProvider from "@/provider/AuthProvider";
import { ConfigProvider } from "antd";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { appTheme } from "@/config/theme";
import { getLang } from "@/app/lib/pif/i18n";
import thTH from "antd/locale/th_TH";
import enUS from "antd/locale/en_US";
import dayjs from "dayjs";
import "dayjs/locale/th";

// ข้อความในตัว antd (ตารางว่าง, ตัวแบ่งหน้า, ปฏิทิน, ปุ่ม OK/Cancel ของหน้าต่างยืนยัน) ตามภาษาที่เลือก
const LANG = getLang();
dayjs.locale(LANG === "en" ? "en" : "th");
const ANTD_LOCALE = LANG === "en" ? enUS : thTH;

// ฟอนต์หลักของระบบ (ไทย + อังกฤษ) — 400 เนื้อหา / 600 หัวข้อ-ตัวเลขสำคัญ
const plexThai = IBM_Plex_Sans_Thai({
  subsets: ["latin", "thai"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-ui",
});
const UI_FONT = `${plexThai.style.fontFamily}, -apple-system, "Segoe UI", Tahoma, sans-serif`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={LANG} className={plexThai.variable}>
      <ConfigProvider theme={appTheme(UI_FONT)} locale={ANTD_LOCALE}>
        <body style={{ margin: 0 }}>
          <AuthProvider>{children}</AuthProvider>
        </body>
      </ConfigProvider>
    </html>
  );
}
