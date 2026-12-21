"use client";
// โครงหน้าระบบผู้แทน (ไม่ใช้ login ของพนักงาน) — ใช้ได้ทั้งมือถือและคอม: แถบบน + เมนู, เนื้อหากว้างสุด 1100px
import { LangSwitch } from "@/app/lib/pif/lang-switch";
import { tr } from "@/app/lib/pif/i18n";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { CalendarOutlined, HomeOutlined, LogoutOutlined, UserOutlined } from "@ant-design/icons";
import { Button, Grid, Space, Spin, Typography } from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";

export type RepMe = { username: string; displayName: string; nickname?: string; phone?: string; lineId?: string; email?: string; territory?: string; reps: { repId: string; repName: string; supplierId: string; supplierName: string; departmentId: string; departmentName: string }[] };
const MeCtx = createContext<{ me: RepMe | null; reload: () => void }>({ me: null, reload: () => undefined });
export const useRepMe = () => useContext(MeCtx);

export const SHOP_NAME = "คลังยาแสงทองเภสัช";

// หน้าที่ไม่ต้องล็อกอิน
export function PartnerPlain({ children }: { children: ReactNode }) {
  return (
    <div style={{ background: "#f0f2f5", minHeight: "100vh", colorScheme: "light", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "right", marginBottom: 8 }}><LangSwitch /></div>
        {children}
      </div>
    </div>
  );
}

export function PartnerShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const screens = Grid.useBreakpoint();
  const [me, setMe] = useState<RepMe | null>(null);
  const reload = useCallback(() => {
    partnerApi.get("/me").then((r) => setMe(r.data)).catch((e) => {
      if (e?.response?.status === 401) router.replace(`/partner/login?next=${encodeURIComponent(path || "/partner")}`);
    });
  }, [router, path]);
  useEffect(reload, [reload]);
  const logout = async () => {
    await partnerApi.post("/logout").catch(() => undefined);
    router.replace("/partner/login");
  };
  if (!me) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  const nav = [
    { href: "/partner", icon: <HomeOutlined />, label: tr("หน้าแรก") },
    { href: "/partner/appointments", icon: <CalendarOutlined />, label: tr("นัดหมาย") },
    { href: "/partner/profile", icon: <UserOutlined />, label: tr("ข้อมูลของฉัน") },
  ];
  return (
    <MeCtx.Provider value={{ me, reload }}>
      <div style={{ background: "#f0f2f5", minHeight: "100vh", colorScheme: "light" }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #e8e8e8", position: "sticky", top: 0, zIndex: 10 }}>
          <div style={{ maxWidth: 1100, margin: "0 auto", padding: "8px 16px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Link href="/partner" style={{ color: "inherit" }}>
              <Typography.Text strong style={{ fontSize: 16 }}>{tr("ระบบผู้แทน")}</Typography.Text>
              {screens.sm && <Typography.Text type="secondary"> · {SHOP_NAME}</Typography.Text>}
            </Link>
            <div style={{ flex: 1 }} />
            <Space size={4} wrap>
              {nav.map((n) => (
                <Link key={n.href} href={n.href}>
                  <Button type={path === n.href ? "primary" : "text"} size="small" icon={n.icon}>{screens.sm ? n.label : null}</Button>
                </Link>
              ))}
              <LangSwitch />
              <Button size="small" icon={<LogoutOutlined />} onClick={logout}>{screens.sm ? tr("ออก") : null}</Button>
            </Space>
          </div>
        </div>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: screens.sm ? 16 : 8 }}>
          <Typography.Text type="secondary" style={{ display: "block", marginBottom: 8 }}>{tr("สวัสดี")} {me.nickname || me.displayName}</Typography.Text>
          {children}
        </div>
      </div>
    </MeCtx.Provider>
  );
}
