"use client";
// รายงานปิดกะ ขนาดกระดาษม้วน 80 มม. — ยอดแยกช่องทาง, เงินสดที่ควรมี, ยอดนับ/ส่วนต่าง, เงินเข้า-ออก
// เปิดจากหน้าขาย (หลังปิดกะ) / หน้าบิลขาย-กะ / รายงานตามกะ · อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ — ยังต้อง login
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { baht } from "@/app/lib/pif/pos";

export default function PosShiftReport() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: s, loading } = useLoad<any>(() => (api.ready ? api.sales.get(`/shifts/${id}`) : null), [api, id]);
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup") : null), [api]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!s || !setup.data) return;
    document.title = tr("รายงานกะ");
    const t = setTimeout(() => window.print(), 300);
    return () => clearTimeout(t);
  }, [s, setup.data]);
  if (!s || !setup.data) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading && !s ? tr("ไม่พบกะ") : tr("กำลังโหลด…")}</div>;
  const sh = s.shift;
  const term = (setup.data.terminals || []).find((t: any) => t.id === sh.terminalId);
  const br = (setup.data.branches || []).find((b: any) => b.id === sh.branchId) || {};
  const exp = sh.expected || null;
  const cnt = sh.counted || null;
  const keys = Array.from(new Set(["CASH", ...Object.keys(s.byMethod), ...Object.keys(exp || {})]));
  const name = (k: string) => (k === "CASH" ? tr("เงินสด") : s.byMethod[k]?.name || k);
  return (
    <div className="rc">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button></div>
      <div className="paper">
        <div className="c"><b>{br.legalName || br.name}</b></div>
        <div className="c title">{sh.status === "closed" ? tr("รายงานปิดกะ") : tr("รายงานกะ (ยังไม่ปิด)")}</div>
        <div className="row"><span>{tr("เครื่อง")}</span><span>{term ? `${term.code} ${term.name}` : "-"}</span></div>
        <div className="row"><span>{tr("เปิด")}</span><span>{dateTime(sh.openedAt)} {sh.openedBy}</span></div>
        {sh.closedAt && <div className="row"><span>{tr("ปิด")}</span><span>{dateTime(sh.closedAt)} {sh.closedBy}</span></div>}
        <div className="hr" />
        <div className="row"><span>{tr("จำนวนบิล")}</span><span>{s.bills}</span></div>
        <div className="row"><span>{tr("บิลยกเลิก")}</span><span>{s.voided}</span></div>
        <div className="row"><span>{tr("ส่วนลดท้ายบิล")}</span><span>{baht(s.discount)}</span></div>
        <div className="row"><span>VAT</span><span>{baht(s.vat)}</span></div>
        <div className="row big"><span>{tr("ยอดขายสุทธิ")}</span><span>{baht(s.total)}</span></div>
        {s.returns?.count > 0 && <>
          <div className="row"><span>{tr("รับคืน / คืนเงิน ({0} ใบ)", s.returns.count)}</span><span>−{baht(s.returns.total)}</span></div>
          <div className="row"><span>{tr("ยอดหลังหักคืน")}</span><span>{baht(s.total - s.returns.total)}</span></div>
        </>}
        <div className="hr" />
        <div><b>{tr("แยกช่องทางชำระ")}</b></div>
        {Object.entries(s.byMethod).map(([k, v]: any) => <div className="row" key={k}><span>{v.name} ({v.count}){v.refund ? ` ${tr("หักคืน {0}", baht(v.refund))}` : ""}</span><span>{baht(v.amount)}</span></div>)}
        {!Object.keys(s.byMethod).length && <div>-</div>}
        <div className="hr" />
        <div><b>{tr("เงินสดในลิ้นชัก")}</b></div>
        <div className="row"><span>{tr("เงินทอนตั้งต้น")}</span><span>{baht(s.cash.opening)}</span></div>
        <div className="row"><span>{tr("ขายเงินสด")}</span><span>{baht(s.cash.sales)}</span></div>
        {s.cash.refund > 0 && <div className="row"><span>{tr("คืนเงินสด (รับคืนสินค้า)")}</span><span>−{baht(s.cash.refund)}</span></div>}
        <div className="row"><span>{tr("เงินเข้า")}</span><span>{baht(s.cash.in)}</span></div>
        <div className="row"><span>{tr("เงินออก")}</span><span>{s.cash.out ? "−" : ""}{baht(s.cash.out)}</span></div>
        <div className="row"><b>{tr("เงินสดที่ควรมี")}</b><b>{baht(s.cash.expected)}</b></div>
        {(sh.cash || []).map((c: any) => <div className="small" key={c.id}>{c.kind === "in" ? "+" : "−"}{baht(c.amount)} {c.reason} ({c.by})</div>)}
        {exp && cnt && (
          <>
            <div className="hr" />
            <div><b>{tr("ยอดนับตอนปิดกะ")}</b></div>
            <div className="row small"><span>{tr("ช่องทาง")}</span><span>{tr("ระบบ / นับ / ต่าง")}</span></div>
            {keys.filter((k) => exp[k] !== undefined).map((k) => (
              <div className="row" key={k}><span>{name(k)}</span><span>{baht(exp[k])} / {baht(cnt[k])} / {baht((cnt[k] || 0) - (exp[k] || 0))}</span></div>
            ))}
            <div className="row big"><span>{tr("ส่วนต่างรวม")}</span><span>{baht(sh.diffTotal)}</span></div>
            {sh.note && <div className="small">{tr("หมายเหตุ")}: {sh.note}</div>}
          </>
        )}
        <div className="hr" />
        <div className="sign"><span>{tr("ผู้ส่งเงิน")} ............</span><span>{tr("ผู้รับเงิน")} ............</span></div>
        <div className="c small">{tr("พิมพ์ {0}", dateTime(new Date().toISOString()))}</div>
      </div>
    </div>
  );
}

const CSS = `
@page { size: 80mm auto; margin: 0; }
body { margin: 0; }
.rc { font-family: sans-serif; font-size: 12px; color: #000; }
.bar { padding: 8px; }
.paper { width: 72mm; padding: 4mm; }
.c { text-align: center; }
.title { font-weight: 700; margin: 4px 0 6px; font-size: 14px; }
.row { display: flex; justify-content: space-between; gap: 6px; }
.big { font-size: 14px; font-weight: 700; }
.small { font-size: 10px; }
.hr { border-top: 1px dashed #000; margin: 5px 0; }
.sign { display: flex; justify-content: space-between; margin: 18px 0 8px; font-size: 11px; }
@media print { .bar { display: none; } }
`;
