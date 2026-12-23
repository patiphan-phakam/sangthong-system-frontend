"use client";
// รายงานลูกหนี้ค้างชำระ แบบ Membersoft "รายละเอียดลูกหนี้" (VAL-0025 R23-A1) — ใช้ร่วมหน้าจอ /page/ar/outstanding กับหน้าพิมพ์ /print/ar-outstanding
// API: GET /ar/reports/outstanding?q&customerType&province&district&line&salesRep&channel&overdue=1 (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { day, money } from "@/app/lib/pif/labels";

export const OUTSTANDING_FILTERS = ["q", "customerType", "province", "district", "line", "salesRep", "channel", "overdue"] as const;
export type OutstandingFilter = Partial<Record<(typeof OUTSTANDING_FILTERS)[number], string>>;
export const cleanFilter = (f: OutstandingFilter) => Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as OutstandingFilter;

const RED = "#cf1322";
const m = (v: number) => (Math.abs(v) > 0.005 ? money(v) : "");
const SRC: Record<string, string> = { opening: "ยกมา", pos: "หน้าร้าน", pos_return: "รับคืนหน้าร้าน", advance: "รับล่วงหน้า", returns_cn: "CN ระบบคืน", cheque_return: "เช็คคืน", core_bill: "บิลส่ง", web: "เว็บ", manual: "ตั้งเอง" };
export const billNote = (b: any) => [b.kind === "credit" ? tr("เครดิต/ใบลดหนี้") : null, SRC[b.source] ? tr(SRC[b.source]) : b.source, b.daysOver ? tr("เกิน {0} วัน", b.daysOver) : null, b.note].filter(Boolean).join(" · ");

// ตารางจัดกลุ่มตามรหัสลูกค้า: หัวกลุ่ม → บิล → รวมต่อร้าน · ท้ายสุด รวมทั้งรายงาน
export function OutstandingTable({ d, print = false }: { d: any; print?: boolean }) {
  const labels: string[] = d?.labels || [];
  const cols = 5 + labels.length;
  const cell = (v: number, red = false) => <td className="num" style={red && v > 0.005 ? { color: RED } : undefined}>{m(v)}</td>;
  return (
    <table className={`ar-os${print ? " print" : ""}`}>
      <thead>
        <tr>
          <th style={{ width: 130 }}>{tr("#บิล")}</th>
          <th style={{ width: 82 }}>{tr("วันที่บิล")}</th>
          <th style={{ width: 82 }}>{tr("ครบกำหนด")}</th>
          <th className="num">{tr("จำนวนเงิน")}</th>
          <th className="num">{tr("ในกำหนด")}</th>
          {labels.map((l) => <th key={l} className="num">{tr("เกิน")} {l}</th>)}
          <th>{tr("หมายเหตุ")}</th>
        </tr>
      </thead>
      <tbody>
        {(d?.rows || []).map((c: any) => [
          <tr key={c.customerCode} className="grp">
            <td colSpan={cols + 1}>
              <b>{c.customerCode}</b>{c.legacyCode && c.legacyCode !== c.customerCode ? ` (${c.legacyCode})` : ""} <b>{c.customerName}</b>
              <span className="sub">{[c.typeName, [c.district, c.province].filter(Boolean).join(" "), c.line ? `${tr("สาย")} ${c.line}` : null, c.salesRep ? `${tr("ผู้ดูแล")} ${c.salesRep}` : null].filter(Boolean).join(" · ")}</span>
            </td>
          </tr>,
          ...c.bills.map((b: any) => (
            <tr key={b.id} className={b.kind === "credit" ? "credit" : undefined}>
              <td>{b.docNo}</td>
              <td>{day(b.billDate)}</td>
              <td style={b.daysOver ? { color: RED } : undefined}>{b.kind === "credit" ? "" : day(b.dueDate)}</td>
              <td className="num">{money(b.remaining)}</td>
              {cell(b.bucket === null ? b.remaining : 0)}
              {labels.map((_, i) => <td key={i} className="num" style={{ color: RED }}>{b.bucket === i ? money(b.remaining) : ""}</td>)}
              <td className="note">{billNote(b)}</td>
            </tr>
          )),
          <tr key={c.customerCode + ":sum"} className="sum">
            <td colSpan={3}>{tr("รวม")} {c.customerCode} ({tr("{0} บิล", c.bills.length)})</td>
            <td className="num">{money(c.total)}</td>
            {cell(c.notDue)}
            {c.buckets.map((v: number, i: number) => <td key={i} className="num" style={v > 0.005 ? { color: RED } : undefined}>{m(v)}</td>)}
            <td />
          </tr>,
        ])}
      </tbody>
      {d?.totals && (
        <tfoot>
          <tr className="total">
            <td colSpan={3}>{tr("รวมทั้งรายงาน")} · {tr("{0} ร้าน {1} บิล", d.totals.customers, d.totals.bills)}</td>
            <td className="num">{money(d.totals.total)}</td>
            {cell(d.totals.notDue)}
            {d.totals.buckets.map((v: number, i: number) => <td key={i} className="num" style={v > 0.005 ? { color: RED } : undefined}>{m(v)}</td>)}
            <td />
          </tr>
        </tfoot>
      )}
      <style jsx>{`
        .ar-os { width: 100%; border-collapse: collapse; font-size: 13px; }
        .ar-os.print { font-size: 11px; }
        .ar-os :global(th) { background: #fafafa; border-bottom: 1px solid #d9d9d9; padding: 4px 6px; text-align: left; white-space: nowrap; }
        .ar-os :global(td) { padding: 3px 6px; border-bottom: 1px solid #f5f5f5; vertical-align: top; }
        .ar-os :global(.num) { text-align: right; white-space: nowrap; }
        .ar-os :global(.grp td) { background: #f0f5ff; border-top: 1px solid #d6e4ff; padding-top: 6px; }
        .ar-os :global(.grp .sub) { color: #8c8c8c; margin-left: 12px; font-size: 12px; }
        .ar-os :global(.sum td) { font-weight: 600; border-bottom: 1px solid #d9d9d9; }
        .ar-os :global(.total td) { font-weight: 700; border-top: 2px solid #000; background: #fafafa; }
        .ar-os :global(.credit td) { color: #389e0d; }
        .ar-os :global(.note) { color: #8c8c8c; font-size: 12px; }
        .ar-os.print :global(.grp td) { background: #f2f2f2; }
        .ar-os.print :global(tr) { break-inside: avoid; }
      `}</style>
    </table>
  );
}

export function outstandingCsv(d: any) {
  const labels: string[] = d?.labels || [];
  const rows: any[][] = [[tr("รหัสลูกค้า"), tr("ชื่อ"), tr("ประเภท"), tr("อำเภอ"), tr("จังหวัด"), tr("สาย"), tr("#บิล"), tr("วันที่บิล"), tr("ครบกำหนด"), tr("จำนวนเงิน"), tr("ในกำหนด"), ...labels.map((l) => `${tr("เกิน")} ${l}`), tr("หมายเหตุ")]];
  for (const c of d?.rows || []) for (const b of c.bills)
    rows.push([c.customerCode, c.customerName, c.typeName || "", c.district || "", c.province || "", c.line || "", b.docNo, b.billDate, b.kind === "credit" ? "" : b.dueDate, b.remaining, b.bucket === null ? b.remaining : 0, ...labels.map((_, i) => (b.bucket === i ? b.remaining : 0)), billNote(b)]);
  const s = "\uFEFF" + rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([s], { type: "text/csv;charset=utf-8" }));
  a.download = `ar-outstanding-${d.asOf}.csv`;
  a.click();
}
