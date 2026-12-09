"use client";
// พิมพ์ฉลากยา — ข้อมูลจากหน้าขาย (sessionStorage "pos.labels": บิลปัจจุบัน หรือ {saleId} = บิลที่ชำระแล้ว)
// ขนาดหน้ากระดาษ = ขนาดฉลากของแบบที่เลือก (1 ฉลาก/หน้า) · อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ — ยังต้อง login
import { tr } from "@/app/lib/pif/i18n";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { LabelPayload, LabelView } from "@/app/lib/pif/pos-pharmacy";

export default function PosLabels() {
  const { status } = useSession();
  const api = usePif();
  const [src, setSrc] = useState<any>(undefined); // undefined = ยังไม่อ่าน (อ่าน sessionStorage หลัง mount)
  const [payload, setPayload] = useState<LabelPayload | null>(null);
  useEffect(() => {
    let v: any = null;
    try { v = JSON.parse(sessionStorage.getItem("pos.labels") || "null"); } catch { /* ข้อมูลเสีย */ }
    setSrc(v);
    if (v && !v.saleId) setPayload(v);
  }, []);
  const tpls = useLoad<any[]>(() => (api.ready ? api.sales.get("/label-templates") : null), [api]);
  const [tplId, setTplId] = useState<string>("");
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => { if (api.ready && src?.saleId) api.sales.get(`/sales/${src.saleId}/labels`).then((r: any) => setPayload(r.data)).catch(() => setPayload({ shop: "", items: [] })); }, [api, src]);
  const tpl = (tpls.data || []).find((t) => t.id === tplId) || (tpls.data || [])[0];
  const ready = !!(tpl && payload);
  useEffect(() => {
    if (!ready || !payload!.items.length) return;
    document.title = tr("ฉลากยา {0}", payload!.docNo || "");
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [ready, tplId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (src === null) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("ไม่มีข้อมูลฉลาก — เปิดจากหน้าขาย")}</div>;
  if (!ready) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("กำลังโหลด…")}</div>;
  return (
    <div>
      <style>{`@page { size: ${Number(tpl.widthMm)}mm ${Number(tpl.heightMm)}mm; margin: 0; } @media print { .bar { display: none } body { margin: 0 } } .bar { padding: 8px; font-family: sans-serif; } .sheet { display: flex; flex-direction: column; gap: 6px; padding: 8px; } @media print { .sheet { padding: 0; gap: 0 } } @media screen { .pos-label { border: 1px dashed #bbb } }`}</style>
      <div className="bar">
        <button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button>{" "}
        <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button>{" "}
        <select value={tpl.id} onChange={(e) => setTplId(e.target.value)}>{(tpls.data || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>{" "}
        <span>{tr("{0} ฉลาก", payload!.items.length)}</span>
      </div>
      {!payload!.items.length && <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("ไม่มีรายการที่เป็นยา")}</div>}
      <div className="sheet">{payload!.items.map((it, i) => <LabelView key={i} tpl={tpl} payload={payload!} item={it} />)}</div>
    </div>
  );
}
