"use client";
// อนุมัติการรับสินค้า: ตรวจ/อนุมัติราคาตามหลัง และอนุมัติก่อนเข้าสต๊อก (ของเกิน / อายุสั้น / ไม่มี PO)
import { Button, Card, Empty, Input, Modal, Segmented, Space, Spin, Table, Tabs, Tag, Typography } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { useProductNames } from "@/app/lib/pif/pickers";
import { ReceiptReviews } from "./receipt-reviews";

export default function ApprovalsPage() {
  return (
    <Tabs
      items={[
        { key: "review", label: "ตรวจใบรับ / อนุมัติราคา (เข้าสต๊อกแล้ว)", children: <ReceiptReviews /> },
        { key: "held", label: "อนุมัติก่อนเข้าสต๊อก", children: <HeldApprovals /> },
      ]}
    />
  );
}

function HeldApprovals() {
  const api = usePif();
  const { has } = useRoles("purchasing");
  const [status, setStatus] = useState<string>("pending");
  const { data, loading, reload } = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/receipt-approvals", { params: { status } }) : null),
    [api, status]
  );
  const [pos, setPos] = useState<Record<string, any>>({});
  useEffect(() => {
    const ids = Array.from(new Set((data || []).map((r) => r.poId))).filter((id) => !pos[id]);
    if (!ids.length) return;
    Promise.all(ids.map((id) => api.purchasing.get(`/pos/${id}`).then((r) => [id, r.data]).catch(() => [id, null]))).then((rows) =>
      setPos((p) => ({ ...p, ...Object.fromEntries(rows) }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const names = useProductNames(Object.values(pos).flatMap((p: any) => (p?.lines || []).map((l: any) => l.proId)));

  const approve = (r: any) =>
    Modal.confirm({
      title: "อนุมัติรับสินค้าตามที่ผู้รับบันทึก?",
      content: "สินค้าจะเข้าสต๊อกและตั้งหนี้ตามจำนวน/ราคานี้",
      okText: "อนุมัติ",
      cancelText: "ยกเลิก",
      onOk: async () => (await run(api.purchasing.post(`/receipt-approvals/${r.id}/approve`), "อนุมัติแล้ว")) && reload(),
    });
  const reject = (r: any) => {
    let reason = "";
    Modal.confirm({
      title: "ไม่อนุมัติ",
      content: <Input.TextArea rows={3} placeholder="เหตุผล (บังคับ)" onChange={(e) => (reason = e.target.value)} />,
      okText: "ไม่อนุมัติ",
      okButtonProps: { danger: true },
      cancelText: "ยกเลิก",
      onOk: async () => {
        if (!reason.trim()) throw new Error("ใส่เหตุผล");
        (await run(api.purchasing.post(`/receipt-approvals/${r.id}/reject`, { reason: reason.trim() }), "บันทึกไม่อนุมัติแล้ว")) && reload();
      },
    });
  };

  return (
    <div>
      <PageCard
        title="อนุมัติก่อนเข้าสต๊อก (พี่แจ็ค / พี่สุ)"
        extra={
          <Segmented
            value={status}
            onChange={(v) => setStatus(String(v))}
            options={[
              { value: "pending", label: "รออนุมัติ" },
              { value: "approved", label: "อนุมัติแล้ว" },
              { value: "rejected", label: "ไม่อนุมัติ" },
            ]}
          />
        }
      />
      <Spin spinning={loading}>
        {!data?.length && <Card><Empty description="ไม่มีรายการ" /></Card>}
        {(data || []).map((r) => {
          const po = pos[r.poId];
          const line = (id: string) => po?.lines?.find((l: any) => l.id === id);
          return (
            <Card
              key={r.id}
              style={{ marginBottom: 12 }}
              title={
                <Space wrap>
                  <Link href={`/page/purchasing/pos/${r.poId}`}>{po?.no || "PO"}</Link>
                  <span>{po?.supplier?.name}</span>
                  <Typography.Text type="secondary">
                    ส่งโดย {r.requestedBy} · {dateTime(r.requestedAt)} · Invoice {r.payload?.meta?.invoiceNo || "-"}
                  </Typography.Text>
                </Space>
              }
              extra={
                r.status === "pending" && has("approver", "receipt_approver") ? (
                  <Space>
                    <Button type="primary" onClick={() => approve(r)}>อนุมัติ</Button>
                    <Button danger onClick={() => reject(r)}>ไม่อนุมัติ</Button>
                  </Space>
                ) : (
                  <Typography.Text type="secondary">
                    {r.status === "approved" ? "อนุมัติ" : r.status === "rejected" ? "ไม่อนุมัติ" : r.status} {r.decidedBy ? `โดย ${r.decidedBy} · ${dateTime(r.decidedAt)}` : ""}
                    {r.reason ? ` · ${r.reason}` : ""}
                  </Typography.Text>
                )
              }
            >
              <Table
                rowKey="poLineId"
                size="small"
                pagination={false}
                dataSource={r.payload?.entries || []}
                columns={[
                  { title: "สินค้า", render: (_, e: any) => names[line(e.poLineId)?.proId] || line(e.poLineId)?.proId || "…" },
                  {
                    title: "รับ / ค้างตาม PO",
                    align: "right",
                    render: (_, e: any) => {
                      const l = line(e.poLineId);
                      const u = Number(l?.unitNum) || 1;
                      return `${qty(e.qtyBase / u)} / ${l ? qty(Math.max(0, Number(l.qtyBase) + Number(l.freeBase) - Number(l.receivedBase)) / u) : "-"} ${l?.unitName || ""}`;
                    },
                  },
                  {
                    title: "ราคา Invoice / PO (ต่อหน่วยซื้อ)",
                    align: "right",
                    render: (_, e: any) => {
                      const l = line(e.poLineId);
                      const u = Number(l?.unitNum) || 1;
                      return `${money(e.unitPrice * u)} / ${l ? money(Number(l.netPrice) * u) : "-"}`;
                    },
                  },
                  { title: "ล็อต · หมดอายุ · จุดวาง", render: (_, e: any) => `${e.lotNo || "-"} · ${day(e.expDate)} · ${e.locationCode || "-"}` },
                  { title: "ความต่าง", render: (_, e: any) => (e.exceptions || []).map((x: string) => <Tag key={x} color="red">{x}</Tag>) },
                  { title: "เหตุผลผู้รับ", dataIndex: "reason" },
                ]}
              />
            </Card>
          );
        })}
      </Spin>
    </div>
  );
}
