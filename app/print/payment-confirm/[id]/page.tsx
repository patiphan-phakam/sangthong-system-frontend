"use client";
// ใบยืนยันการชำระเงินให้ผู้แทนบริษัท A4 (SRC-0101 B4) — ผู้แทนเซ็นบนกระดาษ หรือแสดงลายเซ็นที่เซ็นบนจอแล้ว (ไฟล์แนบ kind signature)
// ข้อมูลจาก GET /payments/:id (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, day, money, PAY_METHOD } from "@/app/lib/pif/labels";
import { useSuppliers } from "@/app/lib/pif/pickers";

export default function PaymentConfirmPrint() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { byId } = useSuppliers();
  const { data: p, loading } = useLoad<any>(() => (api.ready ? api.finance.get(`/payments/${id}`) : null), [api, id]);
  const sig = (p?.files || []).filter((f: any) => f.kind === "signature").slice(-1)[0];
  const [sigUrl, setSigUrl] = useState<string>();
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => { if (p?.no) document.title = p.no; }, [p]);
  useEffect(() => {
    if (!sig || !api.ready) return;
    let url = "";
    api.finance.get(`/attachments/${sig.id}/file`, { responseType: "blob" }).then((r: any) => { url = URL.createObjectURL(r.data); setSigUrl(url); }).catch(() => undefined);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [sig?.id, api.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบการจ่าย") : tr("กำลังโหลด…")}</div>;
  const sup = byId[p.supplierId];
  const copy = (label: string) => (
    <div className="page" key={label}>
      <div className="head">
        <div className="shop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sangthong.png" alt="" />
          <br /><b>{tr("คลังยาแสงทองเภสัช")}</b>
        </div>
        <div className="titlebox">
          <div className="title">{tr("ใบยืนยันการชำระเงิน")}</div>
          <div className="sub">PAYMENT CONFIRMATION</div>
          <div className="copy">{label}</div>
        </div>
      </div>
      <table className="meta"><tbody><tr>
        <td><div><b>{tr("จ่ายให้")}</b> {sup ? `${sup.code} · ${sup.name}` : "-"}</div></td>
        <td className="doc">
          <div><b>{tr("เลขที่")}</b> {p.no}</div>
          <div><b>{tr("วันที่จ่าย")}</b> {dateTime(p.paidAt)}</div>
          <div><b>{tr("ชำระโดย")}</b> {PAY_METHOD[p.method] || p.method}</div>
        </td>
      </tr></tbody></table>
      <table className="lines">
        <thead><tr><th>#</th><th>Invoice</th><th>PO</th><th>{tr("วันที่")}</th><th>{tr("ครบกำหนด")}</th><th>{tr("ยอดใบ")}</th><th>{tr("ชำระ")}</th></tr></thead>
        <tbody>
          {p.allocations.map((a: any, i: number) => (
            <tr key={a.payableId}><td>{i + 1}</td><td>{a.payable?.invoiceNo}</td><td>{a.payable?.poNo || "-"}</td><td>{day(a.payable?.invoiceDate)}</td><td>{day(a.payable?.dueDate)}</td><td className="r">{money(a.payable?.total)}</td><td className="r">{money(a.amount)}</td></tr>
          ))}
        </tbody>
      </table>
      <table className="sum"><tbody><tr className="total"><td>{tr("รวมชำระ")}</td><td className="r">{money(p.amount)}</td></tr></tbody></table>
      {p.note && <div className="note">{tr("หมายเหตุ")}: {p.note}</div>}
      <div className="small">{tr("ผู้แทนบริษัทเซ็นยืนยันว่าได้รับเงินตามรายการข้างต้นครบถ้วน")}</div>
      <div className="sign">
        <div>{sigUrl ? <img className="sigimg" src={sigUrl} alt="" /> : "............................................"}<br />{tr("ผู้รับเงิน (ผู้แทนบริษัท)")}{sig?.label ? ` (${sig.label})` : ""}{sig ? <><br /><span className="small">{tr("เซ็นบนจอ {0}", dateTime(sig.uploadedAt))}</span></> : null}</div>
        <div>............................................<br />{tr("ผู้จ่ายเงิน")} ({p.paidBy})</div>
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
.sigimg { height: 60px; display: block; margin: 0 auto; }
.sign { display: flex; justify-content: space-around; margin-top: 28px; text-align: center; }
.void { position: absolute; top: 40%; left: 25%; font-size: 64px; color: rgba(200,0,0,.25); transform: rotate(-20deg); font-weight: 700; }
`;
