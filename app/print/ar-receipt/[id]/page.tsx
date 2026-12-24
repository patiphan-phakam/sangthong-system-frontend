"use client";
// ใบเสร็จรับเงินลูกหนี้ A4 (ไม่ใช่ใบกำกับภาษี — เอกสารภาษียังออกจาก MemberSoft จนบัญชีตรวจ, R16-T2) · พิมพ์แนบรถ หรือบันทึก PDF ส่ง LINE (R16-A7)
// ข้อมูลจาก GET /ar/receipts/:id (service finance) — ออกได้เฉพาะรายการที่ยืนยันเงินเข้าแล้ว (มีเลข RC)
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { AR_METHOD, confirmerLabel } from "@/app/lib/pif/ar-ui";

export default function ArReceiptPrint() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: r, loading } = useLoad<any>(() => (api.ready ? api.finance.get(`/ar/receipts/${id}`) : null), [api, id]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => { if (r?.no) document.title = r.no; }, [r]);
  if (!r) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบรายการรับเงิน") : tr("กำลังโหลด…")}</div>;
  if (!r.no) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{tr("รายการนี้ยังไม่ยืนยันเงินเข้า — ยังออกใบเสร็จไม่ได้")}</div>;
  const copy = (label: string) => (
    <div className="page" key={label}>
      {r.status === "void" && <div className="void">{tr("ยกเลิก")}</div>}
      <div className="head">
        <div className="shop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sangthong.png" alt="" />
          <br /><b>{tr("คลังยาแสงทองเภสัช")}</b>
        </div>
        <div className="titlebox">
          <div className="title">{tr("ใบเสร็จรับเงิน")}</div>
          <div className="sub">RECEIPT</div>
          <div className="copy">{label}</div>
        </div>
      </div>
      <table className="meta"><tbody><tr>
        <td><div><b>{tr("ได้รับเงินจาก")}</b> {r.customerName}</div><div>{tr("รหัสลูกค้า")} {r.customerCode}</div></td>
        <td className="doc">
          <div><b>{tr("เลขที่")}</b> {r.no}</div>
          <div><b>{tr("วันที่รับ")}</b> {dateTime(r.receivedAt)}</div>
          <div><b>{tr("ชำระโดย")}</b> {AR_METHOD[r.method]}{r.method === "cheque" ? ` ${r.chequeBank} ${r.chequeNo} (${day(r.chequeDate)})` : ""}</div>
          {r.ref && <div><b>{tr("อ้างอิง")}</b> {r.ref}</div>}
        </td>
      </tr></tbody></table>
      <table className="lines">
        <thead><tr><th>#</th><th>{tr("เลขที่บิล")}</th><th>{tr("วันที่บิล")}</th><th>{tr("ครบกำหนด")}</th><th>{tr("ยอดบิล")}</th><th>{tr("รับชำระ")}</th></tr></thead>
        <tbody>
          {r.planDetail.map((l: any, i: number) => (
            <tr key={l.invoiceId}><td>{i + 1}</td><td>{l.docNo}</td><td>{day(l.billDate)}</td><td>{day(l.dueDate)}</td><td className="r">{money(l.invoiceAmount)}</td><td className="r">{money(l.amount)}</td></tr>
          ))}
        </tbody>
      </table>
      <table className="sum"><tbody><tr className="total"><td>{tr("รวมรับชำระ")}</td><td className="r">{money(r.amount)}</td></tr></tbody></table>
      {r.note && <div className="note">{tr("หมายเหตุ")}: {r.note}</div>}
      {r.status === "void" && <div className="note">{tr("ยกเลิกเมื่อ {0} โดย {1}: {2}", dateTime(r.voidedAt), r.voidedBy, r.voidReason)}</div>}
      <div className="small">{tr("เอกสารนี้ไม่ใช่ใบกำกับภาษี")}</div>
      <div className="sign">
        <div>............................................<br />{tr("ผู้รับเงิน")} ({r.recordedBy})</div>
        <div>............................................<br />{tr("ผู้ตรวจรับเงิน")} ({confirmerLabel(r.confirmedBy)})</div>
      </div>
    </div>
  );
  return (
    <div className="ar">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("📄 พิมพ์ / บันทึก PDF")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button></div>
      {copy(tr("ต้นฉบับ"))}
      {copy(tr("สำเนา"))}
    </div>
  );
}

const CSS = `
@page { size: A4; margin: 12mm; }
body { margin: 0; }
.ar { font-family: sans-serif; font-size: 12px; color: #000; }
.bar { padding: 8px; }
@media print { .bar { display: none; } }
.page { position: relative; width: 186mm; min-height: 130mm; margin: 0 auto 12px; padding: 4mm; box-sizing: border-box; page-break-after: always; break-after: page; }
.page:last-of-type { page-break-after: auto; break-after: auto; }
@media screen { .page { border: 1px solid #ccc; background: #fff; } }
.head { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
.shop img { height: 40px; }
.shop b { font-size: 15px; }
.titlebox { text-align: right; }
.title { font-size: 20px; font-weight: 700; }
.sub { font-size: 11px; }
.copy { display: inline-block; margin-top: 6px; padding: 2px 10px; border: 1px solid #000; font-weight: 700; }
table { width: 100%; border-collapse: collapse; }
.meta td { border: 1px solid #000; padding: 6px; vertical-align: top; }
.meta .doc { width: 45%; }
.lines { margin-top: 8px; }
.lines th, .lines td { border: 1px solid #000; padding: 4px 6px; }
.lines th { background: #f0f0f0; }
.r { text-align: right; white-space: nowrap; }
.sum { width: 50%; margin: 8px 0 0 auto; }
.sum .total td { border-top: 1px solid #000; border-bottom: 3px double #000; font-weight: 700; font-size: 14px; padding: 4px 6px; }
.note { margin-top: 8px; }
.small { margin-top: 8px; font-size: 10px; color: #444; }
.sign { display: flex; justify-content: space-around; margin-top: 28px; text-align: center; }
.void { position: absolute; top: 40%; left: 25%; font-size: 64px; color: rgba(200,0,0,.25); transform: rotate(-20deg); font-weight: 700; }
`;
