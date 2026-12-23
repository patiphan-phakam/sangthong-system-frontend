"use client";
// ฟอร์มเพิ่ม/แก้ข้อมูลรถ (VAL-0009 C-01)
import { tr } from "@/app/lib/pif/i18n";
import { Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { FleetUpload, OWNERSHIP, VEHICLE_STATUS, useFleetSettings } from "@/app/lib/pif/fleet-ui";

export function VehicleForm({ open, vehicle, onClose, onSaved }: { open: boolean; vehicle?: any; onClose: () => void; onSaved: (v: any) => void }) {
  const api = usePif();
  const { settings } = useFleetSettings();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (vehicle) form.setFieldsValue({ ...vehicle, acquiredAt: vehicle.acquiredAt ? dayjs(vehicle.acquiredAt) : undefined, purchasePrice: vehicle.purchasePrice === null ? undefined : Number(vehicle.purchasePrice) });
    else form.setFieldsValue({ ownership: "own", status: "active" });
  }, [open, vehicle, form]);
  const save = async () => {
    const v = await form.validateFields();
    const body = { ...v, acquiredAt: v.acquiredAt ? v.acquiredAt.format("YYYY-MM-DD") : null };
    setBusy(true);
    const r = await run(vehicle ? api.fleet.patch(`/vehicles/${vehicle.id}`, body) : api.fleet.post("/vehicles", body), tr("บันทึกรถแล้ว"));
    setBusy(false);
    if (r) onSaved(r);
  };
  return (
    <Modal open={open} title={vehicle ? tr("แก้ข้อมูลรถ") : tr("เพิ่มรถ")} onCancel={onClose} onOk={save} confirmLoading={busy} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} width={760} destroyOnClose>
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          <Col span={12}><Form.Item name="name" label={tr("ชื่อรถ")} rules={[{ required: true, message: tr("กรอกชื่อรถ") }]}><Input maxLength={100} /></Form.Item></Col>
          <Col span={12}><Form.Item name="registration" label={tr("ทะเบียน")}><Input maxLength={100} /></Form.Item></Col>
          <Col span={8}><Form.Item name="typeId" label={tr("ประเภทรถ")}><Select allowClear options={(settings?.types || []).filter((t: any) => t.active).map((t: any) => ({ value: t.id, label: t.name }))} /></Form.Item></Col>
          <Col span={8}><Form.Item name="ownership" label={tr("การครอบครอง")}><Select options={Object.entries(OWNERSHIP).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
          <Col span={8}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(VEHICLE_STATUS).filter(([k]) => k !== "repair" || vehicle?.status === "repair").map(([value, x]) => ({ value, label: x.label }))} /></Form.Item></Col>
          <Col span={8}><Form.Item name="brand" label={tr("ยี่ห้อ")}><Input maxLength={100} /></Form.Item></Col>
          <Col span={8}><Form.Item name="model" label={tr("รุ่น")}><Input maxLength={100} /></Form.Item></Col>
          <Col span={4}><Form.Item name="year" label={tr("ปีรถ")}><InputNumber min={1950} max={2100} style={{ width: "100%" }} /></Form.Item></Col>
          <Col span={4}><Form.Item name="color" label={tr("สี")}><Input maxLength={50} /></Form.Item></Col>
          <Col span={8}><Form.Item name="chassisNo" label={tr("เลขตัวถัง")}><Input maxLength={60} /></Form.Item></Col>
          <Col span={8}><Form.Item name="engineNo" label={tr("เลขเครื่อง")}><Input maxLength={60} /></Form.Item></Col>
          <Col span={8}><Form.Item name="fuelType" label={tr("ชนิดน้ำมัน")}><Select allowClear options={[tr("ดีเซล"), tr("แก๊สโซฮอล์ 91"), tr("แก๊สโซฮอล์ 95"), "E20", tr("เบนซิน"), "NGV/LPG", tr("ไฟฟ้า")].map((x) => ({ value: x, label: tr(x) }))} /></Form.Item></Col>
          <Col span={6}><Form.Item name="payloadKg" label={tr("น้ำหนักบรรทุก (กก.)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
          <Col span={6}><Form.Item name="crateCapacity" label={tr("ขนได้ (ลัง)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
          <Col span={6}><Form.Item name="acquiredAt" label={tr("วันที่ได้รถ")}><DatePicker style={{ width: "100%" }} /></Form.Item></Col>
          <Col span={6}><Form.Item name="purchasePrice" label={tr("ราคาซื้อ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
          {!vehicle && <Col span={8}><Form.Item name="mileage" label={tr("เลขไมล์ปัจจุบัน")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>}
          <Col span={24}><Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={2000} /></Form.Item></Col>
          <Col span={24}><Form.Item name="photoFileIds" label={tr("รูปรถ")}><FleetUpload label={tr("แนบรูปรถ")} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}
