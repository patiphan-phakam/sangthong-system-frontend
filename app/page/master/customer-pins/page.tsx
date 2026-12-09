"use client";
// ปักหมุดตำแหน่งลูกค้า (งานขนส่ง) — แทนการส่ง Map เข้า LINE แล้วให้คนอื่นปักให้
// ขนส่งมีสิทธิ์ customer_location.manage: แก้ได้เฉพาะพิกัด ไม่แตะข้อมูลอื่นของลูกค้า · ทุกครั้งบันทึกว่าใครปัก (ดูในประวัติ)
import { tr } from "@/app/lib/pif/i18n";
import { AimOutlined, EnvironmentOutlined } from "@ant-design/icons";
import { Button, Col, Form, Input, InputNumber, Modal, Row, Segmented, Select, Space, Table, Tag, Typography, message } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ADDRESS_KIND, GEO_SOURCE, mapUrl, parseLatLng } from "@/app/lib/pif/party";

export default function CustomerPinsPage() {
  const api = usePif();
  const { can } = usePerms("master");
  const canPin = can("customer_location.manage", "customer.manage");
  const [missing, setMissing] = useState<"true" | "false">("true");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useLoad<{ total: number; rows: any[] }>(() => (api.ready ? api.master.get("/customer-pins", { params: { missing, q: q || undefined, take: 30, skip: (page - 1) * 30 } }) : null), [api, missing, q, page]);
  const [pinning, setPinning] = useState<any>(null);
  const [form] = Form.useForm();

  const open = (a: any) => {
    setPinning(a);
    form.resetFields();
    form.setFieldsValue({ lat: a.lat == null ? null : Number(a.lat), lng: a.lng == null ? null : Number(a.lng), geoSource: a.geoSource || "pin", pinNote: a.pinNote || "" });
  };
  const paste = (text: string) => {
    const p = parseLatLng(text);
    if (!p) return message.warning(tr("ไม่พบพิกัดในข้อความ — ลิงก์สั้น maps.app.goo.gl ให้เปิดแล้วคัดลอกตัวเลขพิกัดแทน"));
    form.setFieldsValue({ ...p, geoSource: "pin" });
  };
  const gps = () => {
    if (!navigator.geolocation) return message.warning(tr("เครื่องนี้ไม่รองรับ GPS"));
    navigator.geolocation.getCurrentPosition(
      (p) => form.setFieldsValue({ lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)), geoSource: "gps" }),
      () => message.warning(tr("อ่านตำแหน่งไม่ได้ — อนุญาตให้เบราว์เซอร์ใช้ตำแหน่งก่อน"))
    );
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const c = pinning.party?.customer;
    const r = await run(api.master.put(`/customers/${c.id}/addresses/${pinning.id}/location`, { lat: v.lat, lng: v.lng, geoSource: v.geoSource, pinNote: v.pinNote || null }), tr("ปักหมุดแล้ว"));
    if (r) {
      setPinning(null);
      list.reload();
    }
  };

  return (
    <div>
      <PageCard title={tr("ปักหมุดตำแหน่งลูกค้า")}>
        <Space wrap>
          <Segmented value={missing} onChange={(v) => { setPage(1); setMissing(v as any); }} options={[{ value: "true", label: tr("ยังไม่มีพิกัด") }, { value: "false", label: tr("ทั้งหมด") }]} />
          <Input.Search allowClear placeholder={tr("รหัส / ชื่อลูกค้า / ที่อยู่ / สายส่ง")} style={{ width: 340 }} onSearch={(v) => { setPage(1); setQ(v.trim()); }} />
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>{tr("ที่อยู่จัดส่ง/สำนักงานของลูกค้า {0} รายการ · ปักแล้วบันทึกชื่อคนปักและเวลาทุกครั้ง", list.data?.total ?? 0)}</Typography.Paragraph>
      </PageCard>
      <PageCard title={tr("รายการ")}>
        <Table
          rowKey="id"
          size="middle"
          loading={list.loading}
          dataSource={list.data?.rows || []}
          pagination={{ current: page, pageSize: 30, total: list.data?.total || 0, onChange: setPage, showSizeChanger: false }}
          scroll={{ x: 1000 }}
          columns={[
            { title: tr("ลูกค้า"), width: 220, render: (_, a: any) => <><Link href={`/page/master/customers/${a.party?.customer?.id}`}>{a.party?.customer?.code}</Link> {a.party?.customer?.displayName}{a.label ? <div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{a.label}</Typography.Text></div> : null}</> },
            { title: tr("ที่อยู่"), render: (_, a: any) => <><Tag>{ADDRESS_KIND[a.kind] || a.kind}</Tag>{[a.line1, a.subdistrict, a.district, a.province].filter(Boolean).join(" ")}</> },
            { title: tr("สายส่ง"), dataIndex: "transportLineRef", width: 100, render: (v) => v || "-" },
            { title: tr("ติดต่อ"), width: 150, render: (_, a: any) => (a.party?.contacts || []).map((c: any, i: number) => <div key={i} style={{ fontSize: 12 }}>{c.name}{c.phone ? ` ${c.phone}` : ""}</div>) },
            {
              title: tr("พิกัด"), width: 200,
              render: (_, a: any) => a.lat != null
                ? <><a href={mapUrl(a)} target="_blank" rel="noreferrer"><EnvironmentOutlined /> {Number(a.lat).toFixed(5)}, {Number(a.lng).toFixed(5)}</a><div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{GEO_SOURCE[a.geoSource] || a.geoSource}{a.geoVerifiedBy ? ` · ${a.geoVerifiedBy} ${dateTime(a.geoVerifiedAt)}` : ""}</Typography.Text></div></>
                : <Tag color="orange">{tr("ยังไม่มีพิกัด")}</Tag>,
            },
            { title: "", width: 90, render: (_, a: any) => canPin && <Button size="small" type={a.lat == null ? "primary" : "default"} icon={<AimOutlined />} onClick={() => open(a)}>{a.lat == null ? tr("ปักหมุด") : tr("แก้")}</Button> },
          ]}
        />
      </PageCard>

      <Modal title={tr("ปักหมุด — {0}", `${pinning?.party?.customer?.code || ""} ${pinning?.party?.customer?.displayName || ""}`)} open={!!pinning} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setPinning(null)} destroyOnClose>
        <Typography.Paragraph type="secondary">{[pinning?.line1, pinning?.district, pinning?.province].filter(Boolean).join(" ")}</Typography.Paragraph>
        <Input.Search placeholder={tr("วางพิกัดหรือลิงก์ Google Maps (เช่น 13.7563, 100.5018)")} enterButton={tr("ใช้")} onSearch={paste} onPaste={(e) => { const t = e.clipboardData.getData("text"); if (parseLatLng(t)) { e.preventDefault(); paste(t); } }} style={{ marginBottom: 8 }} />
        <Button icon={<AimOutlined />} onClick={gps} style={{ marginBottom: 12 }}>{tr("ใช้ตำแหน่งปัจจุบัน (ยืนอยู่หน้าร้าน)")}</Button>
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            <Col span={12}><Form.Item name="lat" label={tr("ละติจูด")} rules={[{ required: true, message: tr("ใส่พิกัด") }]}><InputNumber min={-90} max={90} step={0.000001} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="lng" label={tr("ลองจิจูด")} rules={[{ required: true, message: tr("ใส่พิกัด") }]}><InputNumber min={-180} max={180} step={0.000001} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={10}><Form.Item name="geoSource" label={tr("ที่มาของพิกัด")}><Select options={Object.entries(GEO_SOURCE).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
            <Col span={14}><Form.Item name="pinNote" label={tr("หมายเหตุจุดส่ง")}><Input maxLength={300} placeholder={tr("เช่น ร้านหัวมุม ประตูสีฟ้า")} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}
