"use client";
import "./globals.css";
import AuthProvider from "@/provider/AuthProvider";
import { ConfigProvider } from "antd";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { appTheme } from "@/config/theme";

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
    <html lang="th" className={plexThai.variable}>
      <ConfigProvider theme={appTheme(UI_FONT)}>
        <body style={{ margin: 0 }}>
          <AuthProvider>{children}</AuthProvider>
        </body>
      </ConfigProvider>
    </html>
  );
}
