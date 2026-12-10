"use client";
// ใบเบิกของแถมคืน (CL) A4 — ฟอร์มของร้าน: สรุปต่อสินค้า + รายละเอียดทุกบิล + ช่องลงชื่อ (spec sales-promo ข้อ 5)
// อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ — ยังต้อง login (token ของ core)
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { day } from "@/app/lib/pif/labels";

const fmt = (v: number) => Number(v || 0).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fq = (v: number) => Number(v || 0).toLocaleString("th-TH", { maximumFractionDigits: 3 });
const STATUS: Record<string, string> = { sent: tr("ส่งแล้ว"), partial: tr("ได้คืนบางส่วน"), done: tr("ได้คืนครบ"), voided: tr("ยกเลิก") };

export default function PromoClaimPrint() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  const { data: c, loading } = useLoad<any>(() => (api.ready ? api.purchasing.get(`/promo-claims/${id}`) : null), [api, id]);
  useEffect(() => { if (c) document.title = tr("{0} — ใบเบิกของแถมคืน", c.no); }, [c]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  if (!c) return <div style={{ padding: 40, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบใบเบิก") : tr("กำลังโหลด…")}</div>;
  const lines = c.lines.filter((l: any) => !l.voided);
  // สรุปต่อสินค้า + ชนิด
  const sum = new Map<string, any>();
  for (const l of lines) {
    const k = `${l.proId}|${l.kind}`;
    const s = sum.get(k) || { name: l.name, code: l.productCode, kind: l.kind, qty: 0, value: 0, bills: 0 };
    s.qty += Number(l.qtyBase); s.value += Number(l.value); s.bills += 1;
    sum.set(k, s);
  }
  const total = lines.reduce((t: number, l: any) => t + Number(l.value), 0);
  const from = lines.length ? day(lines[0].paidAt) : "-", to = lines.length ? day(lines[lines.length - 1].paidAt) : "-";
  return (
    <div className="cl-print">
      <style>{CSS}</style>
      <div className="bar">
        <a href="/page/purchasing/promo-claims">{tr("← กลับ")}</a>
        <button type="button" onClick={() => window.print()}>{tr("📄 พิมพ์ / บันทึก PDF")}</button>
      </div>
      <div className="page">
        <div className="head">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/sangthong.png" alt="" />
            <br /><b>{tr("คลังยาแสงทองเภสัช")}</b>
          </div>
          <div className="doc">
            <h1>{tr("ใบเบิกของแถมคืน")}</h1>
            PROMOTION CLAIM
            <br />{tr("เลขที่")} <b>{c.no}</b>
            <br />{tr("วันที่")} {day(c.createdAt)}
            <br />{tr("สถานะ:")} {STATUS[c.status] || c.status}
            {c.status === "voided" && <><br /><span className="stamp">{tr("ยกเลิก")}</span></>}
          </div>
        </div>
        <div className="parties">
          <div><span>{tr("ถึงบริษัท")}</span><br /><b>{c.supplier.name}</b><br />{tr("รหัส")} {c.supplier.code}{c.supplier.taxId ? ` · ${tr("เลขผู้เสียภาษี")} ${c.supplier.taxId}` : ""}</div>
          <div><span>{tr("รายการของแถมที่แจกลูกค้า")}</span><br />{tr("ช่วงวันที่")} {from} – {to}<br />{tr("จำนวน")} {lines.length} {tr("รายการ")}{c.note ? <><br />{c.note}</> : null}</div>
        </div>
        <h3>{tr("สรุปต่อสินค้า")}</h3>
        <table>
          <thead><tr><th>#</th><th>{tr("สินค้า")}</th><th className="n">{tr("จำนวน (หน่วยเล็กสุด)")}</th><th>{tr("ขอคืนเป็น")}</th><th className="n">{tr("มูลค่า (บาท)")}</th></tr></thead>
          <tbody>
            {Array.from(sum.values()).map((s, i) => <tr key={i}><td>{i + 1}</td><td>{s.name} <small>{s.code}</small></td><td className="n">{fq(s.qty)}</td><td>{s.kind === "money" ? tr("เงิน") : tr("ของ")}</td><td className="n">{fmt(s.value)}</td></tr>)}
            <tr><td colSpan={4} className="n"><b>{tr("รวม")}</b></td><td className="n"><b>{fmt(total)}</b></td></tr>
          </tbody>
        </table>
        <h3>{tr("รายละเอียดทุกบิล")}</h3>
        <table className="small">
          <thead><tr><th>{tr("วันที่")}</th><th>{tr("บิล")}</th><th>{tr("ร้าน")}</th><th>{tr("โปร")}</th><th>{tr("ของแถม")}</th><th className="n">{tr("จำนวน")}</th><th className="n">{tr("มูลค่า")}</th></tr></thead>
          <tbody>
            {lines.map((l: any) => <tr key={l.id}><td>{day(l.paidAt)}</td><td>{l.saleDocNo}</td><td>{l.customerName || tr("ลูกค้าทั่วไป")}</td><td>{l.promoNo}</td><td>{l.name}</td><td className="n">{fq(l.qtyBase)}</td><td className="n">{fmt(l.value)}</td></tr>)}
          </tbody>
        </table>
        <div className="sign">
          <div>{tr("ผู้จัดทำ")}<br /><br />{c.createdBy}</div>
          <div>{tr("ผู้อนุมัติ")}</div>
          <div>{tr("ผู้รับเรื่อง (บริษัท)")}</div>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.cl-print { min-height: 100vh; background: #e9eeec; color: #14211d; font-family: "Noto Sans Thai", "Sarabun", system-ui, sans-serif; }
.cl-print .bar { display: flex; justify-content: space-between; padding: 12px 16px; background: #0e8c72; color: #fff; }
.cl-print .bar a { color: #fff; }
.cl-print .bar button { border: none; background: #fff; color: #0b6b56; font-weight: 600; border-radius: 8px; padding: 8px 14px; cursor: pointer; font-family: inherit; }
.cl-print .page { width: 210mm; max-width: calc(100% - 24px); margin: 12px auto 30px; background: #fff; padding: 14mm; box-sizing: border-box; }
.cl-print .head { display: flex; justify-content: space-between; border-bottom: 2px solid #0e8c72; padding-bottom: 10px; font-size: .82rem; line-height: 1.55; }
.cl-print .head img { height: 54px; }
.cl-print .doc { text-align: right; }
.cl-print .doc h1 { margin: 0 0 4px; font-size: 1.3rem; color: #0b6b56; }
.cl-print .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; font-size: .82rem; }
.cl-print .parties div { border: 1px solid #d6dfdb; border-radius: 6px; padding: 8px 10px; }
.cl-print .parties span { color: #6b7a74; }
.cl-print h3 { font-size: .9rem; margin: 14px 0 6px; }
.cl-print table { width: 100%; border-collapse: collapse; font-size: .8rem; }
.cl-print table.small { font-size: .72rem; }
.cl-print th, .cl-print td { border: 1px solid #d6dfdb; padding: 4px 6px; vertical-align: top; }
.cl-print th { background: #eef4f1; text-align: left; }
.cl-print .n { text-align: right; white-space: nowrap; }
.cl-print .sign { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 40px; font-size: .8rem; text-align: center; }
.cl-print .sign div { border-top: 1px solid #14211d; padding-top: 4px; }
.cl-print .stamp { display: inline-block; border: 1.5px solid #c0392b; color: #c0392b; border-radius: 4px; padding: 0 6px; font-weight: 700; }
@media print {
  @page { size: A4; margin: 0; }
  .cl-print { background: #fff; }
  .cl-print .bar { display: none; }
  .cl-print .page { margin: 0; width: auto; max-width: none; }
}
`;
