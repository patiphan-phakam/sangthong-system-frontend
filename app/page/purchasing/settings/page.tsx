"use client";
// ตั้งค่าระบบจัดซื้อ (พี่แจ็ค) — ผู้ขาย/แผนก/หน่วยซื้อ อยู่ที่หน้าผู้ขาย; สิทธิ์ของผู้ใช้ตั้งที่หน้า ตั้งค่าสิทธิ์
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Form, InputNumber, Modal, Radio, Select, Space, Switch, Table, Typography } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";

export default function PurchasingSettingsPage() {
  const api = usePif();
  const perms = usePerms("purchasing");
  const s = useLoad<any>(() => (api.ready ? api.purchasing.get("/settings") : null), [api]);
  const reasons = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/reject-reasons") : null), [api]);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const autoOn = Form.useWatch("autoOn", form);
  const approvalMode = Form.useWatch("approval_mode", form);
  const can = perms.can("settings.manage");

  useEffect(() => {
    if (s.data) form.setFieldsValue({ ...s.data, autoOn: s.data.po_auto_cancel_days !== null, po_auto_cancel_days: s.data.po_auto_cancel_days ?? 30 });
  }, [s.data, form]);

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { po_auto_cancel_days: v.autoOn ? v.po_auto_cancel_days : null, reapprove_on_increase: !!v.reapprove_on_increase, approval_mode: v.approval_mode, auto_approve_limit: v.approval_mode === "limit" ? v.auto_approve_limit : null, rep_flow: v.rep_flow, rep_stock_link_hours: v.rep_stock_link_hours, promo_growth_pct: v.promo_growth_pct, promo_baseline_months: v.promo_baseline_months };
    if (await run(api.purchasing.put("/settings", body), tr("บันทึกค่าตั้งแล้ว"))) s.reload();
  };
  const runNow = async () => {
    setBusy(true);
    const r = await run<any[]>(api.purchasing.post("/jobs/auto-cancel"));
    setBusy(false);
    if (r) Modal.info({ title: tr("ยกเลิกยอดค้างอัตโนมัติ"), content: r.length ? tr("ปิดยอดค้าง {0} ใบ: {1}", r.length, r.map((x) => `${x.no} (${x.status === "closed" ? tr("ปิดใบ") : tr("ยกเลิก")})`).join(", ")) : tr("ไม่มี PO ที่ค้างเกินกำหนด") });
  };

  return (
    <div>
      <PageCard title={tr("ตั้งค่าระบบจัดซื้อ")} extra={can && <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>}>
        {!can && <Alert style={{ marginBottom: 12 }} type="info" showIcon message={tr("ดูได้อย่างเดียว — คุณไม่มีสิทธิ์แก้ค่าตั้ง")} />}
        <Form form={form} layout="vertical" disabled={!can}>
          <Card size="small" title={tr("ใบสั่งซื้อ")} style={{ marginBottom: 12 }}>
            <Space wrap align="end">
              <Form.Item name="autoOn" label={tr("ยกเลิกยอดค้างอัตโนมัติ")} valuePropName="checked"><Switch /></Form.Item>
              {autoOn && <Form.Item name="po_auto_cancel_days" label={tr("เมื่อส่งผู้แทนแล้วครบ (วัน)")} rules={[{ required: true, type: "number", min: 7, max: 365, message: tr("7–365 วัน") }]}><InputNumber min={7} max={365} /></Form.Item>}
              <Button disabled={!can} loading={busy} onClick={runNow}>{tr("รันตอนนี้")}</Button>
            </Space>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 12 }}>{tr("PO ที่ส่ง/ตกลงกับผู้แทนแล้ว ค้างเกินกำหนด → ปิดยอดค้างทุกบรรทัด ส่วนที่รับแล้วเก็บไว้ (รับแล้วบางส่วน = ปิดใบ, ยังไม่ได้รับเลย = ยกเลิก) — ระบบรันเองทุกชั่วโมง ดูได้ที่ภาพรวมจัดซื้อและประวัติการทำงาน")}</Typography.Paragraph>
            <Form.Item name="reapprove_on_increase" label={tr("ยอดหลังตกลงกับผู้แทนสูงกว่าที่อนุมัติ")} valuePropName="checked" extra={tr("เปิด = ต้องให้ผู้อนุมัติเป็นคนยืนยันข้อตกลงเท่านั้น · ปิด = ผู้ยืนยันกดได้ ระบบเตือนและบันทึกประวัติ")}>
              <Switch checkedChildren={tr("ต้องอนุมัติใหม่")} unCheckedChildren={tr("แค่เตือน")} />
            </Form.Item>
          </Card>
          <Card size="small" title={tr("ขั้นตอนอนุมัติและส่งต่อ")} style={{ marginBottom: 12 }}>
            <Form.Item name="approval_mode" label={tr("การอนุมัติใบสั่งซื้อ")}>
              <Select
                style={{ maxWidth: 520 }}
                options={[
                  { value: "self", label: tr("ผู้อนุมัติสร้าง/ส่งเอง = อนุมัติในตัว (คนอื่นยังต้องรออนุมัติ)") },
                  { value: "limit", label: tr("เหมือนข้างบน + ใบที่ยอดไม่เกินวงเงิน อนุมัติอัตโนมัติ") },
                  { value: "always", label: tr("ทุกใบต้องรออนุมัติ (แบบเดิม)") },
                  { value: "none", label: tr("ไม่ต้องอนุมัติ (ส่งแล้วถือว่าอนุมัติเลย)") },
                ]}
              />
            </Form.Item>
            {approvalMode === "limit" && (
              <Form.Item name="auto_approve_limit" label={tr("วงเงินอนุมัติอัตโนมัติ (บาท ก่อน VAT ต่อใบ)")} rules={[{ required: true, type: "number", min: 1, message: tr("ใส่วงเงินมากกว่า 0") }]}>
                <InputNumber min={1} style={{ width: 200 }} />
              </Form.Item>
            )}
            <Form.Item name="rep_flow" label={tr("การส่งผู้แทนและยืนยันข้อตกลง")}>
              <Select
                style={{ maxWidth: 520 }}
                options={[
                  { value: "merged", label: tr("ปุ่มเดียว: ส่งผู้แทนและยืนยันข้อตกลง (ยังมีปุ่มส่งอย่างเดียวถ้าต้องรอผู้แทนตอบ)") },
                  { value: "full", label: tr("แยก 2 ปุ่ม: ส่งผู้แทน แล้วค่อยยืนยันข้อตกลง (แบบเดิม)") },
                  { value: "skip", label: tr("ข้ามทั้งสองขั้น: อนุมัติแล้วรับของได้เลย") },
                ]}
              />
            </Form.Item>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>{tr("ทุกการอนุมัติอัตโนมัติถูกบันทึกในประวัติการทำงานพร้อมเหตุผล (เช่น \"ผู้อนุมัติสร้างเอง\") · เปลี่ยนค่านี้มีผลกับใบที่ส่งหลังจากบันทึก")}</Typography.Paragraph>
          </Card>
          <Card size="small" title={tr("ลิงก์ให้ผู้แทน")} style={{ marginBottom: 12 }}>
            <Form.Item name="rep_stock_link_hours" label={tr("อายุลิงก์ดูสต๊อก/ยอดขาย (ชั่วโมง)")} extra={tr("ค่าเริ่มต้นตอนออกลิงก์ (ตั้งเองรายลิงก์ได้ที่หน้าดีล) — ผู้แทนเห็นเฉพาะสถานะสต๊อกและยอดขายเฉลี่ยของสินค้าแผนกตัวเอง")} rules={[{ required: true, type: "number", min: 1, max: 168 }]}>
              <InputNumber min={1} max={168} style={{ width: 120 }} />
            </Form.Item>
          </Card>
          <Card size="small" title={tr("วิเคราะห์โปรโมชั่น")} style={{ marginBottom: 12 }}>
            <Space wrap>
              <Form.Item name="promo_growth_pct" label={tr("เกณฑ์ &quot;ไปต่อ&quot; — ยอดโตอย่างน้อย (%)")}><InputNumber min={0} max={500} /></Form.Item>
              <Form.Item name="promo_baseline_months" label={tr("เทียบค่าเฉลี่ยก่อนเริ่มโปร")}><Radio.Group optionType="button" options={[{ value: 3, label: tr("3 เดือน") }, { value: 6, label: tr("6 เดือน") }]} /></Form.Item>
            </Space>
          </Card>
        </Form>
      </PageCard>
      <PageCard title={tr("ที่ตั้งที่อื่น")}>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 2 }}>
          <li>{tr("บริษัท / แผนก / ผู้แทน / เครดิต / อายุสินค้าขั้นต่ำ —")}{" "}<Link href="/page/purchasing/suppliers">{tr("หน้าผู้ขาย")}</Link></li>
          <li>{tr("ผู้ขาย แผนก หน่วยซื้อ ตัวคูณจุดสั่งซื้อ รายสินค้า —")}{" "}<Link href="/page/purchasing/reorder">{tr("หน้าถึงจุดสั่งซื้อ")}</Link>{" "}{tr("(ปุ่มตั้งค่าของแต่ละสินค้า)")}</li>
          <li>{tr("ให้พอขายกี่เดือน / ระดับเตือนสต๊อกและสี / สูตรเหลือขายกี่วัน —")}{" "}<Link href="/page/purchasing/reorder">{tr("หน้าถึงจุดสั่งซื้อ")}</Link>{" "}{tr("(ปุ่มตั้งค่าแจ้งเตือน)")}</li>
          <li>{tr("ใครยืนยันข้อตกลงกับผู้แทน / ใครอนุมัติ / ใครรับของ — ตอนนี้ตั้งที่ค่าระบบของ service (")}<code>PURCHASING_ROLES</code>{tr(") แจ้งผู้ดูแลระบบให้แก้ จนกว่าจะเชื่อมกับสิทธิ์ผู้ใช้ของ Admin")}</li>
          <li>{tr("ไฟล์ตั้งต้นจาก MemberSoft (ผู้ขาย แผนก ราคาซื้อล่าสุด ดีล) — นำเข้าครั้งเดียวตอนเริ่มใช้")}</li>
        </ul>
      </PageCard>
      <PageCard title={tr("เหตุผลไม่รับ / ตีกลับ")}>
        <Table scroll={{ x: "max-content" }} rowKey="code" size="small" pagination={false} dataSource={reasons.data || []} columns={[{ title: tr("รหัส"), dataIndex: "code", width: 140 }, { title: tr("เหตุผล"), dataIndex: "label", render: (v: string) => trMsg(v) }]} />
      </PageCard>
    </div>
  );
}
