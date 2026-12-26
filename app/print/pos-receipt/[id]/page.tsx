"use client";
// ใบเสร็จ / ใบกำกับภาษีอย่างย่อ ขนาดกระดาษม้วน 80 มม. — เปิดจากหน้าขาย (หน้าต่างเล็ก) แล้วสั่งพิมพ์อัตโนมัติ
// อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ — ยังต้อง login · หัวกระดาษมาจากหน้าตั้งค่า > หัวใบเสร็จ / สาขา
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { PrintOrderPicker, sortLines, usePrintOrder } from "@/app/lib/pif/print-order";
import { dateTime } from "@/app/lib/pif/labels";
import { baht, VAT_MODE } from "@/app/lib/pif/pos";
import { Code128 } from "@/app/lib/pif/barcode";

export default function PosReceipt() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: s, loading } = useLoad<any>(() => (api.ready ? api.sales.get(`/sales/${id}`) : null), [api, id]);
  const po = usePrintOrder(api);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!s || !po.ready) return;
    document.title = s.docNo;
    // ดูตัวอย่างก่อน แล้วกดปุ่ม "พิมพ์" เอง (ไม่พิมพ์อัตโนมัติ)
  }, [s, po.ready]);
  if (!s) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบบิล") : tr("กำลังโหลด…")}</div>;
  const b = s.terminal?.branch || {};
  return (
    <div className="rc">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button><PrintOrderPicker order={po.order} onChange={po.change} /></div>
      <div className="paper">
        <div className="c"><b>{b.legalName || b.name}</b></div>
        {b.address && <div className="c">{b.address}</div>}
        {b.taxId && <div className="c">{tr("เลขประจำตัวผู้เสียภาษี")} {b.taxId}{b.branchNo ? ` ${b.branchNo === "00000" ? tr("สำนักงานใหญ่") : tr("สาขา {0}", b.branchNo)}` : ""}</div>}
        {b.phone && <div className="c">{tr("โทร")} {b.phone}</div>}
        <div className="c title">{s.vatMode === "none" ? tr("ใบเสร็จรับเงิน") : tr("ใบกำกับภาษีอย่างย่อ / ใบเสร็จรับเงิน")}</div>
        {s.status === "voided" && <div className="c void">{tr("*** ยกเลิกแล้ว {0} ***", s.voidDocNo)}</div>}
        <div className="row"><span>{tr("เลขที่")} {s.docNo}</span><span>{s.terminal?.code}</span></div>
        <div className="row"><span>{dateTime(s.paidAt)}</span><span>{tr("พนักงาน")} {s.seller}</span></div>
        {s.revision > 0 && <div className="row"><span>{tr("แก้ไขครั้งที่ {0}", s.revision)}</span><span>{dateTime(s.editedAt)}</span></div>}
        {s.customerName && <div>{tr("ลูกค้า")} {s.customerCode ? `${s.customerCode} ` : ""}{s.customerName}</div>}
        {s.deliveryMethod && <div>{tr("การจัดส่ง")} {s.deliveryMethod}</div>}
        <hr />
        {sortLines(s.lines, po.order).map((l: any) => (
          <div key={l.id} className="ln">
            <div>{l.lineType === "free_gift" ? `${tr("(แถม)")} ` : ""}{l.productCode ? <span className="code">{l.productCode} </span> : null}{l.name}</div>
            <div className="row"><span>&nbsp;&nbsp;{Number(l.qty)} {l.unitName} × {baht(l.unitPrice)}{Number(l.discountPerUnit) ? ` −${baht(l.discountPerUnit)}` : ""}{Number(l.vatRate) === 0 && s.vatMode !== "none" ? " (E)" : ""}</span><span>{baht(l.lineTotal)}</span></div>
          </div>
        ))}
        <hr />
        <div className="row"><span>{tr("รวม {0} รายการ", s.lines.length)}</span><span>{baht(s.itemsTotal)}</span></div>
        {Number(s.billDiscount) > 0 && <div className="row"><span>{tr("ส่วนลด")}</span><span>-{baht(s.billDiscount)}</span></div>}
        {Number(s.promoDiscount) > 0 && <div className="row"><span>{tr("ส่วนลดจากโปร")}</span><span>-{baht(s.promoDiscount)}</span></div>}
        {Number(s.pointsDiscount) > 0 && <div className="row"><span>{tr("ส่วนลดจากแต้ม ({0} แต้ม)", Number(s.pointsRedeemed).toLocaleString())}</span><span>-{baht(s.pointsDiscount)}</span></div>}
        {s.vatMode !== "none" && <>
          <div className="row"><span>{tr("มูลค่าก่อน VAT")} ({VAT_MODE[s.vatMode]})</span><span>{baht(s.beforeVat)}</span></div>
          <div className="row"><span>VAT 7%</span><span>{baht(s.vatAmount)}</span></div>
          {Number(s.exemptAmount) > 0 && <div className="row"><span>{tr("ยกเว้น VAT (E)")}</span><span>{baht(s.exemptAmount)}</span></div>}
        </>}
        <div className="row big"><span>{tr("ยอดสุทธิ")}</span><span>{baht(s.total)}</span></div>
        {Number(s.rounding) !== 0 && <div className="row"><span>{tr("ปัดเศษ")}</span><span>{baht(s.rounding)}</span></div>}
        {s.paymentNet
          ? <>{s.paymentNet.map((p: any) => <div key={p.method} className="row"><span>{p.name}</span><span>{baht(p.amount)}</span></div>)}<div className="row"><span>{tr("(แก้ประเภทการชำระแล้ว)")}</span><span></span></div></>
          : s.payments.map((p: any) => <div key={p.id} className="row"><span>{p.methodName}{p.ref ? ` (${p.ref})` : ""}</span><span>{baht(p.amount)}</span></div>)}
        <div className="row"><span>{tr("รับเงิน")}</span><span>{baht(s.received)}</span></div>
        <div className="row"><span>{tr("เงินทอน")}</span><span>{baht(s.change)}</span></div>
        {s.customerCode && Number(s.pointsEarned) > 0 && <div className="row"><span>{tr("แต้มที่ได้ ({0})", s.customerCode)}</span><span>+{Number(s.pointsEarned).toLocaleString()}</span></div>}
        <hr />
        {s.docNo && <div style={{ margin: "4px 0" }}><Code128 value={s.docNo} height={36} module={1.2} /></div>}
        <div className="c">{tr("ขอบคุณที่ใช้บริการ")}</div>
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
.rc .void { color: #c00; font-weight: 700; }
.rc .row { display: flex; justify-content: space-between; gap: 6px; }
.rc .big { font-size: 15px; font-weight: 700; margin: 4px 0; }
.rc hr { border: none; border-top: 1px dashed #000; margin: 4px 0; }
@media print { html, body { margin: 0; height: auto; } .rc .bar { display: none; } @page { size: 80mm auto; margin: 0; } .rc, .rc .paper { page-break-after: avoid; break-after: avoid; } }
`;
