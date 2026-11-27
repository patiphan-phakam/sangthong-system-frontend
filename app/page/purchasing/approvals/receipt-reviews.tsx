"use client";
// ของเข้าสต๊อก+ตั้งหนี้แล้ว: เกดตรวจ → ราคาสูงกว่า PO หรือพบปัญหา ส่งพี่แจ็คอนุมัติ
import { Button, Card, Empty, Input, Modal, Segmented, Space, Spin, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { useProductNames } from "@/app/lib/pif/pickers";

export function ReceiptReviews() {
  const api = usePif();
  const { has } = useRoles("purchasing");
  const [status, setStatus] = useState("wait_check");
  const { data, loading, reload } = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/receipt-reviews", { params: { status } }) : null),
    [api, status]
  );
  const names = useProductNames((data || []).flatMap((g) => g.lines.map((l: any) => l.proId)));

  const send = async (url: string, body: any, ok: string) => {
    if (await run(api.purchasing.post(url, body), ok)) reload();
  };
  const withNote = (title: string, fn: (note: string) => Promise<void>) => {
    let note = "";
    Modal.confirm({
      title,
      content: <Input.TextArea rows={3} placeholder="รายละเอียด (บังคับ)" onChange={(e) => (note = e.target.value)} />,
      okText: "ยืนยัน",
      cancelText: "ยกเลิก",
      onOk: async () => {
        if (!note.trim()) throw new Error("ใส่รายละเอียด");
        await fn(note.trim());
      },
    });
  };

  return (
    <>
      <Segmented
        style={{ marginBottom: 12 }}
        value={status}
        onChange={(v) => setStatus(String(v))}
        options={[
          { value: "wait_check", label: "รอเกดตรวจ" },
          { value: "wait_approve", label: "รอพี่แจ็คอนุมัติ" },
          { value: "checked", label: "ตรวจแล้ว" },
          { value: "approved", label: "อนุมัติแล้ว" },
          { value: "rejected", label: "ไม่อนุมัติ" },
        ]}
      />
      <Spin spinning={loading}>
        {!data?.length && <Card><Empty description="ไม่มีรายการ" /></Card>}
        {(data || []).map((g) => (
          <Card
            key={g.id}
            style={{ marginBottom: 12 }}
            title={
              <Space wrap>
                <Link href={`/page/purchasing/pos/${g.poId}`}>{g.poNo}</Link>
                <span>{g.no}</span>
                <span>{g.supplierName}</span>
                <Typography.Text type="secondary">รับโดย {g.receivedBy} · {dateTime(g.receivedAt)} · Invoice {g.invoiceNo || "-"}</Typography.Text>
              </Space>
            }
            extra={
              <Space wrap>
                {g.reviewStatus === "wait_check" && has("receipt_checker", "approver") && (
                  <>
                    <Button type="primary" onClick={() => send(`/receipts/${g.id}/check`, {}, "ตรวจแล้ว")}>ตรวจแล้ว ถูกต้อง</Button>
                    <Button danger onClick={() => withNote("พบปัญหา — ส่งพี่แจ็ค", (note) => send(`/receipts/${g.id}/check`, { problem: true, note }, "ส่งพี่แจ็คแล้ว"))}>พบปัญหา</Button>
                  </>
                )}
                {g.reviewStatus === "wait_approve" && has("approver") && (
                  <>
                    <Button type="primary" onClick={() => Modal.confirm({ title: "อนุมัติราคา/ผลตรวจใบรับนี้?", okText: "อนุมัติ", cancelText: "ยกเลิก", onOk: () => send(`/receipts/${g.id}/price-decision`, { approve: true }, "อนุมัติแล้ว") })}>อนุมัติ</Button>
                    <Button danger onClick={() => withNote("ไม่อนุมัติ — ยอดเจ้าหนี้ที่ตั้งแล้วต้องให้การเงินแก้", (note) => send(`/receipts/${g.id}/price-decision`, { approve: false, note }, "บันทึกแล้ว — แจ้งการเงินแก้ยอด"))}>ไม่อนุมัติ</Button>
                  </>
                )}
              </Space>
            }
          >
            <Table
              rowKey="id"
              size="small"
              pagination={false}
              scroll={{ x: 800 }}
              dataSource={g.lines}
              columns={[
                { title: "สินค้า", render: (_, l: any) => names[l.proId] || l.proId },
                { title: "จำนวน", align: "right", render: (_, l: any) => `${qty(Number(l.qtyBase) / (l.unitNum || 1))} ${l.unitName || ""}` },
                { title: "ราคา Invoice / PO (ต่อหน่วยซื้อ)", align: "right", render: (_, l: any) => `${money(Number(l.unitPrice) * (l.unitNum || 1))} / ${money(l.poPrice * (l.unitNum || 1))}` },
                { title: "ล็อต · หมดอายุ · จุดวาง", render: (_, l: any) => `${l.lotNo} · ${day(l.expDate)} · ${l.locationCode}` },
                { title: "ความต่าง", render: (_, l: any) => (l.exceptions || []).map((x: string) => <Tag key={x} color="orange">{x}</Tag>) },
                { title: "เหตุผลผู้รับ", dataIndex: "reason" },
              ]}
            />
            {(g.checkedBy || g.priceDecidedBy) && (
              <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
                {g.checkedBy && <>ตรวจโดย {g.checkedBy} · {dateTime(g.checkedAt)}{g.checkNote ? ` · ${g.checkNote}` : ""}<br /></>}
                {g.priceDecidedBy && <>ตัดสินราคาโดย {g.priceDecidedBy} · {dateTime(g.priceDecidedAt)}{g.priceNote ? ` · ${g.priceNote}` : ""}</>}
              </Typography.Paragraph>
            )}
          </Card>
        ))}
      </Spin>
    </>
  );
}
