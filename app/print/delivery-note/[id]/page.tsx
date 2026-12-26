"use client";
// ใบส่งสินค้าขายส่ง A4 (VAL-0025 R23-S2) — 2 สำเนา: ต้นฉบับ (ลูกค้า) + สำเนา (เซ็นรับกลับร้าน)
// มี VAT = "ใบส่งสินค้า/ใบกำกับภาษี" (ม.86/4: ผู้ขาย/ผู้ซื้อ เลขผู้เสียภาษี สาขา) · ไม่มี VAT = "ใบส่งสินค้า" · ใบที่ยกเลิกพิมพ์พร้อมตรายกเลิก
// API: GET /svc/sales/sales/:id — อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ ยังต้อง login
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { PrintOrderPicker, sortLines, usePrintOrder } from "@/app/lib/pif/print-order";
import { baht } from "@/app/lib/pif/pos";

const d = (v: any) => (v ? new Date(v).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }) : "");
const branchText = (no?: string | null) => (!no ? "" : no === "00000" ? tr("สำนักงานใหญ่") : tr("สาขาที่ {0}", no));

export default function DeliveryNote() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: s, loading } = useLoad<any>(() => (api.ready ? api.sales.get(`/sales/${id}`) : null), [api, id]);
  const po = usePrintOrder(api);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!s || !po.ready) return;
    document.title = s.docNo || "";
    const x = setTimeout(() => window.print(), 400);
    return () => clearTimeout(x);
  }, [s, po.ready]);
  if (!s) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบใบส่งสินค้า") : tr("กำลังโหลด…")}</div>;
  // บิลหน้าร้านทั่วไป (SRC-0120): พิมพ์เป็นใบส่งสินค้าได้ทุกบิล — ไม่ใช่ใบกำกับภาษี (ใบกำกับของบิลหน้าร้าน = ใบกำกับอย่างย่อ/เต็มรูปแยก)
  const isDn = s.docKind === "delivery";
  const b = s.terminal?.branch || {};
  const by = s.buyer || {};
  const vat = isDn && s.vatMode !== "none";
  const exempt = Number(s.exemptAmount) || 0;
  const vatable = Math.round((Number(s.total) - Number(s.vatAmount) - exempt) * 100) / 100;
  const discount = Number(s.billDiscount) + Number(s.pointsDiscount || 0) + Number(s.promoDiscount || 0);
  const copy = (label: string, note: string) => (
    <div className="page" key={label}>
      {s.status === "voided" && <div className="void">{tr("ยกเลิก")}</div>}
      <div className="head">
        <div>
          <div className="shop">{b.legalName || b.name}</div>
          <div>{b.address}</div>
          {vat && <div>{tr("เลขประจำตัวผู้เสียภาษี")} {b.taxId} {branchText(b.branchNo)}</div>}
          {b.phone && <div>{tr("โทร")} {b.phone}</div>}
        </div>
        <div className="titlebox">
          <div className="title">{vat ? tr("ใบส่งสินค้า / ใบกำกับภาษี") : tr("ใบส่งสินค้า")}</div>
          <div className="sub">{vat ? "DELIVERY ORDER / TAX INVOICE" : "DELIVERY ORDER"}</div>
          <div className="copy">{label}</div>
          <div className="sub">{note}</div>
        </div>
      </div>
      <table className="meta"><tbody>
        <tr>
          <td className="buyer">
            <div><b>{tr("รหัสลูกค้า")}</b> {s.customerCode || by.code || "-"}</div>
            <div><b>{tr("ลูกค้า")}</b> {by.name || s.customerName}</div>
            {by.address && <div>{by.address}</div>}
            {by.taxId && <div>{tr("เลขประจำตัวผู้เสียภาษี")} {by.taxId} {branchText(by.branchNo)}</div>}
          </td>
          <td className="doc">
            <div><b>{tr("เลขที่")}</b> {s.docNo}</div>
            <div><b>{tr("วันที่")}</b> {d(s.paidAt)}</div>
            {isDn ? <div><b>{tr("ครบกำหนดชำระ")}</b> {d(s.dueDate) || "-"}</div> : <div><b>{tr("อ้างอิงบิลขาย")}</b> {s.docNo}</div>}
            {s.deliveryMethod && <div><b>{tr("การจัดส่ง")}</b> {s.deliveryMethod}</div>}
            <div><b>{tr("ผู้ขาย")}</b> {s.seller}</div>
            {s.revision > 0 && <div><b>{tr("แก้ไขครั้งที่ {0}", s.revision)}</b> {d(s.editedAt)}</div>}
          </td>
        </tr>
      </tbody></table>
      <table className="lines">
        <thead><tr><th>#</th><th>{tr("รหัส")}</th><th>{tr("รายการ")}</th><th>{tr("จำนวน")}</th><th>{tr("ราคา/หน่วย")}</th><th>{tr("ส่วนลด/หน่วย")}</th><th>{tr("จำนวนเงิน")}</th></tr></thead>
        <tbody>
          {sortLines(s.lines, po.order).map((l: any, i: number) => (
            <tr key={l.id}><td>{i + 1}</td><td>{l.productCode}</td><td>{l.name}{l.lineType === "free_gift" ? ` (${tr("ของแถม")})` : ""}{vat && Number(l.vatRate) === 0 ? ` (${tr("ยกเว้น VAT")})` : ""}{l.lotNo ? ` · ${tr("ล็อต")} ${l.lotNo}` : ""}</td><td className="r">{Number(l.qty)} {l.unitName}</td><td className="r">{baht(l.unitPrice)}</td><td className="r">{Number(l.discountPerUnit) ? baht(l.discountPerUnit) : ""}</td><td className="r">{baht(Number(l.lineTotal))}</td></tr>
          ))}
        </tbody>
      </table>
      <table className="sum"><tbody>
        <tr><td>{tr("รวมเป็นเงิน")}</td><td className="r">{baht(s.itemsTotal)}</td></tr>
        {discount > 0 && <tr><td>{tr("ส่วนลด")}</td><td className="r">{baht(discount)}</td></tr>}
        {vat && <tr><td>{tr("มูลค่าสินค้าที่เสียภาษี (ก่อน VAT)")}</td><td className="r">{baht(vatable)}</td></tr>}
        {vat && exempt > 0 && <tr><td>{tr("มูลค่าสินค้ายกเว้นภาษี")}</td><td className="r">{baht(exempt)}</td></tr>}
        {vat && <tr><td>{tr("ภาษีมูลค่าเพิ่ม 7%")}</td><td className="r">{baht(s.vatAmount)}</td></tr>}
        <tr className="total"><td>{tr("จำนวนเงินรวมทั้งสิ้น")}</td><td className="r">{baht(s.total)}</td></tr>
      </tbody></table>
      {s.note && <div className="pay">{tr("หมายเหตุ")}: {s.note}</div>}
      {s.status === "voided" && <div className="pay">{tr("ยกเลิกเมื่อ {0} โดย {1}: {2}", d(s.voidedAt), s.voidedBy, s.voidReason)}</div>}
      <div className="sign">
        <div>............................................<br />{tr("ผู้รับสินค้า")}<br />{tr("วันที่")} ......../......../........</div>
        <div>............................................<br />{tr("ผู้ส่งสินค้า")}<br />{tr("วันที่")} ......../......../........</div>
        <div>............................................<br />{tr("ผู้มีอำนาจลงนาม")}</div>
      </div>
    </div>
  );
  return (
    <div className="dn">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button><PrintOrderPicker order={po.order} onChange={po.change} /></div>
      {copy(tr("ต้นฉบับ"), tr("สำหรับลูกค้า"))}
      {copy(tr("สำเนา"), tr("เซ็นรับแล้วส่งกลับร้าน"))}
    </div>
  );
}

const CSS = `
@page { size: A4; margin: 12mm; }
body { margin: 0; }
.dn { font-family: sans-serif; font-size: 12px; color: #000; }
.bar { padding: 8px; }
.page { position: relative; width: 186mm; min-height: 250mm; margin: 0 auto 12px; padding: 4mm; box-sizing: border-box; page-break-after: always; break-after: page; }
.page:last-of-type { page-break-after: auto; break-after: auto; }
@media screen { .page { border: 1px solid #ccc; background: #fff; } }
.head { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
.shop { font-size: 16px; font-weight: 700; }
.titlebox { text-align: right; }
.title { font-size: 18px; font-weight: 700; }
.sub { font-size: 11px; }
.copy { display: inline-block; margin-top: 6px; padding: 2px 10px; border: 1px solid #000; font-weight: 700; }
table { width: 100%; border-collapse: collapse; }
.meta td { border: 1px solid #000; padding: 6px; vertical-align: top; }
.meta .doc { width: 38%; }
.lines { margin-top: 8px; }
.lines th, .lines td { border: 1px solid #000; padding: 4px 6px; }
.lines th { background: #f0f0f0; }
.r { text-align: right; white-space: nowrap; }
.sum { width: 55%; margin: 8px 0 0 auto; }
.sum td { padding: 3px 6px; }
.sum .total td { border-top: 1px solid #000; border-bottom: 3px double #000; font-weight: 700; font-size: 14px; }
.pay { margin-top: 8px; }
.sign { display: flex; justify-content: space-around; margin-top: 40px; text-align: center; line-height: 1.8; }
.void { position: absolute; top: 40%; left: 15%; font-size: 90px; color: rgba(207, 19, 34, 0.25); transform: rotate(-25deg); font-weight: 700; pointer-events: none; }
@media print { html, body { margin: 0; } .bar { display: none; } .page { margin: 0; } }
`;
