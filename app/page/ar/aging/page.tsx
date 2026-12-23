"use client";
// อายุหนี้ลูกหนี้ (R17-A9, VAL-0021 R20-A1): ต่อร้าน — ยอดค้างแยกช่องตามอายุบิล (นับจากวันที่บิล, ช่วงตั้งได้ที่หน้า "หักเครดิต / คืนเงิน / ปัดเศษ")
// เกินกำหนดแสดงสีแดง · ณ วันนี้เท่านั้น
// API: GET /ar/reports/aging?salesRep&channel=pos|other (service finance) — channel pos = ขายเชื่อ/รับคืนหน้าร้าน
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined } from "@ant-design/icons";
import { Button, Checkbox, Input, Segmented, Space, Table, Typography } from "antd";
import { useMemo, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { tableEmpty } from "@/app/lib/pif/table-ui";
import { StatRow } from "@/app/lib/pif/stat-row";
import { UI } from "@/config/theme";

const RED = "#cf1322";
const redMoney = (v: number) => (v > 0.005 ? <span style={{ color: RED }}>{money(v)}</span> : <Typography.Text type="secondary">-</Typography.Text>);
const plain = (v: number) => (v > 0.005 ? money(v) : <Typography.Text type="secondary">-</Typography.Text>);

function csv(name: string, rows: any[][]) {
  const s = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([s], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
}

export default function ArAgingPage() {
  const api = usePif();
  const [q, setQ] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [channel, setChannel] = useState("");
  const r = useLoad<any>(() => (api.ready ? api.finance.get("/ar/reports/aging", { params: { channel: channel || undefined } }) : null), [api, channel]);
  const d = r.data;
  const labels: string[] = d?.labels || [];
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (d?.rows || []).filter((x: any) => (!overdueOnly || x.overdue > 0) && (!s || `${x.customerName} ${x.customerCode} ${x.legacyCode || ""} ${x.salesRep || ""}`.toLowerCase().includes(s)));
  }, [d, q, overdueOnly]);
  const t = d?.totals;

  return (
    <div>
      <PageCard title={tr("อายุหนี้ลูกหนี้")} extra={<Typography.Text type="secondary">{tr("ณ {0} · นับอายุจากวันที่บิล", day(d?.asOf))}</Typography.Text>}>
        <StatRow
          loading={r.loading}
          items={[
            { title: tr("ยอดค้าง"), value: money(t?.total ?? 0), major: true },
            { title: tr("เกินกำหนด"), value: money(t?.overdue ?? 0), major: true, tone: t?.overdue > 0 ? "danger" : undefined },
            { title: tr("ร้านที่มียอดค้าง"), value: t?.customers ?? 0 },
            { title: tr("เครดิตคงเหลือ (CN / ล่วงหน้า)"), value: money(t?.credit ?? 0) },
            { title: tr("สุทธิ"), value: money(t?.net ?? 0) },
          ]}
        />
        {t && (
          <Space wrap size={8} style={{ marginTop: 12 }}>
            {labels.map((l, i) => (
              <div key={l} style={{ padding: "6px 12px", borderRadius: 8, background: i === labels.length - 1 ? "#fff1f0" : "#fafafa", border: "1px solid #f0f0f0", minWidth: 120 }}>
                <div style={{ fontSize: 12, color: UI.textSecondary }}>{l}</div>
                <b className="tnum" style={{ color: i === labels.length - 1 && t.buckets[i] > 0 ? RED : undefined }}>{money(t.buckets[i])}</b>
              </div>
            ))}
          </Space>
        )}
        <Space wrap style={{ marginTop: 12 }}>
          <Input.Search allowClear placeholder={tr("ชื่อร้าน / รหัส / ผู้ดูแลร้าน")} value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 320 }} />
          <Segmented value={channel} onChange={(v) => setChannel(String(v))} options={[{ value: "", label: tr("ทุกช่องทาง") }, { value: "pos", label: tr("หน้าร้าน") }, { value: "other", label: tr("ช่องทางอื่น") }]} />
          <Checkbox checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)}>{tr("เฉพาะร้านที่เกินกำหนด")}</Checkbox>
          <Button
            icon={<DownloadOutlined />} disabled={!rows.length}
            onClick={() => csv(`ar-aging-${d.asOf}.csv`, [
              [tr("รหัส"), tr("ร้าน"), tr("ผู้ดูแลร้าน"), ...labels, tr("รวมค้าง"), tr("เกินกำหนด"), tr("นานสุด (วัน)"), tr("เครดิต"), tr("สุทธิ"), tr("บิล"), tr("บิลเก่าสุด")],
              ...rows.map((x: any) => [x.customerCode, x.customerName, x.salesRep || "", ...x.buckets, x.total, x.overdue, x.maxDaysOver, x.credit, x.net, x.bills, x.oldestBill || ""]),
            ])}
          >CSV</Button>
        </Space>
      </PageCard>
      <PageCard>
        <Table
          size="small" rowKey="customerCode" loading={r.loading} dataSource={rows} pagination={{ pageSize: 50 }} scroll={{ x: 1200 }} locale={tableEmpty(r, q || overdueOnly ? tr("ไม่พบร้านตามเงื่อนไขนี้ — ลองล้างคำค้นหรือตัวกรอง") : tr("ไม่มีร้านที่มียอดค้าง"))}
          columns={[
            { title: tr("ร้าน"), fixed: "left", width: 240, render: (_, x: any) => <><b>{x.customerName}</b><br /><Typography.Text type="secondary">{x.customerCode}{x.salesRep ? ` · ${x.salesRep}` : ""}</Typography.Text></> },
            ...labels.map((l, i) => ({ title: l, key: `b${i}`, align: "right" as const, render: (_: any, x: any) => (i === labels.length - 1 ? redMoney(x.buckets[i]) : plain(x.buckets[i])), sorter: (a: any, b: any) => a.buckets[i] - b.buckets[i] })),
            { title: tr("รวมค้าง"), dataIndex: "total", align: "right", render: (v: number) => <b>{money(v)}</b>, sorter: (a: any, b: any) => a.total - b.total },
            { title: tr("เกินกำหนด"), dataIndex: "overdue", align: "right", render: (v: number, x: any) => (v > 0 ? <span style={{ color: RED, fontWeight: 600 }}>{money(v)} ({x.overdueBills})</span> : "-"), sorter: (a: any, b: any) => a.overdue - b.overdue, defaultSortOrder: "descend" as const },
            { title: tr("นานสุด (วัน)"), dataIndex: "maxDaysOver", align: "right", render: (v: number) => (v ? <span style={{ color: RED }}>{v}</span> : "-") },
            { title: tr("เครดิต"), dataIndex: "credit", align: "right", render: (v: number) => (v ? <span style={{ color: "#389e0d" }}>−{money(v)}</span> : "-") },
            { title: tr("สุทธิ"), dataIndex: "net", align: "right", render: money },
            { title: tr("บิลเก่าสุด"), dataIndex: "oldestBill", render: (v: string) => (v ? day(v) : "-") },
          ]}
        />
      </PageCard>
    </div>
  );
}
