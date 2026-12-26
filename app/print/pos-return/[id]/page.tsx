"use client";
// ใบรับคืนสินค้า / ใบลดหนี้ ขนาดกระดาษม้วน 80 มม. (ชุดเลขที่เดียวกับใบยกเลิก) — อ้างบิลเดิม รายการที่คืน ยอดคืนเงิน
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { baht, VAT_MODE } from "@/app/lib/pif/pos";

export default function PosReturnPrint() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: r, loading } = useLoad<any>(() => (api.ready ? api.sales.get(`/sale-returns/${id}`) : null), [api, id]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!r) return;
    document.title = r.docNo;
    const t = setTimeout(() => window.print(), 300);
    return () => clearTimeout(t);
  }, [r]);
  if (!r) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบใบรับคืน") : tr("กำลังโหลด…")}</div>;
  const b = r.terminal?.branch || {};
  const vatMode = r.sale?.vatMode;
  return (
    <div className="rc">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button></div>
      <div className="paper">
        <div className="c"><b>{b.legalName || b.name}</b></div>
        {b.address && <div className="c">{b.address}</div>}
        {b.taxId && <div className="c">{tr("เลขประจำตัวผู้เสียภาษี")} {b.taxId}{b.branchNo ? ` ${b.branchNo === "00000" ? tr("สำนักงานใหญ่") : tr("สาขา {0}", b.branchNo)}` : ""}</div>}
        <div className="c title">{vatMode === "none" ? tr("ใบรับคืนสินค้า") : tr("ใบลดหนี้ / ใบรับคืนสินค้า")}</div>
        {r.voided && <div className="c title">*** {tr("ยกเลิกแล้ว")} ***<div style={{ fontSize: 12, fontWeight: "normal" }}>{dateTime(r.voided.voidedAt)} · {r.voided.voidedBy} — {r.voided.reason}</div></div>}
        <div className="row"><span>{tr("เลขที่")} {r.docNo}</span><span>{r.terminal?.code}</span></div>
        <div className="row"><span>{dateTime(r.createdAt)}</span><span>{tr("พนักงาน")} {r.createdBy}</span></div>
        <div>{tr("อ้างอิงบิล")} {r.saleDocNo} ({dateTime(r.sale?.paidAt)})</div>
        {r.sale?.customerName && <div>{tr("ลูกค้า")} {r.sale.customerCode ? `${r.sale.customerCode} ` : ""}{r.sale.customerName}</div>}
        <div>{tr("เหตุผล")}: {r.reason}</div>
        <hr />
        {r.lines.map((l: any) => (
          <div key={l.id}>
            <div>{l.productCode ? <span className="code">{l.productCode} </span> : null}{l.name}</div>
            <div className="row"><span>&nbsp;&nbsp;{Number(l.qty)} {l.unitName} × {baht(l.netPrice)}{Number(l.vatRate) === 0 && vatMode !== "none" ? " (E)" : ""}{!l.restock ? ` · ${tr("พักตรวจ")}` : ""}</span><span>{baht(l.lineTotal)}</span></div>
          </div>
        ))}
        <hr />
        <div className="row"><span>{tr("รวม {0} รายการ", r.lines.length)}</span><span>{baht(r.itemsTotal)}</span></div>
        {Number(r.discount) > 0 && <div className="row"><span>{tr("หักส่วนลดตามสัดส่วน")}</span><span>-{baht(r.discount)}</span></div>}
        {vatMode !== "none" && <>
          <div className="row"><span>{tr("มูลค่าก่อน VAT")} ({VAT_MODE[vatMode]})</span><span>{baht(r.beforeVat)}</span></div>
          <div className="row"><span>VAT 7%</span><span>{baht(r.vatAmount)}</span></div>
          {Number(r.exemptAmount) > 0 && <div className="row"><span>{tr("ยกเว้น VAT (E)")}</span><span>{baht(r.exemptAmount)}</span></div>}
        </>}
        <div className="row big"><span>{tr("ยอดคืนเงิน")}</span><span>{baht(r.total)}</span></div>
        {r.refunds.map((p: any) => <div key={p.id} className="row"><span>{p.methodName}{p.ref ? ` (${p.ref})` : ""}</span><span>{baht(p.amount)}</span></div>)}
        {Number(r.pointsReversed) > 0 && <div className="row"><span>{tr("ถอนแต้มที่ได้")}</span><span>-{Number(r.pointsReversed).toLocaleString()}</span></div>}
        {Number(r.pointsRestored) > 0 && <div className="row"><span>{tr("คืนแต้มที่ใช้")}</span><span>+{Number(r.pointsRestored).toLocaleString()}</span></div>}
        <hr />
        <div className="sign"><span>{tr("ผู้รับเงินคืน")}</span><span>{tr("ผู้รับคืน")}</span></div>
      </div>
    </div>
  );
}

const CSS = `
.rc { font-family: sans-serif; font-size: 12px; }
.rc .bar { padding: 8px; }
.rc .paper { width: 72mm; padding: 2mm 4mm; margin: 0 auto; background: #fff; }
.rc .c { text-align: center; }
.rc .title { font-weight: 700; margin: 6px 0; }
.rc .row { display: flex; justify-content: space-between; gap: 6px; }
.rc .big { font-size: 15px; font-weight: 700; margin: 4px 0; }
.rc .sign { display: flex; justify-content: space-between; margin-top: 28px; }
.rc .sign span { border-top: 1px dotted #000; padding-top: 2px; width: 30mm; text-align: center; }
.rc hr { border: none; border-top: 1px dashed #000; margin: 4px 0; }
@media print { .rc .bar { display: none; } @page { size: 80mm auto; margin: 0; } body { margin: 0; } }
`;
