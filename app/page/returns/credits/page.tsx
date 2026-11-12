"use client";
// CN ลูกค้า: ตรวจ (อิ๋ม) → อนุมัติ (พี่แจ็ค เมื่อจำเป็น) → ออก → หักบิล; ยอดคงเหลือต่อร้าน (spec 5.3, 5.1)
import { PlusOutlined } from "@ant-design/icons";
import { Badge, Button, Card, Checkbox, Form, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductPicker, useProductNames } from "@/app/lib/pif/pickers";
import { CN_TOPIC_C, CNC_STATUS, CustomerPicker, SETTLE, tag, WHY } from "@/app/lib/pif/returns-ui";

export default function CreditsPage() {
  const api = usePif();
  const { has } = useRoles("returns");
  const list = useLoad<any[]>(() => (api.ready ? api.returns.get("/credits") : null), [api]);
  const bal = useLoad<any[]>(() => (api.ready ? api.returns.get("/credit-balances") : null), [api]);
  const rows = list.data || [];
  const names = useProductNames(rows.flatMap((c) => (c.lines as any[]).map((l) => l.proId)));
  const [checking, setChecking] = useState<any>(null);
  const [edits, setEdits] = useState<Record<number, { priceBase?: number; promoDeduct?: number }>>({});
  const [alloc, setAlloc] = useState<any>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [form] = Form.useForm();
  const [allocForm] = Form.useForm();
  const reload = () => { list.reload(); bal.reload(); };
  const by = (s: string) => rows.filter((c) => c.status === s);
  const left = (c: any) => Math.round((Number(c.amount) - c.allocations.reduce((s: number, x: any) => s + Number(x.amount), 0)) * 100) / 100;

  const check = async () => {
    const lines = Object.entries(edits).map(([i, e]) => ({ i: Number(i), ...e }));
    const r = await run<any>(api.returns.post(`/credits/${checking.id}/check`, { lines }), "ตรวจแล้ว");
    if (r) { Modal.info({ title: r.status === "issued" ? `ออก CN ${r.no} แล้ว` : "ส่งพี่แจ็คอนุมัติแล้ว" }); setChecking(null); reload(); }
  };
  const ask = (title: string, path: string, ok: string) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={2} placeholder="เหตุผล (บังคับ)" onChange={(e) => (reason = e.target.value)} />, okText: "ยืนยัน", okButtonProps: { danger: true }, cancelText: "ยกเลิก",
      onOk: async () => { if (!reason.trim()) throw new Error(); (await run(api.returns.post(path, { reason }), ok)) && reload(); } });
  };
  const doAlloc = async () => {
    const v = await allocForm.validateFields().catch(() => null);
    if (v && (await run(api.returns.post(`/credits/${alloc.id}/allocate`, v), "บันทึกการหักแล้ว"))) { setAlloc(null); reload(); }
  };
  const createNoReturn = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { topic: v.topic, cusId: v.cus.cusId, cusName: v.cus.name, billId: v.billId, vatDoc: v.vatDoc, settle: v.settle, note: v.note, lines: (v.lines || []).map((l: any) => ({ proId: l.proId, qtyBase: l.qtyBase, oldPriceBase: l.oldPriceBase, newPriceBase: l.newPriceBase })) };
    if (await run(api.returns.post("/credits", body), "สร้าง CN แล้ว — รอผู้ตรวจ CN")) { setNewOpen(false); reload(); }
  };

  const cols = (actions: (c: any) => any) => [
    { title: "เลขที่", render: (_: any, c: any) => <>{c.no || c.draftNo}{c.vatDoc && <Tag color="purple">ใบลดหนี้ภาษี</Tag>}</> },
    { title: "ลูกค้า", dataIndex: "cusName" },
    { title: "ประเภท", render: (_: any, c: any) => <>{CN_TOPIC_C[c.topic]}{c.rtId && <div><Link href={`/page/returns/rt/${c.rtId}`}>ดูเรื่องคืน</Link></div>}</> },
    { title: "ยอด", align: "right" as const, render: (_: any, c: any) => <>{money(c.amount)}{Number(c.deductPct) > 0 && <div style={{ fontSize: 12, color: "#888" }}>ก่อนหัก {Number(c.deductPct)}% = {money(c.grossAmount)}</div>}</> },
    { title: "ต้องพี่แจ็คเพราะ", render: (_: any, c: any) => (c.approvalWhy as string[]).map((w) => <Tag key={w} color="orange">{WHY[w] || w}</Tag>) },
    { title: "ลูกค้าได้รับโดย", dataIndex: "settle", render: (s: string) => SETTLE[s] },
    { title: "สถานะ", render: (_: any, c: any) => <>{tag(CNC_STATUS, c.status)}{c.rejectReason && <div style={{ color: "#cf1322" }}>{c.rejectReason}</div>}{c.cancelReason && <div style={{ color: "#888" }}>{c.cancelReason}</div>}</> },
    { title: "สร้าง", render: (_: any, c: any) => <>{c.createdBy}<div style={{ fontSize: 12, color: "#888" }}>{dateTime(c.createdAt)}</div></> },
    { title: "", render: (_: any, c: any) => actions(c) },
  ];

  return (
    <div>
      <PageCard title="CN ลูกค้า" extra={has("handler", "cn_check", "approver") && <Button icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ topic: "price_fix", settle: "next_bill", lines: [{}] }); setNewOpen(true); }}>CN ไม่มีของคืน</Button>} />
      <Card>
        <Tabs items={[
          { key: "check", label: <Badge count={by("pending_check").length} offset={[10, -2]}>รอผู้ตรวจ CN</Badge>, children: <Table rowKey="id" loading={list.loading} dataSource={by("pending_check")} columns={cols((c) => has("cn_check", "approver") && <Space><Button size="small" type="primary" onClick={() => { setEdits({}); setChecking(c); }}>ตรวจ</Button><Button size="small" danger onClick={() => ask("ไม่ผ่าน", `/credits/${c.id}/reject`, "บันทึกแล้ว")}>ไม่ผ่าน</Button></Space>)} /> },
          { key: "approve", label: <Badge count={by("pending_approval").length} offset={[10, -2]}>รอพี่แจ็คอนุมัติ</Badge>, children: <Table rowKey="id" dataSource={by("pending_approval")} columns={cols((c) => has("approver") && <Space><Button size="small" type="primary" onClick={() => run<any>(api.returns.post(`/credits/${c.id}/approve`), "อนุมัติและออก CN แล้ว").then((r) => r && reload())}>อนุมัติ</Button><Button size="small" danger onClick={() => ask("ไม่อนุมัติ", `/credits/${c.id}/reject`, "บันทึกแล้ว")}>ไม่อนุมัติ</Button></Space>)} /> },
          {
            key: "issued",
            label: `ออกแล้ว (${by("issued").length})`,
            children: <Table rowKey="id" dataSource={by("issued")} expandable={{ rowExpandable: (c: any) => c.allocations.length > 0, expandedRowRender: (c: any) => c.allocations.map((a: any) => <div key={a.id}>หักกับ {a.billRef} · {money(a.amount)} · {a.by} · {dateTime(a.at)}</div>) }}
              columns={[...cols((c) => <Space>{left(c) > 0 && has("handler", "cs", "finance", "approver") && <Button size="small" onClick={() => { allocForm.resetFields(); allocForm.setFieldsValue({ amount: left(c) }); setAlloc(c); }}>หักบิล</Button>}{!c.allocations.length && has("approver") && <Button size="small" danger onClick={() => ask(`ยกเลิก ${c.no}`, `/credits/${c.id}/cancel`, "ยกเลิกแล้ว")}>ยกเลิก</Button>}</Space>).slice(0, 4), { title: "คงเหลือ", align: "right" as const, render: (_: any, c: any) => <b>{money(left(c))}</b> }, ...cols((c) => <Space>{left(c) > 0 && has("handler", "cs", "finance", "approver") && <Button size="small" onClick={() => { allocForm.resetFields(); allocForm.setFieldsValue({ amount: left(c) }); setAlloc(c); }}>หักบิล</Button>}{!c.allocations.length && has("approver") && <Button size="small" danger onClick={() => ask(`ยกเลิก ${c.no}`, `/credits/${c.id}/cancel`, "ยกเลิกแล้ว")}>ยกเลิก</Button>}</Space>).slice(5)]} />,
          },
          { key: "other", label: "ไม่ผ่าน / ยกเลิก", children: <Table rowKey="id" dataSource={rows.filter((c) => ["rejected", "cancelled"].includes(c.status))} columns={cols(() => null)} /> },
          {
            key: "bal",
            label: `ยอดคงเหลือต่อร้าน (${bal.data?.length ?? 0})`,
            children: <Table rowKey="cusId" dataSource={bal.data || []} pagination={false} columns={[
              { title: "ลูกค้า", render: (_, b: any) => `${b.cusName} (${b.cusId})` },
              { title: "CN คงเหลือ", dataIndex: "left", align: "right", render: (v) => <b>{money(v)}</b> },
              { title: "จำนวนใบ", dataIndex: "credits", align: "right" },
              { title: "ค้างนานสุด", dataIndex: "oldestDays", align: "right", render: (v) => `${v} วัน` },
            ]} />,
          },
        ]} />
      </Card>

      <Modal title={`ตรวจ CN ${checking?.draftNo || ""} · ${checking?.cusName || ""}`} open={!!checking} width={820} okText="ตรวจแล้ว" cancelText="ยกเลิก" onOk={check} onCancel={() => setChecking(null)} destroyOnClose>
        {checking && (
          <>
            <Table rowKey={(_, i) => String(i)} size="small" pagination={false} dataSource={checking.lines} columns={[
              { title: "สินค้า", render: (_, l: any) => names[l.proId] || l.proId },
              { title: "จำนวน (หน่วยย่อย)", dataIndex: "qtyBase", align: "right", render: qty },
              ...(checking.topic === "price_fix" ? [{ title: "ราคาเดิม → ใหม่", render: (_: any, l: any) => `${money(l.oldPriceBase)} → ${money(l.newPriceBase)}` }] : []),
              { title: "ราคา/หน่วยย่อย", render: (_, l: any, i) => <InputNumber min={0} defaultValue={l.priceBase} onChange={(v) => setEdits((e) => ({ ...e, [i]: { ...e[i], priceBase: v ?? undefined } }))} /> },
              { title: "หักของแถม", render: (_, l: any, i) => <InputNumber min={0} defaultValue={l.promoDeduct} onChange={(v) => setEdits((e) => ({ ...e, [i]: { ...e[i], promoDeduct: v ?? 0 } }))} /> },
            ]} />
            <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
              ตรวจของคืนตรงรายการ และราคาตรงกับที่ลูกค้าซื้อ · ราคาใน CN สูงกว่าราคาที่ลูกค้าซื้อไม่ได้ · ยอดปัจจุบัน {money(checking.amount)}{Number(checking.deductPct) > 0 ? ` (หัก ${Number(checking.deductPct)}%)` : ""}
            </Typography.Paragraph>
          </>
        )}
      </Modal>

      <Modal title={`หัก CN ${alloc?.no || ""} (เหลือ ${money(alloc ? left(alloc) : 0)})`} open={!!alloc} okText="บันทึก" cancelText="ยกเลิก" onOk={doAlloc} onCancel={() => setAlloc(null)} destroyOnClose>
        <Form form={allocForm} layout="vertical">
          <Form.Item name="billRef" label="บิลที่หัก / เลขที่เก็บเงิน" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="amount" label="ยอดที่หัก" rules={[{ required: true }]}><InputNumber min={0.01} max={alloc ? left(alloc) : undefined} style={{ width: 200 }} /></Form.Item>
          <Form.Item name="note" label="หมายเหตุ"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title="CN ที่ไม่มีของคืน (ต้องพี่แจ็คอนุมัติ)" open={newOpen} width={860} okText="สร้าง" cancelText="ยกเลิก" onOk={createNoReturn} onCancel={() => setNewOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Space wrap>
            <Form.Item name="topic" label="ประเภท"><Select style={{ width: 220 }} options={Object.entries(CN_TOPIC_C).filter(([k]) => k !== "return").map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
            <Form.Item name="cus" label="ลูกค้า" rules={[{ required: true, message: "เลือกลูกค้า" }]} getValueFromEvent={(id: string, c: any) => c || { cusId: id, name: id }} getValueProps={(v: any) => ({ value: v?.cusId })}><CustomerPicker style={{ width: 300 }} /></Form.Item>
            <Form.Item name="billId" label="บิลเดิมที่อ้าง"><Input /></Form.Item>
          </Space>
          <Form.List name="lines">
            {(fields, { add, remove }) => (
              <>
                {fields.map((f) => (
                  <Space key={f.key} wrap align="start">
                    <Form.Item name={[f.name, "proId"]} rules={[{ required: true }]} style={{ width: 280 }}><ProductPicker /></Form.Item>
                    <Form.Item name={[f.name, "qtyBase"]} rules={[{ required: true }]}><InputNumber min={0.001} placeholder="จำนวน (หน่วยย่อย)" style={{ width: 150 }} /></Form.Item>
                    <Form.Item name={[f.name, "oldPriceBase"]} rules={[{ required: true }]}><InputNumber min={0} placeholder="ราคาเดิม/หน่วยย่อย" style={{ width: 160 }} /></Form.Item>
                    <Form.Item name={[f.name, "newPriceBase"]} rules={[{ required: true }]}><InputNumber min={0} placeholder="ราคาที่ถูก/หน่วยย่อย" style={{ width: 160 }} /></Form.Item>
                    <Button type="text" danger onClick={() => remove(f.name)}>ลบ</Button>
                  </Space>
                ))}
                <Button size="small" onClick={() => add({})}>เพิ่มรายการ</Button>
              </>
            )}
          </Form.List>
          <Space wrap style={{ marginTop: 12 }}>
            <Form.Item name="settle" label="ลูกค้าได้รับโดย"><Select style={{ width: 240 }} options={Object.entries(SETTLE).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
            <Form.Item name="vatDoc" label=" " valuePropName="checked"><Checkbox>ใบลดหนี้ภาษี</Checkbox></Form.Item>
          </Space>
          <Form.Item name="note" label="เหตุผล / หมายเหตุ"><Input /></Form.Item>
          <Typography.Text type="secondary">ราคาใหม่ต้องไม่ต่ำกว่าทุน (ระบบตรวจ)</Typography.Text>
        </Form>
      </Modal>
    </div>
  );
}
