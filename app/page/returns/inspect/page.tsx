"use client";
// รับเข้าและตรวจของคืน — คิวใบรับคืนที่ต้องทำต่อ (5.2)
import { tr } from "@/app/lib/pif/i18n";
import { Segmented, Space, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { LINE_STATUS } from "@/app/lib/pif/returns-ui";

const VIEWS: Record<string, { label: string; statuses?: string; open?: boolean }> = {
  inspect: { label: tr("รอตรวจ / รอระบุ"), statuses: "need_items,received,arrived" },
  approve: { label: tr("รอพี่แจ็คอนุมัติ"), statuses: "pending_restock,pending_writeoff" },
  choice: { label: tr("รอลูกค้าเลือก"), statuses: "wait_customer_choice" },
  open: { label: tr("ยังไม่ปิดทั้งหมด"), open: true },
  all: { label: tr("ทั้งหมด") },
};

export default function InspectPage() {
  const api = usePif();
  const sp = useSearchParams();
  const [view, setView] = useState(VIEWS[sp.get("view") || ""] ? String(sp.get("view")) : "inspect");
  const v = VIEWS[view];
  const list = useLoad<any[]>(() => (api.ready ? api.returns.get("/rts", { params: { lineStatus: v.statuses, open: v.open ? 1 : undefined } }) : null), [api, view]);
  return (
    <div>
      <PageCard title={tr("รับเข้าและตรวจของคืน")}>
        <Segmented style={{ marginBottom: 12, maxWidth: "100%", overflowX: "auto" }} value={view} onChange={(x) => setView(String(x))} options={Object.entries(VIEWS).map(([k, x]) => ({ value: k, label: x.label }))} />
        <Table
          scroll={{ x: 900 }}
          rowKey="id"
          loading={list.loading}
          dataSource={list.data || []}
          pagination={{ pageSize: 30 }}
          columns={[
            { title: tr("เลขที่"), dataIndex: "no", render: (no, r: any) => <Link href={`/page/returns/rt/${r.id}`}>{no}</Link> },
            { title: tr("ลูกค้า"), dataIndex: "cusName" },
            { title: tr("รับเมื่อ"), dataIndex: "receivedAt", render: dateTime },
            { title: tr("ถึงคลัง"), dataIndex: "arrivedAt", render: (x) => (x ? dateTime(x) : <Tag color="orange">{tr("ยังไม่ถึง")}</Tag>) },
            {
              title: tr("บรรทัด"),
              render: (_, r: any) => (
                <Space size={2} wrap>
                  {Object.entries(r.lines.reduce((m: any, l: any) => ({ ...m, [l.status]: (m[l.status] || 0) + 1 }), {})).map(([s, c]: any) => (
                    <Tag key={s} color={LINE_STATUS[s]?.[1]}>{LINE_STATUS[s]?.[0]} {c}</Tag>
                  ))}
                  {r.lines.some((l: any) => l.outOfPolicy) && <Tag color="red">{tr("นอกเงื่อนไข")}</Tag>}
                </Space>
              ),
            },
            { title: tr("สถานะ"), render: (_, r: any) => (r.closedAt ? <Tag color="green">{tr("ปิดแล้ว")}</Tag> : <Typography.Text type="secondary">{tr("ดำเนินการ")}</Typography.Text>) },
          ]}
        />
      </PageCard>
    </div>
  );
}
