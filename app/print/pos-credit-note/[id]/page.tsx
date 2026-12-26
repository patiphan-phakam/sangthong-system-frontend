"use client";
// ใบลดหนี้เต็มรูป A4 (ม.86/10) — ใบรับคืนของบิลที่ออกใบกำกับภาษีเต็มรูปแล้ว · เลขที่เดียวกับใบรับคืน (CN…) · ต้นฉบับ + สำเนา
// ข้อมูลจาก GET /sale-returns/:id (fullInvoice = ผู้ซื้อ/ใบกำกับเดิม/มูลค่าเดิม/ลดหนี้ก่อนหน้า/มูลค่าที่ถูกต้อง/ผลต่าง)
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { baht } from "@/app/lib/pif/pos";

const d = (v: any) => (v ? new Date(v).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" }) : "");
const branchText = (no?: string | null) => (!no ? "" : no === "00000" ? tr("สำนักงานใหญ่") : tr("สาขาที่ {0}", no));

export default function PosCreditNote() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: r, loading } = useLoad<any>(() => (api.ready ? api.sales.get(`/sale-returns/${id}`) : null), [api, id]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!r?.fullInvoice) return;
    document.title = r.docNo;
    const x = setTimeout(() => window.print(), 400);
    return () => clearTimeout(x);
  }, [r]);
  if (!r) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบใบรับคืน") : tr("กำลังโหลด…")}</div>;
  const f = r.fullInvoice;
  if (!f) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("บิลนี้ไม่มีใบกำกับภาษีเต็มรูป ณ เวลาที่รับคืน — ใช้ใบรับคืน 80 มม.")}</div>;
  const b = r.terminal?.branch || {};
  const copy = (label: string) => (
    <div className="page" key={label}>
      {r.voided && <div className="void">{tr("ยกเลิก")}</div>}
      <div className="head">
        <div>
          <div className="shop">{b.legalName || b.name}</div>
          <div>{b.address}</div>
          <div>{tr("เลขประจำตัวผู้เสียภาษี")} {b.taxId} {branchText(b.branchNo)}</div>
          {b.phone && <div>{tr("โทร")} {b.phone}</div>}
        </div>
        <div className="titlebox">
          <div className="title">{tr("ใบลดหนี้")}</div>
          <div className="sub">{tr("CREDIT NOTE")}</div>
          <div className="copy">{label}</div>
        </div>
      </div>
      <table className="meta"><tbody>
        <tr>
          <td className="buyer">
            {r.sale?.customerCode && <div><b>{tr("รหัสลูกค้า")}</b> {r.sale.customerCode}</div>}
            <div><b>{tr("ผู้ซื้อ")}</b> {f.buyerName}</div>
            <div>{f.buyerAddress}</div>
            <div>{f.buyerTaxId ? `${tr("เลขประจำตัวผู้เสียภาษี")} ${f.buyerTaxId} ${branchText(f.buyerBranchNo)}` : ""}</div>
          </td>
          <td className="doc">
            <div><b>{tr("เลขที่")}</b> {r.docNo}</div>
            <div><b>{tr("วันที่")}</b> {d(r.createdAt)}</div>
            <div><b>{tr("อ้างอิงใบกำกับภาษี")}</b> {f.docNo} ({d(f.issuedAt)})</div>
            <div><b>{tr("บิล")}</b> {f.bills.map((x: any) => x.docNo).join(", ")}</div>
          </td>
        </tr>
      </tbody></table>
      <div className="reason"><b>{tr("เหตุที่ลดหนี้")}</b>: {tr("รับคืนสินค้า")} — {r.reason}</div>
      <table className="lines">
        <thead><tr><th>#</th><th>{tr("รายการที่รับคืน")}</th><th>{tr("จำนวน")}</th><th>{tr("ราคา/หน่วย")}</th><th>{tr("จำนวนเงิน")}</th></tr></thead>
        <tbody>
          {r.lines.map((l: any, i: number) => (
            <tr key={l.id}><td>{i + 1}</td><td>{l.productCode ? `${l.productCode} ` : ""}{l.name}{Number(l.vatRate) === 0 ? ` (${tr("ยกเว้น VAT")})` : ""}</td><td className="r">{Number(l.qty)} {l.unitName}</td><td className="r">{baht(l.netPrice)}</td><td className="r">{baht(l.lineTotal)}</td></tr>
          ))}
          {Number(r.discount) > 0 && <tr><td /><td colSpan={3}>{tr("หักส่วนลดตามสัดส่วน")}</td><td className="r">-{baht(r.discount)}</td></tr>}
        </tbody>
      </table>
      <table className="sum"><tbody>
        <tr><td>{tr("มูลค่าสินค้าตามใบกำกับภาษีเดิม (ไม่รวม VAT)")}</td><td className="r">{baht(f.originalValue)}</td></tr>
        {f.priorNotes.length > 0 && <tr><td>{tr("ลดหนี้ก่อนหน้า ({0})", f.priorNotes.join(", "))}</td><td className="r">-{baht(f.priorValue)}</td></tr>}
        <tr><td>{tr("มูลค่าที่ถูกต้อง")}</td><td className="r">{baht(f.correctValue)}</td></tr>
        <tr><td>{tr("ผลต่าง (มูลค่าลดหนี้)")}</td><td className="r">{baht(f.diffValue)}</td></tr>
        <tr><td>{tr("ภาษีมูลค่าเพิ่ม 7% ของผลต่าง")}</td><td className="r">{baht(f.diffVat)}</td></tr>
        <tr className="total"><td>{tr("รวมยอดลดหนี้ทั้งสิ้น")}</td><td className="r">{baht(r.total)}</td></tr>
      </tbody></table>
      <div className="pay">{tr("คืนเงินโดย")}: {r.refunds.map((p: any) => `${p.methodName} ${baht(p.amount)}`).join(", ")}</div>
      {r.voided && <div className="pay">{tr("ยกเลิกเมื่อ {0} โดย {1}: {2}", d(r.voided.voidedAt), r.voided.voidedBy, r.voided.reason)}</div>}
      <div className="sign">
        <div>............................................<br />{tr("ผู้รับเงินคืน")}<br />{tr("วันที่")} ......../......../........</div>
        <div>............................................<br />{tr("ผู้มีอำนาจลงนาม")}</div>
      </div>
    </div>
  );
  return (
    <div className="ti">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button></div>
      {copy(tr("ต้นฉบับ"))}
      {copy(tr("สำเนา"))}
    </div>
  );
}

const CSS = `
@page { size: A4; margin: 12mm; }
body { margin: 0; }
.ti { font-family: sans-serif; font-size: 12px; color: #000; }
.bar { padding: 8px; }
.page { position: relative; width: 186mm; min-height: 250mm; margin: 0 auto 12px; padding: 4mm; box-sizing: border-box; page-break-after: always; break-after: page; }
.page:last-of-type { page-break-after: auto; break-after: auto; }
@media screen { .page { border: 1px solid #ccc; background: #fff; } }
.head { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
.shop { font-size: 16px; font-weight: 700; }
.titlebox { text-align: right; }
.title { font-size: 20px; font-weight: 700; }
.sub { font-size: 11px; }
.copy { display: inline-block; margin-top: 6px; padding: 2px 10px; border: 1px solid #000; font-weight: 700; }
table { width: 100%; border-collapse: collapse; }
.meta td { border: 1px solid #000; padding: 6px; vertical-align: top; }
.meta .doc { width: 42%; }
.reason { margin-top: 8px; }
.lines { margin-top: 8px; }
.lines th, .lines td { border: 1px solid #000; padding: 4px 6px; }
.lines th { background: #f0f0f0; }
.r { text-align: right; white-space: nowrap; }
.sum { width: 65%; margin: 8px 0 0 auto; }
.sum td { padding: 3px 6px; }
.sum .total td { border-top: 1px solid #000; border-bottom: 3px double #000; font-weight: 700; font-size: 14px; }
.pay { margin-top: 8px; }
.sign { display: flex; justify-content: space-around; margin-top: 40px; text-align: center; line-height: 1.8; }
.void { position: absolute; top: 40%; left: 15%; font-size: 90px; color: rgba(207, 19, 34, 0.25); transform: rotate(-25deg); font-weight: 700; pointer-events: none; }
@media print { .bar { display: none; } .page { margin: 0; } }
`;
