"use client";
// เอกสารใบสั่งซื้อ A4 (prototype po-doc.html) — กด "พิมพ์ / บันทึก PDF" แล้วเลือก "บันทึกเป็น PDF"
// อยู่นอก /page เพื่อไม่ติดเมนู/แถบด้านข้างตอนพิมพ์ — ยังต้อง login (token ของ core)
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { day, PO_STATUS } from "@/app/lib/pif/labels";
import { useProductNames, useSuppliers } from "@/app/lib/pif/pickers";

const fmt = (v: number, d = 2) => Number(v || 0).toLocaleString("th-TH", { minimumFractionDigits: d, maximumFractionDigits: d });
const fq = (v: number) => Number(v || 0).toLocaleString("th-TH", { maximumFractionDigits: 3 });

export default function PoPrint() {
  const { poid } = useParams() as { poid: string };
  const { status } = useSession();
  const api = usePif();
  const { data: po, loading } = useLoad<any>(() => (api.ready ? api.purchasing.get(`/pos/${poid}`) : null), [api, poid]);
  const { byId } = useSuppliers();
  const names = useProductNames((po?.lines || []).map((l: any) => l.proId));
  useEffect(() => { if (po) document.title = tr("{0} — ใบสั่งซื้อ", po.no); }, [po]);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);

  if (!po) return <div style={{ padding: 40, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบใบสั่งซื้อ") : tr("กำลังโหลด…")}</div>;
  const sup = byId[po.supplierId] || po.supplier;
  const dep = sup?.departments?.find((d: any) => d.id === po.departmentId);
  const rep = dep?.reps?.[0];
  const approved = !["draft", "pending_approval", "cancelled"].includes(po.status);
  const lines = (po.lines || []).slice().sort((a: any, b: any) => a.lineNo - b.lineNo);
  const sub = Number(po.totals?.total) || 0;
  const vat = sup?.vat === false ? 0 : Math.round(sub * 0.07 * 100) / 100;
  const etas = Array.from(new Set(lines.filter((l: any) => l.eta).map((l: any) => day(l.eta))));

  return (
    <div className="po-print">
      <style>{CSS}</style>
      <div className="bar">
        <a href={`/page/purchasing/pos/${po.id}`}>{tr("← กลับไปหน้าใบสั่งซื้อ")}</a>
        <button type="button" onClick={() => window.print()}>{tr("📄 พิมพ์ / บันทึก PDF")}</button>
      </div>
      <p className="note">{tr("กดปุ่มด้านบน แล้วเลือกปลายทาง \"บันทึกเป็น PDF\" เพื่อได้ไฟล์ PDF ส่งผู้แทน")}</p>
      <div className="page">
        <div className="head">
          <div className="shop">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/sangthong.png" alt="" />
            <br />
            <b>{tr("คลังยาแสงทองเภสัช")}</b>
          </div>
          <div className="doc">
            <h1>{tr("ใบสั่งซื้อ")}</h1>
            PURCHASE ORDER
            <br />{tr("เลขที่")}{" "}<b>{po.no}</b>
            <br />{tr("วันที่")}{" "}{day(po.approvedAt || po.createdAt)}
            <br />{tr("สถานะ:")}{" "}{PO_STATUS[po.status]?.label || po.status}
            {!approved && <><br /><span className="stamp">{po.status === "cancelled" ? tr("ยกเลิก") : tr("ยังไม่อนุมัติ")}</span></>}
            {po.isRetro && <><br /><span className="stamp">{tr("รับของไม่มี PO")}</span></>}
          </div>
        </div>
        <div className="parties">
          <div>
            <span>{tr("ผู้ขาย")}</span>
            <br /><b>{sup ? `${sup.code} ${sup.name}` : po.supplierId}</b>
            {dep && <><br />{tr("แผนก")}{" "}{dep.name}</>}
            {rep && <><br />{tr("ผู้แทน")}{" "}{rep.name}{rep.lineId ? ` (LINE ${rep.lineId})` : ""}{rep.phone ? tr(" โทร {0}", rep.phone) : ""}</>}
          </div>
          <div>
            <span>{tr("เงื่อนไข")}</span>
            <br />{tr("เครดิต")}{" "}{sup?.creditDays ?? 0}{" "}{tr("วัน ·")}{" "}{sup?.payMode === "monthly" ? tr("รวมจ่ายรายเดือน") : tr("จ่ายรายใบ")}
            <br />{tr("ส่งของที่: คลังยาแสงทองเภสัช")}{etas.length > 0 && <><br />{tr("กำหนดส่ง:")}{" "}{etas.join(", ")}</>}
          </div>
        </div>
        <table>
          <thead>
            <tr><th className="n">#</th><th>{tr("รหัส")}</th><th>{tr("รายการ")}</th><th className="n">{tr("จำนวน")}</th><th className="n">{tr("แถม")}</th><th className="n">{tr("ราคา/หน่วย")}</th><th className="n">{tr("จำนวนเงิน")}</th></tr>
          </thead>
          <tbody>
            {lines.map((l: any, i: number) => {
              const u = Number(l.unitNum) || 1;
              const out = l.closed && !Number(l.receivedBase);
              return (
                <tr key={l.id} style={out ? { color: "#999", textDecoration: "line-through" } : undefined}>
                  <td className="n">{i + 1}</td>
                  <td>{l.proId}</td>
                  <td>
                    {names[l.proId] || l.proId}
                    {l.freeOfLineId && !l.note && <><br /><small>{tr("ของแถมจากดีล")}</small></>}
                    {l.dealSnapshot?.name && <><br /><small>{tr("ดีล")}{" "}{l.dealSnapshot.name}</small></>}
                    {l.note && <><br /><small>{l.note}</small></>}
                  </td>
                  <td className="n">{fq(Number(l.qtyBase) / u)} {l.unitName}</td>
                  <td className="n">{Number(l.freeBase) ? (Number.isInteger(Number(l.freeBase) / u) ? `${fq(Number(l.freeBase) / u)} ${l.unitName}` : tr("{0} หน่วยย่อย", fq(Number(l.freeBase)))) : "-"}</td>
                  <td className="n">{fmt(Number(l.netPrice) * u)}</td>
                  <td className="n">{out ? "-" : fmt(Number(l.qtyBase) * Number(l.netPrice))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <table className="tot">
          <tbody>
            {po.payCash && (
              <>
                <tr><td>{tr("รวมก่อนส่วนลดเงินสด")}</td><td className="n">{fmt(po.totals?.gross)}</td></tr>
                <tr><td>{tr("ส่วนลดเงินสด")}{" "}{po.totals?.cashPct}{tr("% (จ่ายเงินสด/จ่ายเร็ว)")}</td><td className="n">−{fmt(po.totals?.cashDisc)}</td></tr>
              </>
            )}
            <tr><td>{tr("รวมเป็นเงิน")}</td><td className="n">{fmt(sub)}</td></tr>
            {sup?.vat !== false && <tr><td>{tr("ภาษีมูลค่าเพิ่ม 7%")}</td><td className="n">{fmt(vat)}</td></tr>}
            <tr><td>{tr("รวมทั้งสิ้น")}</td><td className="n">{fmt(sub + vat)}</td></tr>
          </tbody>
        </table>
        {po.promoText && <div className="rem">{tr("โปรโมชั่นที่ตกลง:")}{" "}{po.promoText}</div>}
        {po.note && <div className="rem">{tr("หมายเหตุ:")}{" "}{po.note}</div>}
        <div className="sign">
          <div>{tr("ผู้จัดทำ")}<br />{po.createdBy}</div>
          <div>{tr("ผู้อนุมัติ")}<br />{po.approvedBy ? `${po.approvedBy} · ${day(po.approvedAt)}` : " "}</div>
          <div>{tr("ผู้แทนรับทราบ")}<br />{rep?.name || " "}</div>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.po-print { min-height: 100vh; background: #e9eeec; color: #14211d; font-family: "Noto Sans Thai", "Sarabun", "Thonburi", system-ui, -apple-system, "Segoe UI", sans-serif; }
.po-print .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; padding: 12px 16px; background: #0e8c72; color: #fff; }
.po-print .bar a { color: #fff; }
.po-print .bar button { border: none; background: #fff; color: #0b6b56; font-family: inherit; font-weight: 600; border-radius: 8px; padding: 8px 14px; cursor: pointer; }
.po-print .note { max-width: 210mm; margin: 10px auto 0; font-size: .82rem; color: #5b6a64; padding: 0 12px; }
.po-print .page { width: 210mm; max-width: calc(100% - 24px); min-height: 280mm; margin: 12px auto 30px; background: #fff; padding: 14mm 14mm 16mm; box-sizing: border-box; box-shadow: 0 4px 18px rgba(0,0,0,.08); }
.po-print .head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #0e8c72; padding-bottom: 10px; }
.po-print .head img { height: 54px; }
.po-print .shop b { font-size: 1.1rem; }
.po-print .shop, .po-print .doc { font-size: .82rem; line-height: 1.55; }
.po-print .doc { text-align: right; }
.po-print .doc h1 { margin: 0 0 4px; font-size: 1.3rem; color: #0b6b56; }
.po-print .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; font-size: .82rem; }
.po-print .parties div { border: 1px solid #d6dfdb; border-radius: 6px; padding: 8px 10px; }
.po-print .parties span { color: #6b7a74; }
.po-print table { width: 100%; border-collapse: collapse; font-size: .8rem; }
.po-print th, .po-print td { border: 1px solid #d6dfdb; padding: 5px 6px; vertical-align: top; }
.po-print th { background: #eef4f1; text-align: left; }
.po-print td.n, .po-print th.n { text-align: right; white-space: nowrap; }
.po-print .tot { margin-left: auto; width: 46%; margin-top: 8px; font-size: .84rem; }
.po-print .tot td { border: none; padding: 3px 6px; }
.po-print .tot tr:last-child td { border-top: 1.5px solid #14211d; font-weight: 700; }
.po-print .rem { font-size: .8rem; margin-top: 10px; }
.po-print .sign { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 34px; font-size: .8rem; text-align: center; }
.po-print .sign div { border-top: 1px solid #14211d; padding-top: 4px; }
.po-print .stamp { display: inline-block; border: 1.5px solid #c0392b; color: #c0392b; border-radius: 4px; padding: 0 6px; font-size: .75rem; font-weight: 700; }
@media print {
  @page { size: A4; margin: 0; }
  .po-print { background: #fff; }
  .po-print .bar, .po-print .note { display: none; }
  .po-print .page { box-shadow: none; margin: 0; width: auto; max-width: none; min-height: 0; }
}
`;
