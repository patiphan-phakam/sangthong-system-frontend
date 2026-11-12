"use client";
// ตั้งค่าระบบจัดซื้อ (พี่แจ็ค) — ผู้ขาย/แผนก/หน่วยซื้อ อยู่ที่หน้าผู้ขาย; บทบาทผู้ใช้ตอนนี้ตั้งที่ env ของ service (รอเชื่อม Role/Module ของ core)
import { Alert, Button, Card, Form, InputNumber, Modal, Radio, Space, Switch, Table, Typography } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";

export default function PurchasingSettingsPage() {
  const api = usePif();
  const { has } = useRoles("purchasing");
  const s = useLoad<any>(() => (api.ready ? api.purchasing.get("/settings") : null), [api]);
  const reasons = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/reject-reasons") : null), [api]);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const autoOn = Form.useWatch("autoOn", form);
  const can = has("approver");

  useEffect(() => {
    if (s.data) form.setFieldsValue({ ...s.data, autoOn: s.data.po_auto_cancel_days !== null, po_auto_cancel_days: s.data.po_auto_cancel_days ?? 30 });
  }, [s.data, form]);

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { po_auto_cancel_days: v.autoOn ? v.po_auto_cancel_days : null, reapprove_on_increase: !!v.reapprove_on_increase, promo_growth_pct: v.promo_growth_pct, promo_baseline_months: v.promo_baseline_months };
    if (await run(api.purchasing.put("/settings", body), "บันทึกค่าตั้งแล้ว")) s.reload();
  };
  const runNow = async () => {
    setBusy(true);
    const r = await run<any[]>(api.purchasing.post("/jobs/auto-cancel"));
    setBusy(false);
    if (r) Modal.info({ title: "ยกเลิกยอดค้างอัตโนมัติ", content: r.length ? `ปิดยอดค้าง ${r.length} ใบ: ${r.map((x) => `${x.no} (${x.status === "closed" ? "ปิดใบ" : "ยกเลิก"})`).join(", ")}` : "ไม่มี PO ที่ค้างเกินกำหนด" });
  };

  return (
    <div>
      <PageCard title="ตั้งค่าระบบจัดซื้อ" extra={can && <Button type="primary" onClick={save}>บันทึก</Button>}>
        {!can && <Alert style={{ marginBottom: 12 }} type="info" showIcon message="ดูได้อย่างเดียว — แก้ได้เฉพาะผู้อนุมัติ (พี่แจ็ค)" />}
        <Form form={form} layout="vertical" disabled={!can}>
          <Card size="small" title="ใบสั่งซื้อ" style={{ marginBottom: 12 }}>
            <Space wrap align="end">
              <Form.Item name="autoOn" label="ยกเลิกยอดค้างอัตโนมัติ" valuePropName="checked"><Switch /></Form.Item>
              {autoOn && <Form.Item name="po_auto_cancel_days" label="เมื่อส่งผู้แทนแล้วครบ (วัน)" rules={[{ required: true, type: "number", min: 7, max: 365, message: "7–365 วัน" }]}><InputNumber min={7} max={365} /></Form.Item>}
              <Button disabled={!can} loading={busy} onClick={runNow}>รันตอนนี้</Button>
            </Space>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 12 }}>
              PO ที่ส่ง/ตกลงกับผู้แทนแล้ว ค้างเกินกำหนด → ปิดยอดค้างทุกบรรทัด ส่วนที่รับแล้วเก็บไว้ (รับแล้วบางส่วน = ปิดใบ, ยังไม่ได้รับเลย = ยกเลิก) — ระบบรันเองทุกชั่วโมง ดูได้ที่ภาพรวมจัดซื้อและประวัติการทำงาน
            </Typography.Paragraph>
            <Form.Item name="reapprove_on_increase" label="ยอดหลังตกลงกับผู้แทนสูงกว่าที่อนุมัติ" valuePropName="checked" extra="เปิด = ต้องให้ผู้อนุมัติเป็นคนยืนยันข้อตกลงเท่านั้น · ปิด = ผู้ยืนยันกดได้ ระบบเตือนและบันทึกประวัติ">
              <Switch checkedChildren="ต้องอนุมัติใหม่" unCheckedChildren="แค่เตือน" />
            </Form.Item>
          </Card>
          <Card size="small" title="วิเคราะห์โปรโมชั่น" style={{ marginBottom: 12 }}>
            <Space wrap>
              <Form.Item name="promo_growth_pct" label="เกณฑ์ &quot;ไปต่อ&quot; — ยอดโตอย่างน้อย (%)"><InputNumber min={0} max={500} /></Form.Item>
              <Form.Item name="promo_baseline_months" label="เทียบค่าเฉลี่ยก่อนเริ่มโปร"><Radio.Group optionType="button" options={[{ value: 3, label: "3 เดือน" }, { value: 6, label: "6 เดือน" }]} /></Form.Item>
            </Space>
          </Card>
        </Form>
      </PageCard>
      <PageCard title="ที่ตั้งที่อื่น">
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 2 }}>
          <li>บริษัท / แผนก / ผู้แทน / เครดิต / อายุสินค้าขั้นต่ำ — <Link href="/page/purchasing/suppliers">หน้าผู้ขาย</Link></li>
          <li>ผู้ขาย แผนก หน่วยซื้อ ตัวคูณจุดสั่งซื้อ รายสินค้า — <Link href="/page/purchasing/reorder">หน้าถึงจุดสั่งซื้อ</Link> (ปุ่มตั้งค่าของแต่ละสินค้า)</li>
          <li>ใครยืนยันข้อตกลงกับผู้แทน / ใครอนุมัติ / ใครรับของ — ตอนนี้ตั้งที่ค่าระบบของ service (<code>PURCHASING_ROLES</code>) แจ้งผู้ดูแลระบบให้แก้ จนกว่าจะเชื่อมกับสิทธิ์ผู้ใช้ของ Admin</li>
          <li>ไฟล์ตั้งต้นจาก MemberSoft (ผู้ขาย แผนก ราคาซื้อล่าสุด ดีล) — นำเข้าครั้งเดียวตอนเริ่มใช้</li>
        </ul>
      </PageCard>
      <PageCard title="เหตุผลไม่รับ / ตีกลับ">
        <Table rowKey="code" size="small" pagination={false} dataSource={reasons.data || []} columns={[{ title: "รหัส", dataIndex: "code", width: 140 }, { title: "เหตุผล", dataIndex: "label" }]} />
      </PageCard>
    </div>
  );
}
