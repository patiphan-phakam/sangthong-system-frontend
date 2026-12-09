"use client";
// ส่วนที่ลูกค้าและผู้ขายใช้ร่วม (master-data party): ตัวตนตามกฎหมาย, ที่อยู่พร้อมพิกัดสำหรับขนส่ง, ผู้ติดต่อ
import { tr } from "@/app/lib/pif/i18n";
import { AimOutlined, EditOutlined, EnvironmentOutlined, PlusOutlined, StopOutlined } from "@ant-design/icons";
import { Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Switch, Table, Tag, Tooltip, Typography, message } from "antd";
import { useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";

export const ADDRESS_KIND: Record<string, string> = { shipping: tr("ที่อยู่จัดส่ง"), billing: tr("ที่อยู่ออกบิล/ภาษี"), office: tr("สำนักงาน") };
export const GEO_SOURCE: Record<string, string> = { pin: tr("ปักหมุด"), gps: tr("GPS จุดส่ง"), geocode: tr("แปลงจากที่อยู่"), manual: tr("กรอกเอง") };
export const PARTY_KIND: Record<string, string> = { org: tr("นิติบุคคล / ร้าน"), person: tr("บุคคลธรรมดา") };

// ช่องตัวตน (ใช้ทั้งฟอร์มสร้างและแก้) — เลขภาษี+สาขาตรงกับลูกค้า/ผู้ขายที่มีอยู่ = ใช้ตัวตนเดียวกัน
export function PartyFormFields() {
  return (
    <Row gutter={12}>
      <Col span={6}><Form.Item name="kind" label={tr("ประเภท")}><Select options={Object.entries(PARTY_KIND).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
      <Col span={18}><Form.Item name="legalName" label={tr("ชื่อตามกฎหมาย (ใช้ออกใบกำกับภาษี)")} rules={[{ required: true, message: tr("ใส่ชื่อ") }]}><Input maxLength={250} /></Form.Item></Col>
      <Col span={12}><Form.Item name="displayName" label={tr("ชื่อที่แสดง / ชื่อเรียก")} extra={tr("ว่าง = ใช้ชื่อตามกฎหมาย")}><Input maxLength={250} /></Form.Item></Col>
      <Col span={7}>
        <Form.Item name="taxId" label={tr("เลขประจำตัวผู้เสียภาษี")} rules={[{ pattern: /^\d{13}$/, message: tr("ตัวเลข 13 หลัก") }]}>
          <Input maxLength={13} />
        </Form.Item>
      </Col>
      <Col span={5}>
        <Form.Item name="branchNo" label={tr("สาขา")} rules={[{ pattern: /^\d{5}$/, message: tr("ตัวเลข 5 หลัก") }]} extra={tr("00000 = สำนักงานใหญ่")}>
          <Input maxLength={5} placeholder="00000" />
        </Form.Item>
      </Col>
    </Row>
  );
}

// อ่านพิกัดจากข้อความ/ลิงก์ Google Maps: "13.75, 100.50", ".../@13.75,100.50,17z", "?q=13.75,100.50", "!3d13.75!4d100.50"
// (ลิงก์สั้น maps.app.goo.gl อ่านไม่ได้ — ต้องเปิดก่อน)
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  const m = text.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/) || text.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

// ฟอร์มที่อยู่ — วางพิกัดจาก Google Maps ("13.75, 100.50") ได้, ปุ่มใช้ตำแหน่งปัจจุบัน (GPS)
export function AddressFormFields({ form }: { form: any }) {
  const pasteLatLng = (text: string) => {
    const m = parseLatLng(text);
    if (!m) return false;
    form.setFieldsValue({ ...m, geoSource: form.getFieldValue("geoSource") || "pin" });
    return true;
  };
  const useGps = () => {
    if (!navigator.geolocation) return message.warning(tr("เครื่องนี้ไม่รองรับ GPS"));
    navigator.geolocation.getCurrentPosition(
      (p) => form.setFieldsValue({ lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)), geoSource: "gps" }),
      () => message.warning(tr("อ่านตำแหน่งไม่ได้ — อนุญาตให้เบราว์เซอร์ใช้ตำแหน่งก่อน"))
    );
  };
  return (
    <Row gutter={8}>
      <Col span={8}><Form.Item name="kind" label={tr("ประเภทที่อยู่")} rules={[{ required: true }]}><Select options={Object.entries(ADDRESS_KIND).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
      <Col span={10}><Form.Item name="label" label={tr("ชื่อจุด")}><Input maxLength={80} placeholder={tr("เช่น ร้านสาขาตลาด, โกดังหลัง")} /></Form.Item></Col>
      <Col span={6}><Form.Item name="isDefault" label={tr("ค่าเริ่มต้น")} valuePropName="checked"><Switch /></Form.Item></Col>
      <Col span={24}><Form.Item name="line1" label={tr("ที่อยู่")} rules={[{ required: true, message: tr("ใส่ที่อยู่") }]}><Input maxLength={250} placeholder={tr("เลขที่ หมู่ ถนน")} /></Form.Item></Col>
      <Col span={24}><Form.Item name="line2" label={tr("ที่อยู่ (ต่อ)")}><Input maxLength={250} /></Form.Item></Col>
      <Col span={6}><Form.Item name="subdistrict" label={tr("ตำบล/แขวง")}><Input maxLength={80} /></Form.Item></Col>
      <Col span={6}><Form.Item name="district" label={tr("อำเภอ/เขต")}><Input maxLength={80} /></Form.Item></Col>
      <Col span={7}><Form.Item name="province" label={tr("จังหวัด")}><Input maxLength={80} /></Form.Item></Col>
      <Col span={5}><Form.Item name="postcode" label={tr("รหัสไปรษณีย์")} rules={[{ pattern: /^\d{5}$/, message: tr("ตัวเลข 5 หลัก") }]}><Input maxLength={5} /></Form.Item></Col>
      <Col span={24}>
        <Input
          allowClear
          prefix={<EnvironmentOutlined />}
          placeholder={tr("วางพิกัดจาก Google Maps เช่น 13.7563, 100.5018 (คลิกขวาที่หมุดแล้วคัดลอก)")}
          onPaste={(e) => pasteLatLng(e.clipboardData.getData("text")) && e.preventDefault()}
          onPressEnter={(e) => pasteLatLng((e.target as HTMLInputElement).value)}
          style={{ marginBottom: 8 }}
        />
      </Col>
      <Col span={6}><Form.Item name="lat" label={tr("ละติจูด")}><InputNumber min={-90} max={90} step={0.000001} style={{ width: "100%" }} /></Form.Item></Col>
      <Col span={6}><Form.Item name="lng" label={tr("ลองจิจูด")}><InputNumber min={-180} max={180} step={0.000001} style={{ width: "100%" }} /></Form.Item></Col>
      <Col span={6}><Form.Item name="geoSource" label={tr("ที่มาของพิกัด")}><Select allowClear options={Object.entries(GEO_SOURCE).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
      <Col span={6} style={{ paddingTop: 30 }}><Button icon={<AimOutlined />} onClick={useGps}>{tr("ตำแหน่งปัจจุบัน")}</Button></Col>
      <Col span={16}><Form.Item name="pinNote" label={tr("หมายเหตุจุดส่ง")}><Input maxLength={300} placeholder={tr("เช่น เข้าทางประตูหลัง ข้างร้านซ่อมรถ")} /></Form.Item></Col>
      <Col span={8}><Form.Item name="transportLineRef" label={tr("สายส่ง")}><Input maxLength={40} /></Form.Item></Col>
    </Row>
  );
}

// ค่าที่อยู่จากฟอร์ม → body API (พิกัดต้องมาคู่ + มีที่มา)
export function addressBody(v: any) {
  const hasGeo = v.lat !== null && v.lat !== undefined && v.lng !== null && v.lng !== undefined;
  const out: any = { ...v, lat: hasGeo ? v.lat : null, lng: hasGeo ? v.lng : null };
  if (hasGeo) out.geoSource = v.geoSource || "manual";
  else delete out.geoSource;
  for (const k of ["label", "line2", "subdistrict", "district", "province", "postcode", "pinNote", "transportLineRef"]) if (out[k] === undefined || out[k] === "") out[k] = null;
  return out;
}

export const mapUrl = (a: any) => `https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lng}`;
export const addressText = (a: any) => [a.line1, a.line2, a.subdistrict, a.district, a.province, a.postcode].filter(Boolean).join(" ");

export function AddressesContacts({ owner, id, party, canEdit, onChanged }: { owner: "customers" | "suppliers"; id: string; party: any; canEdit: boolean; onChanged: () => void }) {
  const api = usePif();
  const [addr, setAddr] = useState<any | "new" | null>(null);
  const [contact, setContact] = useState<any | "new" | null>(null);
  const [aForm] = Form.useForm();
  const [cForm] = Form.useForm();

  const openAddr = (a: any | "new") => {
    setAddr(a);
    aForm.resetFields();
    aForm.setFieldsValue(a === "new" ? { kind: "shipping", isDefault: !(party.addresses || []).length } : { ...a, lat: a.lat === null ? null : Number(a.lat), lng: a.lng === null ? null : Number(a.lng) });
  };
  const saveAddr = async () => {
    const v = await aForm.validateFields().catch(() => null);
    if (!v) return;
    const body = addressBody(v);
    const r = addr === "new" ? await run(api.master.post(`/${owner}/${id}/addresses`, body), tr("เพิ่มที่อยู่แล้ว")) : await run(api.master.patch(`/${owner}/${id}/addresses/${addr.id}`, body), tr("บันทึกแล้ว"));
    if (r) {
      setAddr(null);
      onChanged();
    }
  };
  const removeAddr = (a: any) =>
    Modal.confirm({
      title: tr("ปิดที่อยู่นี้"),
      content: addressText(a),
      okText: tr("ปิด"),
      okButtonProps: { danger: true },
      cancelText: tr("ยกเลิก"),
      onOk: async () => (await run(api.master.patch(`/${owner}/${id}/addresses/${a.id}`, { active: false }), tr("ปิดแล้ว"))) && onChanged(),
    });

  const openContact = (c: any | "new") => {
    setContact(c);
    cForm.resetFields();
    if (c !== "new") cForm.setFieldsValue(c);
  };
  const saveContact = async () => {
    const v = await cForm.validateFields().catch(() => null);
    if (!v) return;
    const body = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === "" || x === undefined ? null : x]));
    const r = contact === "new" ? await run(api.master.post(`/${owner}/${id}/contacts`, body), tr("เพิ่มผู้ติดต่อแล้ว")) : await run(api.master.patch(`/${owner}/${id}/contacts/${contact.id}`, body), tr("บันทึกแล้ว"));
    if (r) {
      setContact(null);
      onChanged();
    }
  };
  const removeContact = async (c: any) => (await run(api.master.patch(`/${owner}/${id}/contacts/${c.id}`, { active: false }), tr("ปิดแล้ว"))) && onChanged();

  return (
    <div>
      <Space style={{ marginBottom: 8 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>{tr("ที่อยู่")}</Typography.Title>
        {canEdit && <Button size="small" icon={<PlusOutlined />} onClick={() => openAddr("new")}>{tr("เพิ่มที่อยู่")}</Button>}
      </Space>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        dataSource={party.addresses || []}
        columns={[
          { title: tr("ประเภท"), render: (_, a: any) => <Space size={2}><Tag>{ADDRESS_KIND[a.kind] || a.kind}</Tag>{a.isDefault && <Tag color="blue">{tr("ค่าเริ่มต้น")}</Tag>}</Space> },
          { title: tr("ชื่อจุด"), dataIndex: "label", render: (v) => v || "-" },
          { title: tr("ที่อยู่"), render: (_, a: any) => addressText(a) },
          {
            title: tr("พิกัด"),
            render: (_, a: any) =>
              a.lat !== null ? (
                <Tooltip title={`${GEO_SOURCE[a.geoSource] || a.geoSource || ""}${a.pinNote ? ` · ${a.pinNote}` : ""}`}>
                  <a href={mapUrl(a)} target="_blank" rel="noreferrer"><EnvironmentOutlined /> {Number(a.lat).toFixed(5)}, {Number(a.lng).toFixed(5)}</a>
                </Tooltip>
              ) : (
                <Typography.Text type="warning">{tr("ยังไม่มีพิกัด")}</Typography.Text>
              ),
          },
          { title: tr("สายส่ง"), dataIndex: "transportLineRef", render: (v) => v || "-" },
          { title: "", width: 80, render: (_, a: any) => canEdit && <Space><Button size="small" icon={<EditOutlined />} onClick={() => openAddr(a)} /><Button size="small" danger icon={<StopOutlined />} onClick={() => removeAddr(a)} /></Space> },
        ]}
      />

      <Space style={{ margin: "20px 0 8px" }}>
        <Typography.Title level={5} style={{ margin: 0 }}>{tr("ผู้ติดต่อ")}</Typography.Title>
        {canEdit && <Button size="small" icon={<PlusOutlined />} onClick={() => openContact("new")}>{tr("เพิ่มผู้ติดต่อ")}</Button>}
      </Space>
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        dataSource={party.contacts || []}
        columns={[
          { title: tr("ชื่อ"), dataIndex: "name" },
          { title: tr("ตำแหน่ง/หน้าที่"), dataIndex: "role", render: (v) => v || "-" },
          { title: tr("โทร"), dataIndex: "phone", render: (v) => (v ? <a href={`tel:${v}`}>{v}</a> : "-") },
          { title: tr("อีเมล"), dataIndex: "email", render: (v) => v || "-" },
          { title: "LINE", dataIndex: "lineId", render: (v) => v || "-" },
          { title: "", width: 80, render: (_, c: any) => canEdit && <Space><Button size="small" icon={<EditOutlined />} onClick={() => openContact(c)} /><Button size="small" danger icon={<StopOutlined />} onClick={() => removeContact(c)} /></Space> },
        ]}
      />

      <Modal title={addr === "new" ? tr("เพิ่มที่อยู่") : tr("แก้ที่อยู่")} open={!!addr} width={760} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveAddr} onCancel={() => setAddr(null)} destroyOnClose maskClosable={false}>
        <Form form={aForm} layout="vertical"><AddressFormFields form={aForm} /></Form>
      </Modal>
      <Modal title={contact === "new" ? tr("เพิ่มผู้ติดต่อ") : tr("แก้ผู้ติดต่อ")} open={!!contact} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveContact} onCancel={() => setContact(null)} destroyOnClose>
        <Form form={cForm} layout="vertical"><ContactFormFields /></Form>
      </Modal>
    </div>
  );
}

export function ContactFormFields() {
  return (
    <Row gutter={8}>
      <Col span={14}><Form.Item name="name" label={tr("ชื่อผู้ติดต่อ")} rules={[{ required: true, message: tr("ใส่ชื่อ") }]}><Input maxLength={150} /></Form.Item></Col>
      <Col span={10}><Form.Item name="role" label={tr("ตำแหน่ง/หน้าที่")}><Input maxLength={80} placeholder={tr("เช่น เภสัชกร, ฝ่ายบัญชี")} /></Form.Item></Col>
      <Col span={8}><Form.Item name="phone" label={tr("โทร")}><Input maxLength={30} /></Form.Item></Col>
      <Col span={8}><Form.Item name="email" label={tr("อีเมล")} rules={[{ type: "email", message: tr("อีเมลไม่ถูกต้อง") }]}><Input maxLength={150} /></Form.Item></Col>
      <Col span={8}><Form.Item name="lineId" label="LINE ID"><Input maxLength={80} /></Form.Item></Col>
    </Row>
  );
}
