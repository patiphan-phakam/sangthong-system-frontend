"use client";
// รายงานขายหน้าร้าน — ยอดตามวัน/เดือน/ชั่วโมง/วันในสัปดาห์/พนักงาน/เครื่อง/กะ/ลูกค้า/ช่องทางชำระ/สินค้า/หมวด/ยี่ห้อ (สิทธิ์ pos.report)
// กราฟแท่งทำด้วย div (ไม่มีไลบรารีกราฟใน repo) · เทียบช่วงก่อนหน้า = ยาวเท่ากัน ติดกันก่อนวันเริ่ม
// วันที่ = วันที่ชำระ (เวลาไทย) · บิลยกเลิกไม่รวมในยอด แสดงแยก · ทุน = ทุนเฉลี่ย ณ ตอนขาย (ก่อน VAT)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, DatePicker, Input, Radio, Select, Space, Table, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useState } from "react";
import { useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { baht } from "@/app/lib/pif/pos";
import { StatRow } from "@/app/lib/pif/stat-row";
import { tableEmpty } from "@/app/lib/pif/table-ui";
import { NoAccess } from "@/app/lib/pif/load-state";
import { UI } from "@/config/theme";

const GROUPS = [
  { value: "day", label: tr("วัน") }, { value: "month", label: tr("เดือน") }, { value: "hour", label: tr("ชั่วโมง") }, { value: "weekday", label: tr("วันในสัปดาห์") },
  { value: "seller", label: tr("พนักงาน") }, { value: "terminal", label: tr("เครื่อง") }, { value: "shift", label: tr("กะ") }, { value: "customer", label: tr("ลูกค้า") },
  { value: "method", label: tr("ช่องทางชำระ") }, { value: "product", label: tr("สินค้า") }, { value: "category", label: tr("หมวด") }, { value: "brand", label: tr("ยี่ห้อ") },
];
const CATEGORY_TYPES = [{ value: "THERAPEUTIC", label: tr("กลุ่มการรักษา") }, { value: "BODY_SYSTEM", label: tr("ระบบร่างกาย") }, { value: "SYMPTOM", label: tr("อาการ") }, { value: "MARKETING", label: tr("การตลาด") }, { value: "CUSTOM", label: tr("กำหนดเอง") }];
const TIME_GROUPS = ["day", "month", "hour", "weekday"];

// กราฟแท่งแนวนอน: มุมมองเวลาเรียงตามเวลา, อื่น ๆ 20 อันดับแรกตามยอด
function Bars({ rows, label }: { rows: any[]; label: (r: any) => string }) {
  const max = Math.max(...rows.map((r) => Math.abs(Number(r.total) || 0)), 0);
  if (!rows.length || !max) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      {rows.map((r) => (
        <div key={r.key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, lineHeight: "20px" }}>
          {/* ป้ายกว้างสูงสุด 180px แต่หดได้บนจอแคบ ไม่ดันกราฟล้นจอ */}
          <div style={{ flex: "0 1 180px", minWidth: 72, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "right" }} title={label(r)}>{label(r)}</div>
          <div style={{ flex: 1, minWidth: 40, background: UI.bgLayout, height: 14, borderRadius: 2 }}>
            <div style={{ width: `${(Math.abs(Number(r.total) || 0) / max) * 100}%`, height: "100%", background: Number(r.total) < 0 ? UI.danger : UI.primary, borderRadius: 2 }} />
          </div>
          <div className="tnum" style={{ flex: "0 0 96px", textAlign: "right" }}>{baht(r.total)}</div>
        </div>
      ))}
    </div>
  );
}
// เปลี่ยนแปลงเทียบช่วงก่อน (%)
const delta = (cur: number, prev?: number) => {
  if (prev === undefined || prev === null) return null;
  if (!prev) return cur ? <span style={{ fontSize: 12, color: UI.success }}>{tr("ใหม่")}</span> : null;
  const p = ((cur - prev) / Math.abs(prev)) * 100;
  return <span style={{ fontSize: 12, color: p >= 0 ? UI.success : UI.danger }}>{p >= 0 ? "▲" : "▼"} {Math.abs(p).toFixed(1)}% {tr("จากช่วงก่อน")}</span>;
};
const WEEKDAY = ["", tr("จันทร์"), tr("อังคาร"), tr("พุธ"), tr("พฤหัสบดี"), tr("ศุกร์"), tr("เสาร์"), tr("อาทิตย์")];
const PRESETS: { label: string; value: [Dayjs, Dayjs] }[] = [
  { label: tr("วันนี้"), value: [dayjs(), dayjs()] },
  { label: tr("เมื่อวาน"), value: [dayjs().subtract(1, "day"), dayjs().subtract(1, "day")] },
  { label: tr("7 วันล่าสุด"), value: [dayjs().subtract(6, "day"), dayjs()] },
  { label: tr("เดือนนี้"), value: [dayjs().startOf("month"), dayjs()] },
  { label: tr("เดือนที่แล้ว"), value: [dayjs().subtract(1, "month").startOf("month"), dayjs().subtract(1, "month").endOf("month")] },
];
const csvCell = (v: any) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export default function PosReports() {
  const api = usePif();
  const { can, loaded } = usePerms("sales");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs(), dayjs()]);
  const [groupBy, setGroupBy] = useState("day");
  const [terminalId, setTerminalId] = useState<string | undefined>();
  const [seller, setSeller] = useState("");
  const [categoryType, setCategoryType] = useState("THERAPEUTIC");
  const [compare, setCompare] = useState(false);
  const [chart, setChart] = useState(true);
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup") : null), [api]);
  const rep = useLoad<any>(
    () => (api.ready && can("pos.report") ? api.sales.get("/reports/sales", { params: { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD"), groupBy, terminalId, seller: seller.trim() || undefined, categoryType: groupBy === "category" ? categoryType : undefined, compare: compare ? "prev" : undefined } }) : null),
    [api, range, groupBy, terminalId, seller, categoryType, compare, loaded]
  );
  if (loaded && !can("pos.report")) return <PageCard title={tr("รายงานขายหน้าร้าน")}><NoAccess what={tr("รายงานขายหน้าร้าน")} perm="pos.report" /></PageCard>;
  const d = rep.data;
  const t = d?.totals || {};
  const pt0 = d?.previous ? { total: 0, bills: 0, profit: 0, ...d.previous.totals } : undefined;
  const pt = pt0 && { ...pt0, avgBill: pt0.avgBill ?? (pt0.bills ? pt0.total / pt0.bills : 0) };
  const label = (r: any) => (groupBy === "weekday" ? tr(WEEKDAY[Number(r.key)] || r.key) : groupBy === "hour" ? `${r.key}:00–${r.key}:59` : [tr("ลูกค้าทั่วไป"), tr("ไม่ระบุยี่ห้อ"), tr("ไม่มีหมวด")].includes(r.label) ? tr(r.label) : r.label);
  const money = (v: any) => (v === undefined ? "" : baht(v));
  const isProduct = groupBy === "product" || groupBy === "category" || groupBy === "brand"; // ยอดจากรายการสินค้า
  const isGroupOfProducts = groupBy === "category" || groupBy === "brand";
  const isMethod = groupBy === "method";
  const hasRounding = !isProduct && !isMethod && !!t.rounding;
  const cols: any[] = [
    { title: tr(GROUPS.find((g) => g.value === groupBy)?.label || ""), render: (_: any, r: any) => (groupBy === "product" ? <span>{r.label} <Typography.Text type="secondary">{r.code}</Typography.Text></span> : groupBy === "shift" && r.key !== "-" ? <a onClick={() => window.open(`/print/pos-shift/${r.key}`, "_blank", "width=420,height=700")}>{label(r)}</a> : label(r)) },
    { title: tr("บิล"), dataIndex: "bills", align: "right", width: 70 },
    ...(isGroupOfProducts ? [{ title: tr("สินค้า"), dataIndex: "products", align: "right", width: 70 }] : []),
    ...(groupBy === "product" ? [{ title: tr("จำนวน (หน่วยฐาน)"), dataIndex: "qtyBase", align: "right", width: 110 }] : []),
    { title: isProduct ? tr("ยอด (ก่อนส่วนลดท้ายบิล)") : tr("ยอดขาย"), dataIndex: "total", align: "right", render: money },
    ...(!isMethod && !isProduct ? [{ title: tr("VAT"), dataIndex: "vat", align: "right", render: money }] : []),
    ...(!isMethod ? [{ title: tr("ยอดก่อน VAT"), dataIndex: "net", align: "right", render: money }] : []),
    ...(!isMethod ? [{ title: tr("ส่วนลด"), dataIndex: "discount", align: "right", render: money }] : []),
    ...(!isMethod && !isProduct ? [{ title: tr("ลดจากแต้ม"), dataIndex: "pointsDiscount", align: "right", render: money }] : []),
    ...(hasRounding ? [{ title: tr("ปัดเศษ"), dataIndex: "rounding", align: "right", render: money }] : []),
    ...(!isMethod ? [{ title: tr("ทุน"), dataIndex: "cost", align: "right", render: (v: any, r: any) => <span>{money(v)}{r.costMissing ? " *" : ""}</span> }, { title: tr("ทุนของแถม"), dataIndex: "freeCost", align: "right", render: (v: any) => (v ? money(v) : "-") }, { title: tr("กำไรขั้นต้น"), dataIndex: "profit", align: "right", render: (v: any) => <span style={{ color: v < 0 ? UI.danger : undefined }}>{money(v)}</span> }] : []),
    ...(!isProduct && !isMethod ? [{ title: tr("เฉลี่ย/บิล"), dataIndex: "avgBill", align: "right", render: money }] : []),
    ...(isMethod ? [{ title: tr("ตอนชำระ"), dataIndex: "totalAtSale", align: "right", render: money }, { title: tr("แก้การชำระ"), dataIndex: "fix", align: "right", render: (v: any) => (v ? <span style={{ color: v < 0 ? UI.danger : undefined }}>{v > 0 ? "+" : ""}{money(v)}</span> : "-") }] : []),
    ...(!isProduct ? [{ title: tr("ยกเลิก"), render: (_: any, r: any) => (r.voided ? `${r.voided} · ${baht(r.voidedTotal)}` : "-"), align: "right" }] : []),
  ];
  const exportCsv = () => {
    const data = d?.rows || [];
    const head = cols.map((c) => (typeof c.title === "string" ? c.title : ""));
    const keys = ["label", "bills", ...(isGroupOfProducts ? ["products"] : []), ...(groupBy === "product" ? ["qtyBase"] : []), "total", ...(isMethod ? ["totalAtSale", "fix"] : []), ...(!isMethod && !isProduct ? ["vat"] : []), ...(!isMethod ? ["net", "discount"] : []), ...(!isMethod && !isProduct ? ["pointsDiscount"] : []), ...(hasRounding ? ["rounding"] : []), ...(!isMethod ? ["cost", "freeCost", "profit"] : []), ...(!isProduct && !isMethod ? ["avgBill"] : []), ...(!isProduct ? ["voided"] : [])];
    const lines = [head.join(","), ...data.map((r: any) => keys.map((k) => csvCell(k === "label" ? (groupBy === "product" ? `${r.code} ${r.label}` : label(r)) : k === "voided" ? `${r.voided} / ${r.voidedTotal}` : r[k])).join(","))];
    const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pos-${groupBy}-${d.from}_${d.to}.csv`;
    a.click();
  };
  return (
    <PageCard title={tr("รายงานขายหน้าร้าน")} extra={<Button icon={<DownloadOutlined />} disabled={!d?.rows?.length} onClick={exportCsv}>{tr("ส่งออก CSV")}</Button>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={(v) => v && setRange(v as [Dayjs, Dayjs])} presets={PRESETS.map((p) => ({ label: tr(p.label), value: p.value }))} />
        <Select allowClear placeholder={tr("ทุกเครื่อง")} style={{ width: 180 }} value={terminalId} onChange={setTerminalId} options={(setup.data?.terminals || []).map((x: any) => ({ value: x.id, label: `${x.code} ${x.name}` }))} />
        <Input.Search allowClear placeholder={tr("พนักงาน (ชื่อผู้ใช้)")} style={{ width: 200 }} onSearch={setSeller} />
        <Checkbox checked={compare} onChange={(e) => setCompare(e.target.checked)}>{tr("เทียบช่วงก่อนหน้า")}</Checkbox>
        <Checkbox checked={chart} onChange={(e) => setChart(e.target.checked)}>{tr("กราฟ")}</Checkbox>
      </Space>
      <div style={{ marginBottom: 12, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <Typography.Text type="secondary">{tr("ดูยอดตาม")}</Typography.Text>
        {/* ปุ่มขึ้นบรรทัดใหม่ได้ (Segmented ล้นจอแคบ) */}
        <Radio.Group optionType="button" buttonStyle="solid" value={groupBy} onChange={(e) => setGroupBy(e.target.value)} style={{ display: "flex", flexWrap: "wrap", rowGap: 4 }} options={GROUPS.map((g) => ({ value: g.value, label: tr(g.label) }))} />
        {groupBy === "category" && <Select style={{ width: 180 }} value={categoryType} onChange={setCategoryType} options={CATEGORY_TYPES.map((c) => ({ value: c.value, label: tr(c.label) }))} />}
      </div>
      {pt && <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 8 }}>{tr("เทียบกับ {0} – {1}", dayjs(d.previous.from).format("DD/MM/YYYY"), dayjs(d.previous.to).format("DD/MM/YYYY"))}</Typography.Paragraph>}
      {/* ยอดขาย + กำไรขั้นต้นเป็นตัวหลัก ที่เหลือตัวรอง (ไม่ให้ 6 ตัวเด่นเท่ากัน) */}
      <div style={{ marginBottom: 16 }}>
        <StatRow loading={rep.loading} items={[
          { title: tr("ยอดขาย (บาท)"), value: baht(t.total ?? 0), major: true, hint: delta(t.total ?? 0, pt?.total) },
          { title: tr("กำไรขั้นต้น (บาท)"), value: baht(t.profit ?? 0), major: true, tone: (t.profit ?? 0) < 0 ? "danger" : undefined, hint: <>{delta(t.profit ?? 0, pt?.profit)}{t.freeCost > 0 && <div>{tr("หักต้นทุนของแถม {0} แล้ว", baht(t.freeCost))}</div>}</> },
          { title: tr("จำนวนบิล"), value: (t.bills ?? 0).toLocaleString(), hint: delta(t.bills ?? 0, pt?.bills) },
          { title: tr("เฉลี่ย/บิล"), value: baht(t.avgBill ?? (t.bills ? (t.total || 0) / t.bills : 0)), hint: delta(t.avgBill ?? 0, pt?.avgBill) },
          { title: tr("ส่วนลดรวม"), value: baht((t.discount ?? 0) + (t.pointsDiscount ?? 0)) },
          { title: tr("บิลยกเลิก"), value: (t.voided ?? 0).toLocaleString(), hint: t.voidedTotal ? tr("{0} บาท", baht(t.voidedTotal)) : undefined },
        ]} />
      </div>
      {t.returns?.count > 0 && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("รับคืนสินค้า {0} ใบ คืนเงิน {1} บาท (ตามวันที่ออกใบคืน — ยังไม่หักในตาราง)", t.returns.count, baht(t.returns.total))} description={t.totalAfterReturns !== undefined ? tr("ยอดขายหลังหักคืน {0} บาท", baht(t.totalAfterReturns)) + (t.profitAfterReturns !== undefined ? ` · ${tr("กำไรขั้นต้นหลังหักคืน {0} บาท", baht(t.profitAfterReturns))}` : "") : undefined} />}
      {isMethod && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ยอดตามช่องทางชำระ = เงินที่ตัดบิล (เงินสดไม่รวมเงินทอน) — กำไร/ทุนดูที่มุมมองอื่น")} />}
      {isProduct && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ยอดรายสินค้า = หลังส่วนลดรายแถว ยังไม่หักส่วนลดท้ายบิล/แต้ม จึงอาจมากกว่ายอดขายรวมเล็กน้อย")} />}
      {isGroupOfProducts && <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{groupBy === "category" ? tr("หมวด = หมวดหลักของประเภทที่เลือก (ไม่มีหมวดหลักใช้หมวดแรก) ตามข้อมูลสินค้าปัจจุบัน") : tr("ยี่ห้อตามข้อมูลสินค้าปัจจุบัน")}</Typography.Paragraph>}
      {hasRounding && <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{tr("ปัดเศษเงินสด = เงินที่รับจริงต่างจากยอดขาย (ยอดขาย/VAT ไม่เปลี่ยน) — เงินสดรับจริง = ยอดขาย + ปัดเศษ")}</Typography.Paragraph>}
      {chart && <Bars rows={TIME_GROUPS.includes(groupBy) ? d?.rows || [] : [...(d?.rows || [])].sort((a: any, b: any) => b.total - a.total).slice(0, 20)} label={(r) => (groupBy === "product" ? r.label : label(r))} />}
      {t.costMissing && <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{tr("* มีรายการที่ไม่มีทุนเฉลี่ยตอนขาย (คลังยังไม่มีต้นทุน) — นับทุนเป็น 0 กำไรจึงสูงกว่าจริง")}</Typography.Paragraph>}
      <Table size="small" rowKey="key" loading={rep.loading} dataSource={d?.rows || []} columns={cols} pagination={{ pageSize: 100, hideOnSinglePage: true }} scroll={{ x: "max-content" }}
        locale={tableEmpty(rep, tr("ไม่มีการขายในช่วงนี้ — ลองเปลี่ยนช่วงวันที่ เครื่อง หรือพนักงาน"))}
        summary={() => d?.rows?.length ? (
          <Table.Summary.Row style={{ fontWeight: 600 }}>
            {cols.map((c, i) => <Table.Summary.Cell key={i} index={i} align={c.align}>{i === 0 ? tr("รวม") : c.dataIndex === "bills" ? t.bills : c.dataIndex === "qtyBase" ? t.qtyBase : c.dataIndex && t[c.dataIndex] !== undefined ? baht(t[c.dataIndex]) : !c.dataIndex && !isProduct && t.voided !== undefined ? `${t.voided} · ${baht(t.voidedTotal)}` : ""}</Table.Summary.Cell>)}
          </Table.Summary.Row>
        ) : null} />
    </PageCard>
  );
}
