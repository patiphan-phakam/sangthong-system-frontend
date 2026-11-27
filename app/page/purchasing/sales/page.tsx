"use client";
// รายงานยอดขาย รายบริษัท / แผนก / สินค้า (spec 7.3) + ผลของโปรโมชั่น (spec sales-promo ข้อ 3)
// ยอดขายมาจากบิลใน Admin (สำเนารายเดือนใน purchasing.sales_monthly — ดึงจาก core ทุก 6 ชม.)
import { PrinterOutlined, RiseOutlined, FallOutlined, MinusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Col, DatePicker, Row, Segmented, Space, Statistic, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useMemo, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { money, qty } from "@/app/lib/pif/labels";
import { monthLabel, MonthBars } from "@/app/lib/pif/month-bars";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useProductNames, useSuppliers } from "@/app/lib/pif/pickers";

type Pair = { qtyBase: number; amount: number };
// จำนวนชิ้น + บาท ตามที่เลือก
function cell(q: number, amt: number, measure: "both" | "qty" | "amount") {
  if (!q && !amt) return "-";
  if (measure === "qty") return qty(q);
  if (measure === "amount") return money(amt);
  return <>{qty(q)}<div style={{ fontSize: 12, color: "#888" }}>{money(amt)} ฿</div></>;
}
// ขึ้น/ลง เทียบฐาน (ปีก่อน / ค่าเฉลี่ย) — คิดจากจำนวนชิ้น ยกเว้นเลือกดูเป็นบาท
function change(cur: Pair | undefined, base: Pair | null | undefined, measure: "both" | "qty" | "amount") {
  if (!cur || !base) return <Typography.Text type="secondary">ไม่มีข้อมูล</Typography.Text>;
  const c = measure === "amount" ? cur.amount : cur.qtyBase, p = measure === "amount" ? base.amount : base.qtyBase;
  const from = <div style={{ fontSize: 12, color: "#888" }}>ฐาน {measure === "amount" ? money(p) : qty(p)}</div>;
  if (!p) return c ? <span style={{ color: "#389e0d" }}><RiseOutlined /> ใหม่</span> : "-";
  const pct = ((c - p) / p) * 100;
  if (Math.abs(pct) < 0.5) return <><span style={{ color: "#888" }}><MinusOutlined /> ทรงตัว</span>{from}</>;
  return <>{pct > 0 ? <span style={{ color: "#389e0d" }}><RiseOutlined /> +{pct.toFixed(1)}%</span> : <span style={{ color: "#cf1322" }}><FallOutlined /> {pct.toFixed(1)}%</span>}{from}</>;
}

export default function SalesReportPage() {
  const api = usePif();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(12, "month").startOf("month"), dayjs().subtract(1, "month").startOf("month")]);
  const [measure, setMeasure] = useState<"both" | "qty" | "amount">("both");
  const [groupBy, setGroupBy] = useState<"supplier" | "department" | "product">("supplier");
  const [supplierId, setSupplierId] = useState<string>();
  const [departmentId, setDepartmentId] = useState<string>();
  const { byId } = useSuppliers();
  const from = range[0].format("YYYY-MM"), to = range[1].format("YYYY-MM");
  const { data, loading } = useLoad<any>(
    () => (api.ready ? api.purchasing.get("/sales-report", { params: { from, to, groupBy, supplierId, departmentId } }) : null),
    [api, from, to, groupBy, supplierId, departmentId]
  );
  const names = useProductNames(groupBy === "product" ? (data?.rows || []).slice(0, 300).map((r: any) => r.proId) : []);
  const bars = useMemo(
    () => (data?.months || []).map((m: string) => {
      const e = data.effect?.find((x: any) => x.month === m);
      return { month: m, total: data.totalByMonth[m] || 0, promo: e?.promoAmount || 0, normal: e?.promos?.length ? e.normalAmount : 0, tip: e?.promos?.length ? `โปร: ${e.promos.map((p: any) => p.name).join(", ")}` : undefined };
    }),
    [data]
  );
  const grand = (data?.rows || []).reduce((t: number, r: any) => t + r.total, 0);
  const promoMonths = (data?.effect || []).filter((e: any) => e.promos.length);

  return (
    <div>
      <style>{`@media print { .ant-layout-sider, .ant-layout-header, .no-print, .ant-pagination { display: none !important; } .ant-layout-content { margin: 0 !important; } }`}</style>
      <PageCard title="รายงานยอดขาย" extra={<Button className="no-print" icon={<PrinterOutlined />} onClick={() => window.print()}>พิมพ์ / PDF</Button>}>
        <Space wrap className="no-print">
          <Segmented value={measure} onChange={(v) => setMeasure(v as any)} options={[{ value: "both", label: "ชิ้น + บาท" }, { value: "qty", label: "จำนวนชิ้น" }, { value: "amount", label: "บาท" }]} />
          <DatePicker.RangePicker picker="month" value={range} allowClear={false} onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} format="MM/YYYY" />
          <Segmented value={groupBy} onChange={(v) => setGroupBy(v as any)} options={[{ value: "supplier", label: "รายบริษัท" }, { value: "department", label: "รายแผนก" }, { value: "product", label: "รายสินค้า" }]} />
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={(v) => { setSupplierId(v); setDepartmentId(undefined); }} style={{ width: 300 }} />
          {supplierId && (
            <Segmented
              value={departmentId || ""}
              onChange={(v) => setDepartmentId((v as string) || undefined)}
              options={[{ value: "", label: "ทุกแผนก" }, ...(byId[supplierId]?.departments || []).map((d) => ({ value: d.id, label: d.name }))]}
            />
          )}
        </Space>
      </PageCard>

      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col xs={24} md={8}><Card size="small"><Statistic title={`ยอดขายรวม ${monthLabel(from)} – ${monthLabel(to)}`} value={grand} precision={0} suffix="บาท" /></Card></Col>
        <Col xs={12} md={8}><Card size="small"><Statistic title="เฉลี่ยต่อเดือน" value={grand / Math.max(1, data?.months?.length || 1)} precision={0} suffix="บาท" /></Card></Col>
        <Col xs={12} md={8}><Card size="small"><Statistic title="เดือนที่มีโปร (อนุมัติแล้ว)" value={promoMonths.length} suffix={`/ ${data?.months?.length || 0}`} /></Card></Col>
      </Row>

      <PageCard title="ยอดขายรายเดือน" extra={<Space size={12} style={{ fontSize: 12 }}><span><Tag color="#00a191" /> ยอดรวม</span><span><Tag color="#fa8c16" /> สินค้าที่มีโปร</span><span>– – ยอดปกติของสินค้าที่มีโปร</span></Space>}>
        {loading && !data ? null : <MonthBars data={bars} />}
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          ยอดปกติ = เฉลี่ยเดือนที่สินค้านั้นไม่มีโปรในช่วงที่เลือก · นับเฉพาะโปรที่พี่แจ็คอนุมัติแล้ว · ตอนนี้เป็นยอดทั้งเดือนของสินค้า (ยังแยกบิลที่ได้โปรไม่ได้จนกว่าจะมีระบบเปิดบิลของเรา)
        </Typography.Text>
      </PageCard>

      {promoMonths.length > 0 && (
        <PageCard title="ผลของโปรโมชั่น">
          <Table
            rowKey="month"
            size="small"
            pagination={false}
            dataSource={promoMonths}
            columns={[
              { title: "เดือน", dataIndex: "month", render: monthLabel },
              { title: "โปรที่รัน", render: (_, e: any) => e.promos.map((p: any) => <Tag key={p.id}>{p.name}</Tag>) },
              { title: "ยอดสินค้าที่มีโปร", dataIndex: "promoAmount", align: "right", render: money },
              { title: "ยอดปกติ", dataIndex: "normalAmount", align: "right", render: money },
              { title: "โปรดันยอด", align: "right", render: (_, e: any) => <span style={{ color: e.lift >= 0 ? "#389e0d" : "#cf1322" }}>{money(e.lift)}{e.liftPct !== null ? ` (${e.liftPct > 0 ? "+" : ""}${e.liftPct}%)` : ""}</span> },
              { title: "เดือนเดียวกันปีก่อน", align: "right", render: (_, e: any) => { const ly = dayjs(`${e.month}-01`).subtract(1, "year").format("YYYY-MM"); return data.totalByMonth[ly] !== undefined ? money(data.totalByMonth[ly]) : <Typography.Text type="secondary">นอกช่วง</Typography.Text>; } },
            ]}
          />
        </PageCard>
      )}

      <PageCard title={{ supplier: "แยกรายบริษัท", department: "แยกรายแผนก", product: "แยกรายสินค้า" }[groupBy]}>
        {(data?.rows || []).some((r: any) => r.key === "-") && <Alert style={{ marginBottom: 8 }} type="info" showIcon message="มีสินค้าที่ยังไม่ได้ตั้งผู้ขาย — ตั้งได้ที่หน้าผู้ขาย / ตั้งค่าการซื้อรายสินค้า" />}
        <Table
          rowKey="key"
          size="small"
          loading={loading}
          dataSource={data?.rows || []}
          scroll={{ x: 850 + (data?.months?.length || 0) * 90 }}
          pagination={{ pageSize: 50 }}
          columns={[
            { title: groupBy === "product" ? "สินค้า" : groupBy === "supplier" ? "บริษัท" : "แผนก", fixed: "left", width: 260, render: (_, r: any) => (groupBy === "product" ? <>{names[r.proId] || r.proId}<div style={{ fontSize: 12, color: "#888" }}>{r.proId}</div></> : r.label) },
            { title: "รวม", dataIndex: "total", align: "right", width: 110, sorter: (a: any, b: any) => a.total - b.total, defaultSortOrder: "descend", render: (v) => <b>{money(v)}</b> },
            { title: "%", align: "right", width: 60, render: (_, r: any) => (grand ? `${((r.total / grand) * 100).toFixed(1)}` : "-") },
            { title: "รวมชิ้น", dataIndex: "qtyBase", align: "right" as const, width: 100, render: qty },
            ...(data?.months || []).map((m: string) => ({ title: monthLabel(m), align: "right" as const, width: 90, render: (_: any, r: any) => cell(r.byMonthQty?.[m] || 0, r.byMonth[m] || 0, measure) })),
            { title: `${monthLabel(to)} เทียบปีก่อน`, align: "center" as const, width: 140, render: (_: any, r: any) => change(r.compare?.cur, r.compare?.lastYear, measure) },
            { title: `${monthLabel(to)} เทียบเฉลี่ย ${data?.compareInfo?.avgMonths || 0} เดือนก่อน`, align: "center" as const, width: 150, render: (_: any, r: any) => change(r.compare?.cur, r.compare?.avg, measure) },
            { title: "คงเหลือขายได้ (ชิ้น)", align: "right" as const, width: 130, render: (_: any, r: any) => (r.sellableBase === null || r.sellableBase === undefined ? "-" : qty(r.sellableBase)) },
          ]}
        />
      </PageCard>
    </div>
  );
}
