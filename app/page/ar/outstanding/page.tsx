"use client";
// ลูกหนี้ค้างชำระ (รายบิล) แบบ Membersoft "รายละเอียดลูกหนี้" (VAL-0025 R23-A1): จัดกลุ่มตามรหัสลูกค้า · ในกำหนด / เกินกำหนดตามช่อง (นับจากวันครบกำหนด)
// กรอง รหัสลูกค้า / ประเภท / เขต (จังหวัด-อำเภอ) / สาย / ช่องทาง · พิมพ์ A4 แนวนอน + CSV · ณ วันนี้เท่านั้น
// API: GET /ar/reports/outstanding (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Empty, Input, Segmented, Select, Space, Typography } from "antd";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { LoadState } from "@/app/lib/pif/load-state";
import { StatRow } from "@/app/lib/pif/stat-row";
import { cleanFilter, OutstandingFilter, OutstandingTable, outstandingCsv } from "@/app/lib/pif/ar-outstanding";

const RED = "#cf1322";

export default function ArOutstandingPage() {
  const api = usePif();
  const [f, setF] = useState<OutstandingFilter>({});
  const [q, setQ] = useState("");
  const set = (k: keyof OutstandingFilter, v?: string) => setF((o) => ({ ...o, [k]: v || undefined, ...(k === "province" ? { district: undefined } : {}) }));
  const params = cleanFilter(f);
  const r = useLoad<any>(() => (api.ready ? api.finance.get("/ar/reports/outstanding", { params }) : null), [api, JSON.stringify(params)]);
  const d = r.data, t = d?.totals, o = d?.options;
  const opt = (a?: any[]) => (a || []).map((x) => ({ value: x.value, label: x.label }));
  return (
    <div>
      <PageCard
        title={tr("ลูกหนี้ค้างชำระ (รายบิล)")}
        extra={<Typography.Text type="secondary">{tr("ณ {0} · เกินกำหนดนับจากวันครบกำหนด", day(d?.asOf))}</Typography.Text>}
      >
        {d?.warning && <Alert type="warning" showIcon message={d.warning} style={{ marginBottom: 12 }} />}
        <StatRow
          loading={r.loading}
          items={[
            { title: tr("ยอดค้างสุทธิ"), value: money(t?.total ?? 0), major: true },
            { title: tr("เกินกำหนด"), value: money(t?.overdue ?? 0), major: true, tone: t?.overdue > 0 ? "danger" : undefined },
            { title: tr("ในกำหนด"), value: money(t?.notDue ?? 0) },
            { title: tr("ร้าน"), value: t?.customers ?? 0 },
            { title: tr("บิล"), value: t?.bills ?? 0 },
          ]}
        />
        <Space wrap style={{ marginTop: 12 }}>
          <Input.Search allowClear placeholder={tr("รหัสลูกค้า / ชื่อร้าน")} value={q} onChange={(e) => setQ(e.target.value)} onSearch={(v) => set("q", v.trim())} style={{ width: 240 }} />
          <Select allowClear placeholder={tr("ประเภทลูกค้า")} style={{ width: 180 }} value={f.customerType} onChange={(v) => set("customerType", v)} options={opt(o?.types)} />
          <Select allowClear showSearch placeholder={tr("จังหวัด")} style={{ width: 160 }} value={f.province} onChange={(v) => set("province", v)} options={opt(o?.provinces)} />
          <Select allowClear showSearch placeholder={tr("อำเภอ")} style={{ width: 160 }} value={f.district} onChange={(v) => set("district", v)} options={opt(o?.districts)} />
          <Select allowClear showSearch placeholder={tr("สายส่ง")} style={{ width: 140 }} value={f.line} onChange={(v) => set("line", v)} options={opt(o?.lines)} />
          <Segmented value={f.channel || ""} onChange={(v) => set("channel", String(v))} options={[{ value: "", label: tr("ทุกช่องทาง") }, { value: "pos", label: tr("หน้าร้าน") }, { value: "other", label: tr("ช่องทางอื่น") }]} />
          <Checkbox checked={f.overdue === "1"} onChange={(e) => set("overdue", e.target.checked ? "1" : undefined)}>{tr("เฉพาะร้านที่เกินกำหนด")}</Checkbox>
          <Button icon={<PrinterOutlined />} disabled={!t?.bills} onClick={() => window.open(`/print/ar-outstanding?${new URLSearchParams(params as any)}`, "_blank")}>{tr("พิมพ์")}</Button>
          <Button icon={<DownloadOutlined />} disabled={!t?.bills} onClick={() => outstandingCsv(d)}>CSV</Button>
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0", fontSize: 12 }}>
          {tr("เครดิตที่ยังไม่หัก (ใบลดหนี้ / รับล่วงหน้า) แสดงเป็นยอดติดลบสีเขียว · สายส่งยังเป็นรหัสจากที่อยู่ลูกค้า · ช่องเกินกำหนดตั้งได้ที่หน้า หักเครดิต / คืนเงิน / ปัดเศษ")}
        </Typography.Paragraph>
      </PageCard>
      <PageCard>
        {/* โหลดครั้งแรก = Skeleton · ผิดพลาด = ลองใหม่ · ไม่มีบิล = ข้อความว่าง (ไม่ปนกัน) */}
        <LoadState load={{ ...r, data: t?.bills ? d : undefined }} empty={<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ไม่มียอดค้างตามเงื่อนไขนี้")} />}>
          {(x) => <div style={{ overflowX: "auto", opacity: r.loading ? 0.5 : 1 }}><OutstandingTable d={x} /></div>}
        </LoadState>
      </PageCard>
    </div>
  );
}
