"use client";
// CN ลูกค้า: ตรวจ (อิ๋ม) → อนุมัติ (พี่แจ็ค เมื่อจำเป็น) → ออก → หักบิล; ยอดคงเหลือต่อร้าน (spec 5.3, 5.1)
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Badge, Button, Card, Checkbox, Form, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductPicker, useProductNames } from "@/app/lib/pif/pickers";
import { CN_TOPIC_C, CNC_STATUS, CustomerPicker, SETTLE, tag, WHY } from "@/app/lib/pif/returns-ui";

export default function CreditsPage() {
  const api = usePif();
  const { can } = usePerms("returns");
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
    const r = await run<any>(api.returns.post(`/credits/${checking.id}/check`, { lines }), tr("ตรวจแล้ว"));
    if (r) { Modal.info({ title: r.status === "issued" ? tr("ออก CN {0} แล้ว", r.no) : tr("ส่งพี่แจ็คอนุมัติแล้ว") }); setChecking(null); reload(); }
  };
  const ask = (title: string, path: string, ok: string) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={2} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />, okText: tr("ยืนยัน"), okButtonProps: { danger: true }, cancelText: tr("ยกเลิก"),
      onOk: async () => { if (!reason.trim()) throw new Error(); (await run(api.returns.post(path, { reason }), ok)) && reload(); } });
  };
  const doAlloc = async () => {
    const v = await allocForm.validateFields().catch(() => null);
    if (v && (await run(api.returns.post(`/credits/${alloc.id}/allocate`, v), tr("บันทึกการหักแล้ว")))) { setAlloc(null); reload(); }
  };
  const createNoReturn = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { topic: v.topic, cusId: v.cus.cusId, cusName: v.cus.name, billId: v.billId, vatDoc: v.vatDoc, settle: v.settle, note: v.note, lines: (v.lines || []).map((l: any) => ({ proId: l.proId, qtyBase: l.qtyBase, oldPriceBase: l.oldPriceBase, newPriceBase: l.newPriceBase })) };
    if (await run(api.returns.post("/credits", body), tr("สร้าง CN แล้ว — รอผู้ตรวจ CN"))) { setNewOpen(false); reload(); }
  };

  const cols = (actions: (c: any) => any) => [
    { title: tr("เลขที่"), render: (_: any, c: any) => <>{c.no || c.draftNo}{c.vatDoc && <Tag color="purple">{tr("ใบลดหนี้ภาษี")}</Tag>}</> },
    { title: tr("ลูกค้า"), dataIndex: "cusName" },
    { title: tr("ประเภท"), render: (_: any, c: any) => <>{CN_TOPIC_C[c.topic]}{c.rtId && <div><Link href={`/page/returns/rt/${c.rtId}`}>{tr("ดูเรื่องคืน")}</Link></div>}</> },
    { title: tr("ยอด"), align: "right" as const, render: (_: any, c: any) => <>{money(c.amount)}{Number(c.deductPct) > 0 && <div style={{ fontSize: 12, color: "#888" }}>{tr("ก่อนหัก")}{" "}{Number(c.deductPct)}% = {money(c.grossAmount)}</div>}</> },
    { title: tr("ต้องพี่แจ็คเพราะ"), render: (_: any, c: any) => (c.approvalWhy as string[]).map((w) => <Tag key={w} color="orange">{WHY[w] || w}</Tag>) },
    { title: tr("ลูกค้าได้รับโดย"), dataIndex: "settle", render: (s: string) => SETTLE[s] },
    { title: tr("สถานะ"), render: (_: any, c: any) => <>{tag(CNC_STATUS, c.status)}{c.rejectReason && <div style={{ color: "#cf1322" }}>{c.rejectReason}</div>}{c.cancelReason && <div style={{ color: "#888" }}>{c.cancelReason}</div>}</> },
    { title: tr("สร้าง"), render: (_: any, c: any) => <>{c.createdBy}<div style={{ fontSize: 12, color: "#888" }}>{dateTime(c.createdAt)}</div></> },
    { title: "", render: (_: any, c: any) => actions(c) },
  ];

  return (
    <div>
      <PageCard title={tr("CN ลูกค้า")} extra={can("credit.create") && <Button icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ topic: "price_fix", settle: "next_bill", lines: [{}] }); setNewOpen(true); }}>{tr("CN ไม่มีของคืน")}</Button>} />
      <Card>
        <Tabs items={[
          { key: "check", label: <Badge count={by("pending_check").length} offset={[10, -2]}>{tr("รอผู้ตรวจ CN")}</Badge>, children: <Table scroll={{ x: "max-content" }} rowKey="id" loading={list.loading} dataSource={by("pending_check")} columns={cols((c) => can("credit.check") && <Space><Button size="small" type="primary" onClick={() => { setEdits({}); setChecking(c); }}>{tr("ตรวจ")}</Button><Button size="small" danger onClick={() => ask(tr("ไม่ผ่าน"), `/credits/${c.id}/reject`, tr("บันทึกแล้ว"))}>{tr("ไม่ผ่าน")}</Button></Space>)} /> },
          { key: "approve", label: <Badge count={by("pending_approval").length} offset={[10, -2]}>{tr("รอพี่แจ็คอนุมัติ")}</Badge>, children: <Table scroll={{ x: "max-content" }} rowKey="id" dataSource={by("pending_approval")} columns={cols((c) => can("credit.approve") && <Space><Button size="small" type="primary" onClick={() => run<any>(api.returns.post(`/credits/${c.id}/approve`), tr("อนุมัติและออก CN แล้ว")).then((r) => r && reload())}>{tr("อนุมัติ")}</Button><Button size="small" danger onClick={() => ask(tr("ไม่อนุมัติ"), `/credits/${c.id}/reject`, tr("บันทึกแล้ว"))}>{tr("ไม่อนุมัติ")}</Button></Space>)} /> },
          {
            key: "issued",
            label: tr("ออกแล้ว ({0})", by("issued").length),
            children: <Table scroll={{ x: "max-content" }} rowKey="id" dataSource={by("issued")} expandable={{ rowExpandable: (c: any) => c.allocations.length > 0, expandedRowRender: (c: any) => c.allocations.map((a: any) => <div key={a.id}>{tr("หักกับ")}{" "}{a.billRef} · {money(a.amount)} · {a.by} · {dateTime(a.at)}</div>) }}
              columns={[...cols((c) => <Space>{left(c) > 0 && can("credit.allocate") && <Button size="small" onClick={() => { allocForm.resetFields(); allocForm.setFieldsValue({ amount: left(c) }); setAlloc(c); }}>{tr("หักบิล")}</Button>}{!c.allocations.length && can("credit.cancel") && <Button size="small" danger onClick={() => ask(tr("ยกเลิก {0}", c.no), `/credits/${c.id}/cancel`, tr("ยกเลิกแล้ว"))}>{tr("ยกเลิก")}</Button>}</Space>).slice(0, 4), { title: tr("คงเหลือ"), align: "right" as const, render: (_: any, c: any) => <b>{money(left(c))}</b> }, ...cols((c) => <Space>{left(c) > 0 && can("credit.allocate") && <Button size="small" onClick={() => { allocForm.resetFields(); allocForm.setFieldsValue({ amount: left(c) }); setAlloc(c); }}>{tr("หักบิล")}</Button>}{!c.allocations.length && can("credit.cancel") && <Button size="small" danger onClick={() => ask(tr("ยกเลิก {0}", c.no), `/credits/${c.id}/cancel`, tr("ยกเลิกแล้ว"))}>{tr("ยกเลิก")}</Button>}</Space>).slice(5)]} />,
          },
          { key: "other", label: tr("ไม่ผ่าน / ยกเลิก"), children: <Table scroll={{ x: "max-content" }} rowKey="id" dataSource={rows.filter((c) => ["rejected", "cancelled"].includes(c.status))} columns={cols(() => null)} /> },
          {
            key: "bal",
            label: tr("ยอดคงเหลือต่อร้าน ({0})", bal.data?.length ?? 0),
            children: <Table scroll={{ x: "max-content" }} rowKey="cusId" dataSource={bal.data || []} pagination={false} columns={[
              { title: tr("ลูกค้า"), render: (_, b: any) => `${b.cusName} (${b.cusId})` },
              { title: tr("CN คงเหลือ"), dataIndex: "left", align: "right", render: (v) => <b>{money(v)}</b> },
              { title: tr("จำนวนใบ"), dataIndex: "credits", align: "right" },
              { title: tr("ค้างนานสุด"), dataIndex: "oldestDays", align: "right", render: (v) => tr("{0} วัน", v) },
            ]} />,
          },
        ]} />
      </Card>

      <Modal title={tr("ตรวจ CN {0} · {1}", checking?.draftNo || "", checking?.cusName || "")} open={!!checking} width={820} okText={tr("ตรวจแล้ว")} cancelText={tr("ยกเลิก")} onOk={check} onCancel={() => setChecking(null)} destroyOnClose>
        {checking && (
          <>
            <Table scroll={{ x: "max-content" }} rowKey={(_, i) => String(i)} size="small" pagination={false} dataSource={checking.lines} columns={[
              { title: tr("สินค้า"), render: (_, l: any) => <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}</div></> },
              { title: tr("จำนวน (หน่วยย่อย)"), dataIndex: "qtyBase", align: "right", render: qty },
              ...(checking.topic === "price_fix" ? [{ title: tr("ราคาเดิม → ใหม่"), render: (_: any, l: any) => `${money(l.oldPriceBase)} → ${money(l.newPriceBase)}` }] : []),
              { title: tr("ราคา/หน่วยย่อย"), render: (_, l: any, i) => <InputNumber min={0} defaultValue={l.priceBase} onChange={(v) => setEdits((e) => ({ ...e, [i]: { ...e[i], priceBase: v ?? undefined } }))} /> },
              { title: tr("หักของแถม"), render: (_, l: any, i) => <InputNumber min={0} defaultValue={l.promoDeduct} onChange={(v) => setEdits((e) => ({ ...e, [i]: { ...e[i], promoDeduct: v ?? 0 } }))} /> },
            ]} />
            <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>{tr("ตรวจของคืนตรงรายการ และราคาตรงกับที่ลูกค้าซื้อ · ราคาใน CN สูงกว่าราคาที่ลูกค้าซื้อไม่ได้ · ยอดปัจจุบัน")}{" "}{money(checking.amount)}{Number(checking.deductPct) > 0 ? tr(" (หัก {0}%)", Number(checking.deductPct)) : ""}
            </Typography.Paragraph>
          </>
        )}
      </Modal>

      <Modal title={tr("หัก CN {0} (เหลือ {1})", alloc?.no || "", money(alloc ? left(alloc) : 0))} open={!!alloc} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={doAlloc} onCancel={() => setAlloc(null)} destroyOnClose>
        <Form form={allocForm} layout="vertical">
          <Form.Item name="billRef" label={tr("บิลที่หัก / เลขที่เก็บเงิน")} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="amount" label={tr("ยอดที่หัก")} rules={[{ required: true }]}><InputNumber min={0.01} max={alloc ? left(alloc) : undefined} style={{ width: 200 }} /></Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={tr("CN ที่ไม่มีของคืน (ต้องพี่แจ็คอนุมัติ)")} open={newOpen} width={860} okText={tr("สร้าง")} cancelText={tr("ยกเลิก")} onOk={createNoReturn} onCancel={() => setNewOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Space wrap>
            <Form.Item name="topic" label={tr("ประเภท")}><Select style={{ width: 220 }} options={Object.entries(CN_TOPIC_C).filter(([k]) => k !== "return").map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
            <Form.Item name="cus" label={tr("ลูกค้า")} rules={[{ required: true, message: tr("เลือกลูกค้า") }]} getValueFromEvent={(id: string, c: any) => c || { cusId: id, name: id }} getValueProps={(v: any) => ({ value: v?.cusId })}><CustomerPicker style={{ width: 300 }} /></Form.Item>
            <Form.Item name="billId" label={tr("บิลเดิมที่อ้าง")}><Input /></Form.Item>
          </Space>
          <Form.List name="lines">
            {(fields, { add, remove }) => (
              <>
                {fields.map((f) => (
                  <Space key={f.key} wrap align="start">
                    <Form.Item name={[f.name, "proId"]} rules={[{ required: true }]} style={{ width: 280 }}><ProductPicker /></Form.Item>
                    <Form.Item name={[f.name, "qtyBase"]} rules={[{ required: true }]}><InputNumber min={0.001} placeholder={tr("จำนวน (หน่วยย่อย)")} style={{ width: 150 }} /></Form.Item>
                    <Form.Item name={[f.name, "oldPriceBase"]} rules={[{ required: true }]}><InputNumber min={0} placeholder={tr("ราคาเดิม/หน่วยย่อย")} style={{ width: 160 }} /></Form.Item>
                    <Form.Item name={[f.name, "newPriceBase"]} rules={[{ required: true }]}><InputNumber min={0} placeholder={tr("ราคาที่ถูก/หน่วยย่อย")} style={{ width: 160 }} /></Form.Item>
                    <Button type="text" danger onClick={() => remove(f.name)}>{tr("ลบ")}</Button>
                  </Space>
                ))}
                <Button size="small" onClick={() => add({})}>{tr("เพิ่มรายการ")}</Button>
              </>
            )}
          </Form.List>
          <Space wrap style={{ marginTop: 12 }}>
            <Form.Item name="settle" label={tr("ลูกค้าได้รับโดย")}><Select style={{ width: 240 }} options={Object.entries(SETTLE).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
            <Form.Item name="vatDoc" label=" " valuePropName="checked"><Checkbox>{tr("ใบลดหนี้ภาษี")}</Checkbox></Form.Item>
          </Space>
          <Form.Item name="note" label={tr("เหตุผล / หมายเหตุ")}><Input /></Form.Item>
          <Typography.Text type="secondary">{tr("ราคาใหม่ต้องไม่ต่ำกว่าทุน (ระบบตรวจ)")}</Typography.Text>
        </Form>
      </Modal>
    </div>
  );
}
