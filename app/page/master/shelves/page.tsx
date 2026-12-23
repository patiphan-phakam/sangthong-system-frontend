"use client";
// จุดวางขายหน้าร้าน (VAL-0011 P-05, SRC-0080) — เพิ่มจุดใหม่เองได้ · ใช้เรียงใบหยิบ/ตรวจบิล + แสดงในหน้าร้าน (POS)
// คนละเรื่องกับจุดวางในคลัง (inventory location) · ย้ายสินค้าเข้าจุดวางทำที่หน้าสินค้า (มุมขวาบน)
// + สถานะส่งสินค้ากลับระบบเดิม (core) — VAL-0011 P-02: ข้อมูลหลักเป็นต้นฉบับ
import { tr } from "@/app/lib/pif/i18n";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Collapse, Form, Input, InputNumber, Modal, Space, Statistic, Switch, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";

function CoreSyncCard() {
  const api = usePif();
  const st = useLoad<any>(() => (api.ready ? api.master.get("/core-sync") : null), [api]);
  const [preview, setPreview] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const doPreview = async () => {
    setBusy(true);
    const r = await run(api.master.post("/core-sync/preview", { limit: 100 }));
    setBusy(false);
    if (r) setPreview(r);
  };
  const retry = async (all: boolean) => {
    if (all && !(await new Promise((ok) => Modal.confirm({ title: tr("ส่งสินค้าทุกตัวไประบบเดิมใหม่?"), content: tr("ระบบเดิมจะถูกแก้ให้ตรงกับข้อมูลหลักทั้งหมด (ชื่อ หน่วย บาร์โค้ด จุดวาง) — ลองดูตัวอย่างก่อน"), onOk: () => ok(true), onCancel: () => ok(false) })))) return;
    (await run(api.master.post("/core-sync/retry", { all }), tr("เข้าคิวแล้ว"))) && st.reload();
  };
  const s = st.data;
  return (
    <PageCard title={tr("ส่งสินค้ากลับระบบเดิม (core)")}>
      {s && !s.enabled && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ยังไม่เปิดส่งจริง (CORE_SYNC_ENABLED) — แก้ในข้อมูลหลักจะเข้าคิวไว้ ส่งเมื่อเปิด · กด \"ลองดูตัวอย่าง\" เพื่อดูว่าระบบเดิมจะเปลี่ยนอะไร (ไม่เขียน)")} />}
      <Space size={32} wrap>
        <Statistic title={tr("รอส่ง")} value={s?.pending ?? "-"} loading={st.loading} />
        <Statistic title={tr("ส่งไม่สำเร็จ (กำลังลองใหม่)")} value={s?.failing ?? "-"} valueStyle={s?.failing ? { color: "#cf1322" } : undefined} loading={st.loading} />
        <Space>
          <Button onClick={st.reload}>{tr("รีเฟรช")}</Button>
          <Button loading={busy} onClick={doPreview}>{tr("ลองดูตัวอย่าง 100 ตัว (ไม่เขียน)")}</Button>
          {!!s?.failing && <Button onClick={() => retry(false)}>{tr("ลองส่งที่ผิดใหม่")}</Button>}
          <Button danger onClick={() => retry(true)}>{tr("ส่งทุกตัวใหม่")}</Button>
        </Space>
      </Space>
      {!!s?.errors?.length && (
        <Table scroll={{ x: "max-content" }} size="small" rowKey="productId" style={{ marginTop: 12 }} pagination={false} dataSource={s.errors}
          columns={[
            { title: tr("สินค้า"), render: (_, r: any) => <Link href={`/page/master/products/${r.productId}`}>{r.code} · {r.nameTh}</Link> },
            { title: tr("ครั้ง"), dataIndex: "attempts", width: 60 },
            { title: tr("ข้อผิดพลาด"), dataIndex: "lastError" },
            { title: tr("แก้เมื่อ"), render: (_, r: any) => dateTime(r.queuedAt), width: 150 },
          ]} />
      )}
      {preview && (
        <div style={{ marginTop: 12 }}>
          <Typography.Text>{tr("ตรวจ {0} ตัว · ไม่เปลี่ยน {1} · จะเปลี่ยน {2} · ส่งไม่ได้ {3}", preview.checked, preview.unchanged, preview.changed, preview.failed)}</Typography.Text>
          <div style={{ margin: "6px 0" }}>{Object.entries(preview.counts).map(([k, n]) => <Tag key={k}>{k} {String(n)}</Tag>)}</div>
          <Collapse size="small" items={[{ key: "s", label: tr("ตัวอย่าง ({0})", preview.samples.length), children: (
            <Table scroll={{ x: "max-content" }} size="small" rowKey="code" pagination={false} dataSource={preview.samples}
              columns={[
                { title: tr("สินค้า"), width: 260, render: (_, r: any) => `${r.code} (${r.coreProId || "-"}) ${r.nameTh}` },
                { title: tr("สิ่งที่จะเปลี่ยนในระบบเดิม"), render: (_, r: any) => r.error ? <Typography.Text type="danger">{r.error}</Typography.Text> : r.changes.map((c: string, i: number) => <div key={i}>{c}</div>) },
              ]} />
          ) }]} />
        </div>
      )}
    </PageCard>
  );
}

export default function ShelvesPage() {
  const api = usePif();
  const { can } = usePerms("master");
  const list = useLoad<any[]>(() => (api.ready ? api.master.get("/shelf-locations") : null), [api]);
  const [edit, setEdit] = useState<any>(null);
  const [form] = Form.useForm();
  const open = (r: any) => {
    setEdit(r || {});
    form.setFieldsValue(r ? { code: r.code, name: r.name, sortOrder: r.sortOrder, active: r.active } : { code: "", name: "", sortOrder: ((list.data || []).reduce((m, x) => Math.max(m, x.sortOrder), 0) || 0) + 1, active: true });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const ok = edit?.id ? await run(api.master.patch(`/shelf-locations/${edit.id}`, v), tr("บันทึกแล้ว")) : await run(api.master.post("/shelf-locations", v), tr("เพิ่มจุดวางแล้ว"));
    if (ok) {
      setEdit(null);
      list.reload();
    }
  };
  return (
    <div>
      <PageCard title={tr("จุดวางขายหน้าร้าน")} extra={can("shelf.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>{tr("เพิ่มจุดวาง")}</Button>}>
        <Typography.Paragraph type="secondary">
          {tr("ชั้น/โซนที่วางสินค้าขายในร้าน — ใบหยิบ/ตรวจบิลเรียงตาม \"ลำดับเดินหยิบ\" แล้วตามลำดับของสินค้าในจุดนั้น และแสดงในหน้าร้าน (POS) · ย้ายสินค้าเข้าจุดวางที่หน้าสินค้า (มุมขวาบน) · ไม่ใช่จุดวางในคลังสินค้า")}
        </Typography.Paragraph>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={list.loading} dataSource={list.data || []} pagination={false}
          columns={[
            { title: tr("ลำดับเดินหยิบ"), dataIndex: "sortOrder", width: 110 },
            { title: tr("รหัส"), dataIndex: "code", width: 120 },
            { title: tr("ชื่อ"), dataIndex: "name" },
            { title: tr("สินค้า"), dataIndex: "products", width: 90, align: "right" },
            { title: tr("สถานะ"), width: 100, render: (_, r: any) => (r.active ? <Tag color="green">{tr("ใช้งาน")}</Tag> : <Tag>{tr("ปิด")}</Tag>) },
            { title: "", width: 60, render: (_, r: any) => can("shelf.manage") && <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} /> },
          ]} />
      </PageCard>
      {can("product.manage") && <CoreSyncCard />}
      <Modal open={!!edit} title={edit?.id ? tr("แก้จุดวาง") : tr("เพิ่มจุดวาง")} onOk={save} onCancel={() => setEdit(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label={tr("รหัส")} tooltip={tr("ส่งไประบบเดิมเป็น shelf_id — ระบบเดิมใช้ตัวเลข เช่น 1019")} rules={[{ required: true, pattern: /^[A-Za-z0-9ก-๙_.-]{1,30}$/, message: tr("ตัวอักษร/ตัวเลข ไม่เกิน 30 ตัว") }]}><Input maxLength={30} /></Form.Item>
          <Form.Item name="name" label={tr("ชื่อ")} rules={[{ required: true, message: tr("ใส่ชื่อ") }]}><Input maxLength={120} placeholder={tr("เช่น ชั้นยาแก้ปวด หน้าเคาน์เตอร์")} /></Form.Item>
          <Form.Item name="sortOrder" label={tr("ลำดับเดินหยิบ")}><InputNumber min={0} max={99999} /></Form.Item>
          <Form.Item name="active" label={tr("ใช้งาน")} valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
