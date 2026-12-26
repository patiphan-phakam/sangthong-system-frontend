"use client";
// ใบลดหนี้ / ใบเพิ่มหนี้ A4 จากการแก้ไขบิล (VAL-0025 R23-E1, Q-0387: ใบกำกับเดิมไม่แก้ — ออกเอกสารปรับปรุงส่วนต่าง) · ต้นฉบับ + สำเนา
// ข้อมูลจาก GET /svc/sales/sales/:id + GET /svc/sales/sales/:id/revisions (ครั้งที่ = rev) — มูลค่าเดิม/ที่ถูกต้อง = ยอดก่อน/หลังแก้ ไม่รวม VAT
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { changeText } from "@/app/lib/pif/pos-edit";
import { baht } from "@/app/lib/pif/pos";

const d = (v: any) => (v ? new Date(v).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }) : "");
const branchText = (no?: string | null) => (!no ? "" : no === "00000" ? tr("สำนักงานใหญ่") : tr("สาขาที่ {0}", no));
const exVat = (h: any) => Math.round((Number(h?.total || 0) - Number(h?.vatAmount || 0)) * 100) / 100;

export default function PosAdjustNote() {
  const { id, rev } = useParams() as { id: string; rev: string };
  const { status } = useSession();
  const api = usePif();
  const sale = useLoad<any>(() => (api.ready ? api.sales.get(`/sales/${id}`) : null), [api, id]);
  const revs = useLoad<any>(() => (api.ready ? api.sales.get(`/sales/${id}/revisions`) : null), [api, id]);
  const r = (revs.data?.rows || []).find((x: any) => String(x.revNo) === String(rev));
  const s = sale.data;
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!r?.adjDocNo || !s) return;
    document.title = r.adjDocNo;
    const x = setTimeout(() => window.print(), 400);
    return () => clearTimeout(x);
  }, [r, s]);
  if (!s || !revs.data) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !sale.loading && !revs.loading ? tr("ไม่พบบิล") : tr("กำลังโหลด…")}</div>;
  if (!r?.adjDocNo) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("การแก้ไขครั้งนี้ไม่มีใบลดหนี้/ใบเพิ่มหนี้ (บิลไม่มี VAT หรือยอดไม่เปลี่ยน)")}</div>;
  const b = s.terminal?.branch || {};
  const ti = (s.taxInvoices || []).find((x: any) => x.status === "issued");
  const by = s.buyer || {};
  const buyer = ti ? { name: ti.buyerName, address: ti.buyerAddress, taxId: ti.buyerTaxId, branchNo: ti.buyerBranchNo } : { name: by.name || s.customerName || tr("ลูกค้าทั่วไป"), address: by.address, taxId: by.taxId, branchNo: by.branchNo };
  const credit = r.adjKind === "credit_note";
  const before = exVat(r.before?.header), after = exVat(r.after?.header);
  const diff = Math.round(Math.abs(after - before) * 100) / 100;
  const copy = (label: string) => (
    <div className="page" key={label}>
      {s.status === "voided" && <div className="void">{tr("ยกเลิก")}</div>}
      <div className="head">
        <div>
          <div className="shop">{b.legalName || b.name}</div>
          <div>{b.address}</div>
          <div>{tr("เลขประจำตัวผู้เสียภาษี")} {b.taxId} {branchText(b.branchNo)}</div>
          {b.phone && <div>{tr("โทร")} {b.phone}</div>}
        </div>
        <div className="titlebox">
          <div className="title">{credit ? tr("ใบลดหนี้") : tr("ใบเพิ่มหนี้")}</div>
          <div className="sub">{credit ? "CREDIT NOTE" : "DEBIT NOTE"}</div>
          <div className="copy">{label}</div>
        </div>
      </div>
      <table className="meta"><tbody>
        <tr>
          <td className="buyer">
            {s.customerCode && <div><b>{tr("รหัสลูกค้า")}</b> {s.customerCode}</div>}
            <div><b>{tr("ผู้ซื้อ")}</b> {buyer.name}</div>
            {buyer.address && <div>{buyer.address}</div>}
            {buyer.taxId && <div>{tr("เลขประจำตัวผู้เสียภาษี")} {buyer.taxId} {branchText(buyer.branchNo)}</div>}
          </td>
          <td className="doc">
            <div><b>{tr("เลขที่")}</b> {r.adjDocNo}</div>
            <div><b>{tr("วันที่")}</b> {d(r.at)}</div>
            <div><b>{tr("อ้างอิงเอกสาร")}</b> {s.docNo} ({d(s.paidAt)})</div>
            {ti && <div><b>{tr("อ้างอิงใบกำกับภาษี")}</b> {ti.docNo} ({d(ti.issuedAt)})</div>}
          </td>
        </tr>
      </tbody></table>
      <div className="reason"><b>{credit ? tr("เหตุที่ลดหนี้") : tr("เหตุที่เพิ่มหนี้")}</b>: {tr("แก้ไขรายการบิล ครั้งที่ {0}", r.revNo)}{r.reason ? ` — ${r.reason}` : ""}</div>
      <table className="lines">
        <thead><tr><th>#</th><th>{tr("รายการที่เปลี่ยน")}</th></tr></thead>
        <tbody>{(r.changes || []).map((c: any, i: number) => <tr key={i}><td>{i + 1}</td><td>{changeText(c)}</td></tr>)}</tbody>
      </table>
      <table className="sum"><tbody>
        <tr><td>{tr("มูลค่าสินค้าตามเอกสารเดิม (ไม่รวม VAT)")}</td><td className="r">{baht(before)}</td></tr>
        <tr><td>{tr("มูลค่าที่ถูกต้อง")}</td><td className="r">{baht(after)}</td></tr>
        <tr><td>{credit ? tr("ผลต่าง (มูลค่าลดหนี้)") : tr("ผลต่าง (มูลค่าเพิ่มหนี้)")}</td><td className="r">{baht(diff)}</td></tr>
        <tr><td>{tr("ภาษีมูลค่าเพิ่มของผลต่าง")}</td><td className="r">{baht(Math.abs(Number(r.deltaVat)))}</td></tr>
        <tr className="total"><td>{credit ? tr("รวมยอดลดหนี้ทั้งสิ้น") : tr("รวมยอดเพิ่มหนี้ทั้งสิ้น")}</td><td className="r">{baht(Math.abs(Number(r.deltaTotal)))}</td></tr>
      </tbody></table>
      <div className="pay">
        {(r.settle || []).map((p: any) => `${p.amount > 0 ? tr("รับเงินเพิ่ม") : tr("คืนเงิน")} ${p.name} ${baht(Math.abs(p.amount))}`).join(", ")}
        {Number(r.arDelta) !== 0 && (Number(r.arDelta) > 0 ? tr("ลงบัญชีลูกหนี้เพิ่ม {0} บาท", baht(r.arDelta)) : tr("ลดหนี้ลูกหนี้ {0} บาท", baht(Math.abs(Number(r.arDelta)))))}
      </div>
      <div className="sign">
        <div>............................................<br />{tr("ผู้รับเอกสาร")}<br />{tr("วันที่")} ......../......../........</div>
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
