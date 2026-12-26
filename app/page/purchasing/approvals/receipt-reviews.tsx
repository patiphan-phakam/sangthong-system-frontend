"use client";
// ของเข้าสต๊อก+ตั้งหนี้แล้ว: เกดตรวจ → ราคาสูงกว่า PO หรือพบปัญหา ส่งพี่แจ็คอนุมัติ
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Button, Card, Empty, Input, Modal, Segmented, Space, Spin, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { useProductNames } from "@/app/lib/pif/pickers";

export function ReceiptReviews() {
  const api = usePif();
  const { can } = usePerms("purchasing");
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
      content: <Input.TextArea rows={3} placeholder={tr("รายละเอียด (บังคับ)")} onChange={(e) => (note = e.target.value)} />,
      okText: tr("ยืนยัน"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        if (!note.trim()) throw new Error(tr("ใส่รายละเอียด"));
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
          { value: "wait_check", label: tr("รอเกดตรวจ") },
          { value: "wait_approve", label: tr("รอพี่แจ็คอนุมัติ") },
          { value: "checked", label: tr("ตรวจแล้ว") },
          { value: "approved", label: tr("อนุมัติแล้ว") },
          { value: "rejected", label: tr("ไม่อนุมัติ") },
        ]}
      />
      <Spin spinning={loading}>
        {!data?.length && <Card><Empty description={tr("ไม่มีรายการ")} /></Card>}
        {(data || []).map((g) => (
          <Card
            key={g.id}
            style={{ marginBottom: 12 }}
            title={
              <Space wrap>
                <Link href={`/page/purchasing/pos/${g.poId}`}>{g.poNo}</Link>
                <span>{g.no}</span>
                <span>{g.supplierName}</span>
                <Typography.Text type="secondary">{tr("รับโดย")}{" "}{g.receivedBy} · {dateTime(g.receivedAt)} · Invoice {g.invoiceNo || "-"}</Typography.Text>
              </Space>
            }
            extra={
              <Space wrap>
                {g.reviewStatus === "wait_check" && can("receipt.check") && (
                  <>
                    <Button type="primary" onClick={() => send(`/receipts/${g.id}/check`, {}, tr("ตรวจแล้ว"))}>{tr("ตรวจแล้ว ถูกต้อง")}</Button>
                    <Button danger onClick={() => withNote(tr("พบปัญหา — ส่งพี่แจ็ค"), (note) => send(`/receipts/${g.id}/check`, { problem: true, note }, tr("ส่งพี่แจ็คแล้ว")))}>{tr("พบปัญหา")}</Button>
                  </>
                )}
                {g.reviewStatus === "wait_approve" && can("receipt.price_decide") && (
                  <>
                    <Button type="primary" onClick={() => Modal.confirm({ title: tr("อนุมัติราคา/ผลตรวจใบรับนี้?"), okText: tr("อนุมัติ"), cancelText: tr("ยกเลิก"), onOk: () => send(`/receipts/${g.id}/price-decision`, { approve: true }, tr("อนุมัติแล้ว")) })}>{tr("อนุมัติ")}</Button>
                    <Button danger onClick={() => withNote(tr("ไม่อนุมัติ — ยอดเจ้าหนี้ที่ตั้งแล้วต้องให้การเงินแก้"), (note) => send(`/receipts/${g.id}/price-decision`, { approve: false, note }, tr("บันทึกแล้ว — แจ้งการเงินแก้ยอด")))}>{tr("ไม่อนุมัติ")}</Button>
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
                { title: tr("สินค้า"), render: (_, l: any) => <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}</div></> },
                { title: tr("จำนวน"), align: "right", render: (_, l: any) => `${qty(Number(l.qtyBase) / (l.unitNum || 1))} ${l.unitName || ""}` },
                { title: tr("ราคา Invoice / PO (ต่อหน่วยซื้อ)"), align: "right", render: (_, l: any) => `${money(Number(l.unitPrice) * (l.unitNum || 1))} / ${money(l.poPrice * (l.unitNum || 1))}` },
                { title: tr("ล็อต · หมดอายุ · จุดวาง"), render: (_, l: any) => `${l.lotNo} · ${day(l.expDate)} · ${l.locationCode}` },
                { title: tr("ความต่าง"), render: (_, l: any) => (l.exceptions || []).map((x: string) => <Tag key={x} color="orange">{trMsg(x)}</Tag>) },
                { title: tr("เหตุผลผู้รับ"), dataIndex: "reason" },
              ]}
            />
            {(g.checkedBy || g.priceDecidedBy) && (
              <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
                {g.checkedBy && <>{tr("ตรวจโดย")}{" "}{g.checkedBy} · {dateTime(g.checkedAt)}{g.checkNote ? ` · ${g.checkNote}` : ""}<br /></>}
                {g.priceDecidedBy && <>{tr("ตัดสินราคาโดย")}{" "}{g.priceDecidedBy} · {dateTime(g.priceDecidedAt)}{g.priceNote ? ` · ${g.priceNote}` : ""}</>}
              </Typography.Paragraph>
            )}
          </Card>
        ))}
      </Spin>
    </>
  );
}
