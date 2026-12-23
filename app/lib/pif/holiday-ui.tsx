"use client";
// วันหยุดบริษัท (H-14) — ตั้งค่า (สิทธิ์ hr.holiday) และรายการอ่านอย่างเดียวในหน้าลาของฉัน · API: GET/POST /holidays, POST /holidays/copy, PATCH/DELETE /holidays/:id
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";

const WD = ["", tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส."), tr("อา.")];
const thDate = (d: string) => dayjs(d).format("DD/MM/YYYY");
const today = () => dayjs().format("YYYY-MM-DD");

// ใบลาที่ทับวันหยุดที่เพิ่ง เพิ่ม/ลบ — จำนวนวันในใบไม่เปลี่ยนเอง (ใบลาแก้ไม่ได้) ต้องยกเลิกแล้วยื่นใหม่
function showLeaves(leaves: any[] | undefined, what: string) {
  if (!leaves?.length) return;
  Modal.warning({
    title: tr(`มีใบลาที่ทับวันหยุดที่${what}`),
    width: 640,
    content: (
      <>
        <Typography.Paragraph type="secondary">{tr("จำนวนวันในใบลาคิดไว้ตอนยื่น ไม่เปลี่ยนตาม ถ้าต้องการให้นับใหม่ ให้ยกเลิกใบนั้นแล้วยื่นใหม่ (หน้า อนุมัติ / ใบลา / ใบเตือน → ใบลาทั้งหมด)")}</Typography.Paragraph>
        <Table size="small" rowKey="id" pagination={false} dataSource={leaves} columns={[
          { title: tr("พนักงาน"), dataIndex: "employee" },
          { title: tr("ประเภท"), dataIndex: "type" },
          { title: tr("วันที่"), render: (_: any, r: any) => (r.startDate === r.endDate ? thDate(r.startDate) : `${thDate(r.startDate)} – ${thDate(r.endDate)}`) },
          { title: tr("วัน"), dataIndex: "days" },
          { title: tr("สถานะ"), dataIndex: "status", render: (v: string) => <Tag color={v === "approved" ? "green" : "gold"}>{tr(v === "approved" ? tr("อนุมัติ") : tr("รออนุมัติ"))}</Tag> },
        ]} />
      </>
    ),
  });
}

export function HolidaysAdmin() {
  const api = usePif();
  const [year, setYear] = useState<number>(dayjs().year());
  const l = useLoad<any>(() => (api.ready ? api.hr.get(`/holidays?year=${year}`) : null), [api, year]);
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const range = Form.useWatch("range", form) as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
  const pastAdd = !!range?.[0] && range[0].format("YYYY-MM-DD") < today();

  const add = async () => {
    const v = await form.validateFields();
    const body = { from: v.range[0].format("YYYY-MM-DD"), to: v.range[1].format("YYYY-MM-DD"), name: v.name, note: v.note || null, reason: v.reason || undefined, payMultiplier: v.payMultiplier ?? undefined };
    const r: any = await run(api.hr.post("/holidays", body), tr("เพิ่มวันหยุดแล้ว"));
    if (r) { setAdding(false); l.reload(); showLeaves(r.leaves, tr("เพิ่ม")); }
  };
  const saveEdit = async () => {
    const v = await editForm.validateFields();
    if (await run(api.hr.patch(`/holidays/${edit.id}`, { name: v.name, note: v.note || null, payMultiplier: v.payMultiplier }), tr("บันทึกแล้ว"))) { setEdit(null); l.reload(); }
  };
  const remove = (h: any) => {
    const past = h.date < today();
    let reason = "";
    Modal.confirm({
      title: tr(`ลบวันหยุด ${h.name} (${thDate(h.date)})?`),
      content: past ? (
        <>
          <Typography.Paragraph type="warning">{tr("วันนี้ผ่านไปแล้ว — สรุปขาด/สายย้อนหลังจะเปลี่ยน ต้องใส่เหตุผล")}</Typography.Paragraph>
          <Input.TextArea rows={2} maxLength={300} onChange={(e) => (reason = e.target.value)} placeholder={tr("เหตุผล")} />
        </>
      ) : undefined,
      okButtonProps: { danger: true },
      okText: tr("ลบ"),
      onOk: async () => {
        const r: any = await run(api.hr.delete(`/holidays/${h.id}`, { data: past ? { reason } : {} }), tr("ลบแล้ว"));
        if (!r) throw new Error("x");
        l.reload();
        showLeaves(r.leaves, tr("ลบ"));
      },
    });
  };
  const copy = () =>
    Modal.confirm({
      title: tr(`คัดลอกวันหยุดจากปี ${year - 1} มาปี ${year}?`),
      content: tr("ใช้วัน/เดือนเดิม (ข้ามวันที่มีอยู่แล้ว) — ตรวจวันที่หลังคัดลอก เช่น วันหยุดชดเชยที่เลื่อนตามวันอาทิตย์"),
      onOk: async () => {
        const r: any = await run(api.hr.post("/holidays/copy", { fromYear: year - 1, toYear: year }));
        if (!r) throw new Error("x");
        Modal.success({ title: tr(`คัดลอก ${r.created} วัน${r.skipped ? tr(" (ข้าม {0} วันที่มีแล้ว)", r.skipped) : ""}`) });
        l.reload();
        showLeaves(r.leaves, tr("เพิ่ม"));
      },
    });

  const d = l.data;
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <span>{tr("ปี")}</span>
        <InputNumber min={2000} max={2100} value={year} onChange={(v) => v && setYear(v)} />
        <Button type="primary" onClick={() => { form.resetFields(); setAdding(true); }}>{tr("เพิ่มวันหยุด")}</Button>
        <Button onClick={copy}>{tr(`คัดลอกจากปี ${year - 1}`)}</Button>
      </Space>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
        {tr("วันหยุดบริษัทใช้กับทุกคน: ไม่นับสาย/ขาด และลาเต็มวันไม่หักวันหยุด · วันหยุดประจำสัปดาห์ (อาทิตย์) ตั้งที่แท็บเวลางาน")}
      </Typography.Paragraph>
      {d && (
        <Alert
          style={{ marginBottom: 12 }}
          type={d.count < d.legalMin ? "warning" : "info"}
          showIcon
          message={tr(`ปี ${d.year} มีวันหยุดบริษัท ${d.count} วัน`)}
          description={d.count < d.legalMin ? tr(`กฎหมายแรงงานกำหนดวันหยุดตามประเพณีไม่น้อยกว่า ${d.legalMin} วัน/ปี (รวมวันแรงงาน) — ให้บัญชี/ผู้รู้กฎหมายตรวจจำนวนวันและการจ่ายเมื่อไม่หยุด`) : undefined}
        />
      )}
      <Table size="small" rowKey="id" loading={l.loading} dataSource={d?.items || []} pagination={false} columns={[
        { title: tr("วันที่"), dataIndex: "date", render: (v: string, r: any) => <Space>{thDate(v)}<Typography.Text type={r.weekday === 7 ? "danger" : "secondary"}>{tr(WD[r.weekday])}</Typography.Text></Space> },
        { title: tr("ชื่อ"), dataIndex: "name" },
        { title: tr("มาทำงานได้"), dataIndex: "payMultiplier", render: (v: number) => (v > 1 ? <Tag color="volcano">{v} {tr("แรง")}</Tag> : <Typography.Text type="secondary">{tr("1 แรง")}</Typography.Text>) },
        { title: tr("หมายเหตุ"), dataIndex: "note" },
        { title: tr("ตั้งโดย"), dataIndex: "createdBy", render: (v: string, r: any) => (r.updatedBy ? `${v} · ${tr("แก้")} ${r.updatedBy}` : v) },
        { title: "", width: 140, render: (_: any, r: any) => <Space><Button size="small" onClick={() => setEdit(r)}>{tr("แก้")}</Button><Button size="small" danger onClick={() => remove(r)}>{tr("ลบ")}</Button></Space> },
      ]} />
      <Modal open={adding} title={tr("เพิ่มวันหยุด")} onCancel={() => setAdding(false)} onOk={add} destroyOnClose>
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="range" label={tr("วันที่ (เลือกวันเดียวหรือช่วง ไม่เกิน 31 วัน)")} rules={[{ required: true }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item>
          <Form.Item name="name" label={tr("ชื่อวันหยุด")} rules={[{ required: true, whitespace: true }]}><Input maxLength={120} placeholder={tr("เช่น หยุดปีใหม่, หยุดสงกรานต์")} /></Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input maxLength={300} /></Form.Item>
          <Form.Item name="payMultiplier" label={tr("มาทำงานวันนี้ได้กี่แรง (ว่าง = วันแรงงาน 1 พ.ค. 2 แรง วันอื่น 1)")}><InputNumber min={1} max={3} step={0.5} /></Form.Item>
          {pastAdd && <Form.Item name="reason" label={tr("เหตุผล (วันที่ผ่านไปแล้ว — สรุปขาด/สายย้อนหลังจะเปลี่ยน)")} rules={[{ required: true, whitespace: true }]}><Input maxLength={300} /></Form.Item>}
        </Form>
      </Modal>
      <Modal open={!!edit} title={tr(`แก้วันหยุด ${edit ? thDate(edit.date) : ""}`)} onCancel={() => setEdit(null)} onOk={saveEdit} destroyOnClose>
        {edit && (
          <Form form={editForm} layout="vertical" preserve={false} initialValues={edit}>
            <Form.Item name="name" label={tr("ชื่อวันหยุด")} rules={[{ required: true, whitespace: true }]}><Input maxLength={120} /></Form.Item>
            <Form.Item name="note" label={tr("หมายเหตุ")}><Input maxLength={300} /></Form.Item>
            <Form.Item name="payMultiplier" label={tr("มาทำงานวันนี้ได้กี่แรง")} rules={[{ required: true }]}><InputNumber min={1} max={3} step={0.5} /></Form.Item>
            <Typography.Text type="secondary">{tr("ย้ายวัน = ลบแล้วเพิ่มใหม่")}</Typography.Text>
          </Form>
        )}
      </Modal>
    </>
  );
}

// รายการวันหยุดของปี (อ่านอย่างเดียว) — หน้าลาของฉัน
export function HolidayList({ year }: { year: number }) {
  const api = usePif();
  const l = useLoad<any>(() => (api.ready ? api.hr.get(`/holidays?year=${year}`) : null), [api, year]);
  const items: any[] = l.data?.items || [];
  if (!l.loading && !items.length) return <Typography.Text type="secondary">{tr("ยังไม่ได้ตั้งวันหยุดบริษัทของปีนี้")}</Typography.Text>;
  // รวมวันติดกันที่ชื่อเดียวกันเป็นช่วง
  const groups: { from: string; to: string; name: string; days: number }[] = [];
  for (const h of items) {
    const g = groups[groups.length - 1];
    if (g && g.name === h.name && dayjs(g.to).add(1, "day").format("YYYY-MM-DD") === h.date) { g.to = h.date; g.days++; }
    else groups.push({ from: h.date, to: h.date, name: h.name, days: 1 });
  }
  const t = today();
  return (
    <Table size="small" rowKey="from" loading={l.loading} dataSource={groups} pagination={false} columns={[
      { title: tr("วันที่"), render: (_: any, g: any) => <Typography.Text type={g.to < t ? "secondary" : undefined}>{g.from === g.to ? thDate(g.from) : `${thDate(g.from)} – ${thDate(g.to)}`}</Typography.Text> },
      { title: tr("วันหยุด"), dataIndex: "name" },
      { title: tr("วัน"), dataIndex: "days", width: 60 },
    ]} />
  );
}
