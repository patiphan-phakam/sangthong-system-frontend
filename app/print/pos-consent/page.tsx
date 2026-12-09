"use client";
// แบบฟอร์มขอความยินยอมเก็บข้อมูลสุขภาพ (A4) ให้ลูกค้าลงนาม — ข้อมูลมาทาง sessionStorage `pos.consent` (ไม่ใส่ชื่อลูกค้าใน URL)
import { tr } from "@/app/lib/pif/i18n";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { TERMINAL_KEY } from "@/app/lib/pif/pos";

export default function PosConsentForm() {
  const { status } = useSession();
  const api = usePif();
  const [d, setD] = useState<any>(null);
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup", { params: { terminalId: localStorage.getItem(TERMINAL_KEY) || undefined } }) : null), [api]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => { try { setD(JSON.parse(sessionStorage.getItem("pos.consent") || "null")); } catch { setD(null); } }, []);
  useEffect(() => {
    if (!d || !setup.data) return;
    document.title = tr("แบบขอความยินยอม");
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [d, setup.data]);
  if (!d) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("ไม่มีข้อมูล — เปิดจากหน้าข้อมูลสุขภาพของลูกค้า")}</div>;
  const t = (setup.data?.terminals || []).find((x: any) => x.id === localStorage.getItem(TERMINAL_KEY));
  const b = (setup.data?.branches || []).find((x: any) => x.id === t?.branchId) || setup.data?.branches?.[0] || {};
  return (
    <div className="cf">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button></div>
      <div className="page">
        <div className="c"><b>{b.legalName || b.name}</b></div>
        {b.address && <div className="c small">{b.address}</div>}
        <h2 className="c">{tr("หนังสือให้ความยินยอมเก็บและใช้ข้อมูลสุขภาพ")}</h2>
        <div className="c small">{tr("ฉบับที่ {0}", d.consent?.version)}</div>
        <p>{tr("ชื่อลูกค้า")} <span className="fill">{d.customer ? `${d.customer.name} (${d.customer.code})` : ""}</span></p>
        <div className="text">{d.consent?.text}</div>
        <p style={{ marginTop: 24 }}>☐ {tr("ยินยอม")} &nbsp;&nbsp;&nbsp; ☐ {tr("ไม่ยินยอม")}</p>
        <div className="sign">
          <div><div className="line" />{tr("ลงชื่อลูกค้า")}<div className="small">{tr("วันที่")} ......../......../........</div></div>
          <div><div className="line" />{tr("ลงชื่อพนักงาน/เภสัชกร")}<div className="small">{tr("วันที่")} ......../......../........</div></div>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.cf { font-family: sans-serif; font-size: 14px; color: #000; }
.cf .bar { padding: 8px; }
.cf .page { width: 180mm; margin: 0 auto; padding: 10mm 0; }
.cf .c { text-align: center; }
.cf .small { font-size: 12px; }
.cf h2 { margin: 16px 0 4px; font-size: 18px; }
.cf .fill { display: inline-block; min-width: 110mm; border-bottom: 1px dotted #000; }
.cf .text { white-space: pre-wrap; line-height: 1.8; margin-top: 12px; }
.cf .sign { display: flex; justify-content: space-between; margin-top: 40px; text-align: center; }
.cf .sign > div { width: 75mm; }
.cf .line { border-bottom: 1px dotted #000; height: 28px; margin-bottom: 4px; }
@media print { .cf .bar { display: none; } @page { size: A4; margin: 15mm; } body { margin: 0; } }
`;
