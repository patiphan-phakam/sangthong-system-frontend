// แนวกลาง UI ของหน้าหลังบ้าน (/page/*) — สี ระยะ ตัวอักษร ใช้ร่วมกับ antd theme (ดู docs/ui-guidelines.md)
// สีในหน้าใหม่ให้ดึงจาก UI ที่นี่ ไม่พิมพ์ hex เอง (หน้าผู้แทน /partner มีธีมของตัวเองที่ app/partner/ui.tsx)
import type { ThemeConfig } from "antd";

export const UI = {
  primary: "#00a191", // สีหลักแบรนด์ (หัวเว็บ ปุ่มหลัก)
  primaryDark: "#007f73", // ลิงก์ / ตัวเลขยอดสำคัญ (เข้มพอให้อ่านบนพื้นขาว)
  primarySoft: "#e6f6f4", // พื้นแถว/การ์ดที่ถูกเลือก
  danger: "#cf1322", // ผิด / ค้าง / ลบ เท่านั้น
  warning: "#d46b08", // เตือน ต้องดู
  success: "#389e0d", // สำเร็จ / ผ่าน
  text: "#1f2a28",
  textSecondary: "#595959", // ข้อความรอง (แทน #8c8c8c ที่จางเกินไปสำหรับตัวเล็ก)
  border: "#d9dedd",
  bgLayout: "#eef1f0", // พื้นหลังหน้า
} as const;

// ระยะ: ใช้ชุด 4 / 8 / 12 / 16 / 24 เท่านั้น
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const appTheme = (fontFamily: string): ThemeConfig => ({
  token: {
    fontFamily,
    fontSize: 14,
    lineHeight: 1.6, // สระบน/ล่าง + วรรณยุกต์ไทยไม่ชนบรรทัดข้างเคียง
    colorPrimary: UI.primary,
    colorLink: UI.primaryDark,
    colorError: UI.danger,
    colorWarning: UI.warning,
    colorSuccess: UI.success,
    colorText: UI.text,
    colorTextSecondary: UI.textSecondary,
    colorBorder: UI.border,
    colorBgLayout: UI.bgLayout,
    borderRadius: 6,
  },
  components: {
    Layout: { colorBgLayout: UI.bgLayout, headerHeight: 56, headerPadding: 0 },
    Menu: { itemSelectedBg: UI.primarySoft, itemSelectedColor: UI.primaryDark, itemHeight: 38, subMenuItemBg: "#fff" },
    Table: { headerBg: "#f4f6f6", rowSelectedBg: UI.primarySoft, rowSelectedHoverBg: "#d7efec" },
  },
});
