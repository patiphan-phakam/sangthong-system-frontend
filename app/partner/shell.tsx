"use client";
// โครงหน้าระบบผู้แทน (ไม่ใช้ login ของพนักงาน) — คอม: เมนูซ้าย · มือถือ: แถบบน + แถบเมนูล่าง (5 ปุ่ม, "เพิ่มเติม" เปิดลิ้นชัก)
import { LangSwitch } from "@/app/lib/pif/lang-switch";
import { tr } from "@/app/lib/pif/i18n";
import { partnerApi } from "@/app/lib/pif/rep-api";
import {
  AppstoreOutlined, CalendarOutlined, ExperimentOutlined, FileProtectOutlined, HomeOutlined, LogoutOutlined, MenuOutlined, ShoppingCartOutlined, UserOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Drawer, Grid, Spin } from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { BRAND, RepTheme } from "./ui";

export type RepMe = { username: string; displayName: string; nickname?: string; phone?: string; lineId?: string; email?: string; territory?: string; reps: { repId: string; repName: string; supplierId: string; supplierName: string; departmentId: string; departmentName: string }[] };
const MeCtx = createContext<{ me: RepMe | null; reload: () => void }>({ me: null, reload: () => undefined });
export const useRepMe = () => useContext(MeCtx);

export const SHOP_NAME = tr("คลังยาแสงทองเภสัช");

const Logo = ({ h = 36 }: { h?: number }) => <img src="/sangthong.png" alt={SHOP_NAME} style={{ height: h, width: "auto", display: "block" }} />;

// หน้าที่ไม่ต้องล็อกอิน (เข้าสู่ระบบ / ตั้งรหัสผ่าน): รูปพื้นหลังแบรนด์ + การ์ดกลางจอ
export function PartnerPlain({ children }: { children: ReactNode }) {
  return (
    <RepTheme>
      <div
        style={{
          minHeight: "100vh", colorScheme: "light", display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
          background: `linear-gradient(135deg, rgba(10,95,80,.88), rgba(15,127,107,.72) 55%, rgba(240,124,30,.55)), url(/sangthong_bg_signin.jpg) center/cover`,
        }}
      >
        <div style={{ width: "100%", maxWidth: 420 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ background: "#fff", borderRadius: 12, padding: "6px 12px" }}><Logo h={40} /></div>
            <div style={{ background: "rgba(255,255,255,.9)", borderRadius: 8, padding: 2 }}><LangSwitch /></div>
          </div>
          <div style={{ background: "#fff", borderRadius: 16, boxShadow: "0 20px 50px rgba(0,0,0,.25)", padding: 24 }}>{children}</div>
          <div style={{ color: "rgba(255,255,255,.85)", textAlign: "center", fontSize: 12, marginTop: 14 }}>{tr("ระบบผู้แทน")} · {SHOP_NAME}</div>
        </div>
      </div>
    </RepTheme>
  );
}

const NAV = [
  { href: "/partner", icon: <HomeOutlined />, label: tr("หน้าแรก"), tab: true },
  { href: "/partner/work", icon: <ShoppingCartOutlined />, label: tr("งาน PO / ดีล"), tab: true },
  { href: "/partner/appointments", icon: <CalendarOutlined />, label: tr("นัดหมาย"), tab: true },
  { href: "/partner/products", icon: <ExperimentOutlined />, label: tr("เสนอสินค้าใหม่"), tab: true },
  { href: "/partner/documents", icon: <FileProtectOutlined />, label: tr("เอกสาร / สัญญา") },
  { href: "/partner/profile", icon: <UserOutlined />, label: tr("ข้อมูลของฉัน") },
];
const active = (path: string, href: string) => (href === "/partner" ? path === href : path === href || path.startsWith(href + "/"));

export function PartnerShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname() || "/partner";
  const screens = Grid.useBreakpoint();
  const desktop = !!screens.lg;
  const [me, setMe] = useState<RepMe | null>(null);
  const [more, setMore] = useState(false);
  const reload = useCallback(() => {
    partnerApi.get("/me").then((r) => setMe(r.data)).catch((e) => {
      if (e?.response?.status === 401) router.replace(`/partner/login?next=${encodeURIComponent(path)}`);
    });
  }, [router, path]);
  useEffect(reload, [reload]);
  useEffect(() => setMore(false), [path]);
  const logout = async () => {
    await partnerApi.post("/logout").catch(() => undefined);
    router.replace("/partner/login");
  };
  if (!me) return <RepTheme><Spin size="large" style={{ display: "block", margin: "120px auto" }} /></RepTheme>;
  const name = me.nickname || me.displayName;
  const avatar = <Avatar style={{ background: BRAND.accent, flex: "none" }}>{name.slice(0, 1)}</Avatar>;
  const navLinks = (
    <nav className="rep-nav">
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} className={active(path, n.href) ? "on" : ""}>{n.icon}{tr(n.label)}</Link>
      ))}
    </nav>
  );
  return (
    <RepTheme>
      <MeCtx.Provider value={{ me, reload }}>
        <div style={{ background: BRAND.bg, minHeight: "100vh", colorScheme: "light", display: "flex" }}>
          {desktop && (
            <aside style={{ width: 240, flex: "none", background: "#fff", borderRight: "1px solid #e6ecea", position: "sticky", top: 0, height: "100vh", display: "flex", flexDirection: "column", padding: 16 }}>
              <Link href="/partner" style={{ display: "block", marginBottom: 6 }}><Logo h={46} /></Link>
              <div style={{ fontSize: 12, color: BRAND.muted, marginBottom: 18, paddingLeft: 2 }}>{tr("ระบบผู้แทน")}</div>
              {navLinks}
              <div style={{ flex: 1 }} />
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, borderRadius: 12, background: BRAND.bg }}>
                {avatar}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
                  <div style={{ fontSize: 12, color: BRAND.muted }}>{me.username}</div>
                </div>
                <Button type="text" size="small" icon={<LogoutOutlined />} onClick={logout} title={tr("ออกจากระบบ")} />
              </div>
              <div style={{ marginTop: 10 }}><LangSwitch /></div>
            </aside>
          )}
          <div style={{ flex: 1, minWidth: 0, paddingBottom: desktop ? 0 : 72 }}>
            {!desktop && (
              <header style={{ position: "sticky", top: 0, zIndex: 20, background: "rgba(255,255,255,.96)", backdropFilter: "blur(6px)", borderBottom: "1px solid #e6ecea", padding: "8px 12px", display: "flex", alignItems: "center", gap: 8 }}>
                <Link href="/partner"><Logo h={32} /></Link>
                <div style={{ flex: 1 }} />
                <LangSwitch />
                <Button type="text" icon={<MenuOutlined />} onClick={() => setMore(true)} aria-label={tr("เมนู")} />
              </header>
            )}
            <main style={{ maxWidth: 1180, margin: "0 auto", padding: desktop ? "24px 28px" : "12px 12px" }}>{children}</main>
          </div>
        </div>
        {!desktop && (
          <>
            <div className="rep-tabbar" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 20, background: "#fff", borderTop: "1px solid #e6ecea", display: "flex", paddingBottom: "env(safe-area-inset-bottom)" }}>
              {NAV.filter((n) => n.tab).map((n) => (
                <Link key={n.href} href={n.href} className={active(path, n.href) ? "on" : ""}>{n.icon}<span>{tr(n.label).replace(tr(" / ดีล"), "")}</span></Link>
              ))}
              <a href="#" onClick={(e) => { e.preventDefault(); setMore(true); }} className={NAV.some((n) => !n.tab && active(path, n.href)) ? "on" : ""}><AppstoreOutlined /><span>{tr("เพิ่มเติม")}</span></a>
            </div>
            <Drawer open={more} onClose={() => setMore(false)} placement="right" width={280} title={<div style={{ display: "flex", alignItems: "center", gap: 10 }}>{avatar}<div><div>{name}</div><div style={{ fontSize: 12, color: BRAND.muted, fontWeight: 400 }}>{me.username}</div></div></div>}>
              {navLinks}
              <Button block icon={<LogoutOutlined />} onClick={logout} style={{ marginTop: 16 }}>{tr("ออกจากระบบ")}</Button>
            </Drawer>
          </>
        )}
      </MeCtx.Provider>
    </RepTheme>
  );
}
