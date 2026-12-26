"use client";
// ใบกำกับภาษีเต็มรูป A4 (ม.86/4) — ต้นฉบับ + สำเนา · รายการ/ยอด/VAT จากบิลขายเดิม (ใบรวมหลายบิล: แยกหัวข้อตามบิล ยอดรวมจาก totals) · ใบที่ยกเลิกพิมพ์ได้พร้อมตรายกเลิก
// อยู่นอก /page เพื่อไม่ติดเมนูตอนพิมพ์ — ยังต้อง login
import { tr } from "@/app/lib/pif/i18n";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { baht } from "@/app/lib/pif/pos";
import { PrintOrder, PrintOrderPicker, sortLines, usePrintOrder } from "@/app/lib/pif/print-order";

const d = (v: any) => (v ? new Date(v).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" }) : "");
const branchText = (no?: string | null) => (!no ? "" : no === "00000" ? tr("สำนักงานใหญ่") : tr("สาขาที่ {0}", no));

export default function PosTaxInvoice() {
  const { id } = useParams() as { id: string };
  const { status } = useSession();
  const api = usePif();
  // หลายใบในครั้งเดียว (ออกแยกทีละบิล — SRC-0115): /print/pos-tax-invoice/<id1>,<id2>,… พิมพ์ต่อกันตามลำดับ
  const ids = decodeURIComponent(id).split(",").filter(Boolean).slice(0, 100);
  const { data: list, loading } = useLoad<any[]>(() => (api.ready ? Promise.all(ids.map((x) => api.sales.get(`/tax-invoices/${x}`).then((r: any) => r.data))).then((data) => ({ data })) : null) as any, [api, id]);
  const po = usePrintOrder(api);
  useEffect(() => { if (status === "unauthenticated") location.href = `/signin?callbackUrl=${encodeURIComponent(location.href)}`; }, [status]);
  useEffect(() => {
    if (!list?.length || !po.ready) return;
    document.title = list.map((t) => t.docNo).join(", ");
    // ดูตัวอย่างก่อน แล้วกดปุ่ม "พิมพ์" เอง (ไม่พิมพ์อัตโนมัติ)
  }, [list, po.ready]);
  if (!list?.length) return <div style={{ padding: 20, fontFamily: "sans-serif" }}>{api.ready && !loading ? tr("ไม่พบใบกำกับภาษี") : tr("กำลังโหลด…")}</div>;
  return (
    <div className="ti">
      <style>{CSS}</style>
      <div className="bar"><button type="button" onClick={() => window.print()}>{tr("พิมพ์")}</button> <button type="button" onClick={() => window.close()}>{tr("ปิด")}</button><PrintOrderPicker order={po.order} onChange={po.change} />{list.length > 1 && <span style={{ marginLeft: 12 }}>{tr("{0} ใบ", list.length)}</span>}</div>
      {list.map((t) => <Invoice key={t.id} t={t} order={po.order} />)}
    </div>
  );
}

function Invoice({ t, order }: { t: any; order: PrintOrder }) {
  const bills: any[] = t.bills?.length ? t.bills : [t.sale];
  const s = t.totals || { itemsTotal: t.sale.itemsTotal, discount: Number(t.sale.billDiscount) + Number(t.sale.pointsDiscount) + Number(t.sale.promoDiscount || 0), vatAmount: t.sale.vatAmount, exemptAmount: t.sale.exemptAmount, total: t.sale.total, rounding: t.sale.rounding };
  const multi = bills.length > 1;
  const b = t.branch || {};
  const exempt = Number(s.exemptAmount) || 0;
  const vatable = Math.round((Number(s.total) - Number(s.vatAmount) - exempt) * 100) / 100;
  // ชำระโดย: รวมตามช่องทางทุกบิล
  const pay = new Map<string, number>();
  // บิลที่แก้ประเภทการชำระ → ใช้ยอดหลังแก้ (paymentNet)
  for (const x of bills) for (const p of x.paymentNet ? x.paymentNet.map((n: any) => ({ methodName: n.name, amount: n.amount })) : x.payments || []) pay.set(p.methodName, Math.round(((pay.get(p.methodName) || 0) + Number(p.amount)) * 100) / 100);
  let n = 0;
  const copy = (label: string) => (
    <div className="page" key={label}>
      {t.status === "voided" && <div className="void">{tr("ยกเลิก")}</div>}
      <div className="head">
        <div>
          <div className="shop">{b.legalName || b.name}</div>
          <div>{b.address}</div>
          <div>{tr("เลขประจำตัวผู้เสียภาษี")} {b.taxId} {branchText(b.branchNo)}</div>
          {b.phone && <div>{tr("โทร")} {b.phone}</div>}
        </div>
        <div className="titlebox">
          <div className="title">{tr("ใบกำกับภาษี / ใบเสร็จรับเงิน")}</div>
          <div className="sub">{tr("TAX INVOICE / RECEIPT")}</div>
          <div className="copy">{label}</div>
        </div>
      </div>
      <table className="meta"><tbody>
        <tr>
          <td className="buyer">
            {t.customerId && bills[0]?.customerCode && <div><b>{tr("รหัสลูกค้า")}</b> {bills[0].customerCode}</div>}
            <div><b>{tr("ผู้ซื้อ")}</b> {t.buyerName}</div>
            <div>{t.buyerAddress}</div>
            <div>{t.buyerTaxId ? `${tr("เลขประจำตัวผู้เสียภาษี")} ${t.buyerTaxId} ${branchText(t.buyerBranchNo)}` : ""}</div>
          </td>
          <td className="doc">
            <div><b>{tr("เลขที่")}</b> {t.docNo}</div>
            <div><b>{tr("วันที่")}</b> {d(t.issuedAt)}</div>
            {multi
              ? <div><b>{tr("อ้างอิงบิล {0} ใบ", bills.length)}</b> {bills.map((x) => x.docNo).join(", ")}</div>
              : <div><b>{tr("อ้างอิงบิล")}</b> {bills[0].docNo} ({d(bills[0].paidAt)})</div>}
          </td>
        </tr>
      </tbody></table>
      <table className="lines">
        <thead><tr><th>#</th><th>{tr("รายการ")}</th><th>{tr("จำนวน")}</th><th>{tr("ราคา/หน่วย")}</th><th>{tr("ส่วนลด/หน่วย")}</th><th>{tr("จำนวนเงิน")}</th></tr></thead>
        <tbody>
          {bills.map((x) => [
            multi && <tr key={x.id} className="bill"><td colSpan={6}>{tr("บิล {0} ({1}) — {2} บาท", x.docNo, d(x.paidAt), baht(x.total))}</td></tr>,
            ...sortLines(x.lines, order).map((l: any) => (
            <tr key={l.id}><td>{++n}</td><td>{l.productCode ? `${l.productCode} ` : ""}{l.name}{Number(l.vatRate) === 0 ? ` (${tr("ยกเว้น VAT")})` : ""}</td><td className="r">{Number(l.qty)} {l.unitName}</td><td className="r">{baht(l.unitPrice)}</td><td className="r">{Number(l.discountPerUnit) ? baht(l.discountPerUnit) : ""}</td><td className="r">{baht(Number(l.lineTotal))}</td></tr>
            )),
          ])}
        </tbody>
      </table>
      <table className="sum"><tbody>
        <tr><td>{tr("รวมเป็นเงิน")}</td><td className="r">{baht(s.itemsTotal)}</td></tr>
        {Number(s.discount) > 0 && <tr><td>{tr("ส่วนลด")}</td><td className="r">{baht(s.discount)}</td></tr>}
        <tr><td>{tr("มูลค่าสินค้าที่เสียภาษี (ก่อน VAT)")}</td><td className="r">{baht(vatable)}</td></tr>
        {exempt > 0 && <tr><td>{tr("มูลค่าสินค้ายกเว้นภาษี")}</td><td className="r">{baht(exempt)}</td></tr>}
        <tr><td>{tr("ภาษีมูลค่าเพิ่ม 7%")}</td><td className="r">{baht(s.vatAmount)}</td></tr>
        <tr className="total"><td>{tr("จำนวนเงินรวมทั้งสิ้น")}</td><td className="r">{baht(s.total)}</td></tr>
      </tbody></table>
      <div className="pay">{tr("ชำระโดย")}: {Array.from(pay).map(([m, a]) => `${m} ${baht(a)}`).join(", ")}{Number(s.rounding) ? ` · ${tr("ปัดเศษ")} ${baht(s.rounding)}` : ""}</div>
      {t.status === "voided" && <div className="pay">{tr("ยกเลิกเมื่อ {0} โดย {1}: {2}", d(t.voidedAt), t.voidedBy, t.voidReason)}</div>}
      <div className="sign">
        <div>............................................<br />{tr("ผู้รับเงิน")}<br />{tr("วันที่")} ......../......../........</div>
        <div>............................................<br />{tr("ผู้มีอำนาจลงนาม")}</div>
      </div>
    </div>
  );
  return (
    <>
      {copy(tr("ต้นฉบับ"))}
      {copy(tr("สำเนา"))}
    </>
  );
}

const CSS = `
@page { size: A4; margin: 12mm; }
body { margin: 0; }
.ti { font-family: sans-serif; font-size: 12px; color: #000; }
.bar { padding: 8px; }
.page { position: relative; width: 186mm; min-height: 250mm; margin: 0 auto 12px; padding: 4mm; box-sizing: border-box; page-break-after: always; break-after: page; }
.ti > .page:last-of-type { page-break-after: auto; break-after: auto; }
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
.lines .bill td { background: #fafafa; font-weight: 700; }
.r { text-align: right; white-space: nowrap; }
.sum { width: 55%; margin: 8px 0 0 auto; }
.sum td { padding: 3px 6px; }
.sum .total td { border-top: 1px solid #000; border-bottom: 3px double #000; font-weight: 700; font-size: 14px; }
.pay { margin-top: 8px; }
.sign { display: flex; justify-content: space-around; margin-top: 40px; text-align: center; line-height: 1.8; }
.void { position: absolute; top: 40%; left: 15%; font-size: 90px; color: rgba(207, 19, 34, 0.25); transform: rotate(-25deg); font-weight: 700; pointer-events: none; }
@media print { html, body { margin: 0; } .bar { display: none; } .page { margin: 0; } }
`;
