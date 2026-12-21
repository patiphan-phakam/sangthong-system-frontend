"use client";
// ชุดหน้าตาของระบบผู้แทน (สีแบรนด์ แสงทองเภสัช: เขียวเทอร์ควอยซ์ + ส้ม) — ใช้ร่วมทุกหน้าใน app/partner
import { ConfigProvider, Typography } from "antd";
import Link from "next/link";
import { CSSProperties, ReactNode } from "react";
import { Noto_Sans_Thai } from "next/font/google";

// ฟอนต์ของระบบผู้แทน (อ่านง่ายบนมือถือ ทั้งไทย/อังกฤษ)
const notoThai = Noto_Sans_Thai({ subsets: ["latin", "thai"], weight: ["400", "500", "600", "700"], display: "swap" });
export const REP_FONT = `${notoThai.style.fontFamily}, -apple-system, "Segoe UI", Tahoma, sans-serif`;

export const BRAND = { primary: "#0f7f6b", primaryDark: "#0a5f50", accent: "#f07c1e", bg: "#f3f6f5", ink: "#1f2d2a", muted: "#6b7c78" };

export function RepTheme({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      theme={{
        token: { fontFamily: REP_FONT, colorPrimary: BRAND.primary, colorLink: BRAND.primary, borderRadius: 10, colorBgLayout: BRAND.bg, fontSize: 14 },
        components: {
          Card: { borderRadiusLG: 14, paddingLG: 20 },
          Button: { borderRadius: 8, controlHeight: 36 },
          Segmented: { itemSelectedBg: "#fff" },
        },
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: REP_CSS }} />
      {children}
    </ConfigProvider>
  );
}

export function PageHeader({ title, subtitle, extra, icon }: { title: ReactNode; subtitle?: ReactNode; extra?: ReactNode; icon?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
      <div style={{ flex: 1, minWidth: 200 }}>
        <Typography.Title level={4} style={{ margin: 0, color: BRAND.ink, display: "flex", alignItems: "center", gap: 8 }}>
          {icon && <span style={{ color: BRAND.primary }}>{icon}</span>}
          {title}
        </Typography.Title>
        {subtitle && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{subtitle}</Typography.Text>}
      </div>
      {extra && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{extra}</div>}
    </div>
  );
}

// การ์ดขาวขอบมน ไม่มีเส้น — หัวการ์ดเป็นไอคอนในวงกลมสีอ่อน
export function Section({ title, icon, extra, children, style, bodyPad = 16 }: { title?: ReactNode; icon?: ReactNode; extra?: ReactNode; children: ReactNode; style?: CSSProperties; bodyPad?: number }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, boxShadow: "0 1px 2px rgba(16,40,35,.06), 0 4px 16px rgba(16,40,35,.04)", marginBottom: 16, ...style }}>
      {(title || extra) && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px 0", flexWrap: "wrap" }}>
          {icon && <span style={{ width: 30, height: 30, borderRadius: 8, background: "#e6f3f0", color: BRAND.primary, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{icon}</span>}
          <Typography.Text strong style={{ fontSize: 15, flex: 1, color: BRAND.ink }}>{title}</Typography.Text>
          {extra}
        </div>
      )}
      <div style={{ padding: bodyPad }}>{children}</div>
    </div>
  );
}

const TONES = {
  teal: { bg: "#e6f3f0", fg: BRAND.primary },
  orange: { bg: "#fff1e6", fg: "#d4630b" },
  red: { bg: "#fdecec", fg: "#c4302b" },
  blue: { bg: "#e8f1fd", fg: "#2563c9" },
  purple: { bg: "#f1ecfd", fg: "#6a3fc9" },
  gray: { bg: "#f0f2f1", fg: "#5d6b68" },
};
export type Tone = keyof typeof TONES;

// ตัวเลขสรุป กดแล้วไปหน้างาน — มีค่า + tone เตือน = ขอบสี
export function StatTile({ label, value, icon, tone = "teal", href, alert }: { label: string; value: ReactNode; icon: ReactNode; tone?: Tone; href?: string; alert?: boolean }) {
  const t = TONES[tone];
  const body = (
    <div
      style={{
        background: "#fff", borderRadius: 12, padding: "12px", height: "100%", display: "flex", gap: 10, alignItems: "center",
        border: `1px solid ${alert ? t.fg : "#e8eeec"}`, boxShadow: alert ? `0 0 0 3px ${t.bg}` : undefined, transition: "transform .15s, box-shadow .15s",
      }}
      className="rep-tile"
    >
      <span style={{ width: 36, height: 36, flex: "none", borderRadius: 10, background: t.bg, color: t.fg, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{icon}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.1, color: alert ? t.fg : BRAND.ink }}>{value}</div>
        <div style={{ fontSize: 12, color: BRAND.muted, lineHeight: 1.35 }}>{label}</div>
      </div>
    </div>
  );
  return href ? <Link href={href} style={{ display: "block", height: "100%" }}>{body}</Link> : body;
}

export function Pill({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  const t = TONES[tone];
  return <span style={{ display: "inline-block", padding: "1px 10px", borderRadius: 999, background: t.bg, color: t.fg, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>{children}</span>;
}

// รายการที่ต้องทำ (แถบสีด้านซ้าย)
export function TodoRow({ tone = "orange", title, detail, action }: { tone?: Tone; title: ReactNode; detail?: ReactNode; action?: ReactNode }) {
  const t = TONES[tone];
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 10, background: t.bg, borderLeft: `4px solid ${t.fg}`, marginBottom: 8, flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 180 }}>
        <div style={{ fontWeight: 600, color: BRAND.ink }}>{title}</div>
        {detail && <div style={{ fontSize: 12, color: BRAND.muted }}>{detail}</div>}
      </div>
      {action}
    </div>
  );
}

export const fileSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// สไตล์ทั่วไปของระบบผู้แทน (hover การ์ด, แถบเมนูล่างบนมือถือ)
export const REP_CSS = `
body{font-family:${REP_FONT};color:${BRAND.ink}}
.rep-nav a,.rep-tabbar a{text-decoration:none}
.rep-tile:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(16,40,35,.08)!important}
.rep-nav a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;color:${BRAND.ink};font-weight:500;margin-bottom:2px}
.rep-nav a:hover{background:#eef5f3}
.rep-nav a.on{background:${BRAND.primary};color:#fff}
.rep-tabbar a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:${BRAND.muted};padding:6px 0}
.rep-tabbar a.on{color:${BRAND.primary};font-weight:600}
.rep-tabbar .anticon{font-size:20px}
`;
