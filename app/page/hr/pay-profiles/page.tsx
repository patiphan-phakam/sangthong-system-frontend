"use client";
// ข้อมูลเงินเดือนพนักงาน (HR ช่วงที่ 5 — hr.pay.view/manage/approve): เงินเดือน/ค่าแรงรายวัน (มีเหตุผล), ประกันสังคม,
// บัญชีรับเงิน (ขอเปลี่ยน → อีกคนอนุมัติ), เบี้ยขยันครั้งแรก (พี่แจ็ค/พี่เจี๊ยบอนุมัติ — ไม่ย้อนหลัง), ค่าตั้งการคำนวณ
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Checkbox, Descriptions, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { askText } from "@/app/lib/pif/leave-ui";
import { baht, dmy } from "@/app/lib/pif/bonus-ui";

export default function HrPayProfiles() {
  const api = usePif();
  const { can, loaded, username } = usePerms("hr");
  const list = useLoad<any[]>(() => (api.ready ? api.hr.get("/pay/profiles") : null), [api]);
  const settings = useLoad<any>(() => (api.ready ? api.hr.get("/pay/settings") : null), [api]);
  const [edit, setEdit] = useState<any | null>(null);
  const [bank, setBank] = useState<any | null>(null);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<string>("all");
  const [setOpen, setSetOpen] = useState(false);

  if (loaded && !can("hr.pay.view")) return <PageCard title={tr("ข้อมูลเงินเดือน")}><Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์ดูเงินเดือน")} /></PageCard>;
  const manage = can("hr.pay.manage"), approve = can("hr.pay.approve");
  const banks: Record<string, { code: string; name: string }> = settings.data?.banks || {};
  const rows = (list.data || []).filter((r) => {
    if (q && !`${r.employee.displayName} ${r.employee.nickname || ""} ${r.employee.department || ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (only === "noSalary") return !(r.employee.employmentType === "daily" ? r.profile?.dailyWage : r.profile?.salary);
    if (only === "bank") return !!r.pendingBankChange;
    if (only === "diligence") return r.diligenceDue;
    return true;
  });
  const pendingBank = (list.data || []).filter((r) => r.pendingBankChange).length;
  const due = (list.data || []).filter((r) => r.diligenceDue).length;

  const decideBank = async (id: string, ok: boolean) => {
    if (ok) { if (await run(api.hr.post(`/pay/bank-changes/${id}/approve`), tr("อนุมัติแล้ว"))) list.reload(); return; }
    const note = await askText(tr("ไม่อนุมัติ — เหตุผล"), true);
    if (note && (await run(api.hr.post(`/pay/bank-changes/${id}/reject`, { note }), tr("บันทึกแล้ว")))) list.reload();
  };
  const diligence = async (id: string, action: string) => {
    const reason = action === "approve" ? undefined : await askText(action === "snooze" ? tr("เลื่อนเตือน 1 เดือน — เหตุผล") : tr("ยกเลิกเบี้ยขยัน — เหตุผล"), true);
    if (action !== "approve" && !reason) return;
    if (await run(api.hr.post(`/pay/profiles/${id}/diligence`, { action, reason }), tr("บันทึกแล้ว"))) list.reload();
  };

  return (
    <PageCard title={tr("ข้อมูลเงินเดือนพนักงาน")} extra={<Button onClick={() => setSetOpen(true)}>{tr("ค่าตั้งการคำนวณ")}</Button>}>
      {(pendingBank > 0 || due > 0) && (
        <Alert style={{ marginBottom: 12 }} type="info" showIcon message={<Space wrap>
          {pendingBank > 0 && <span>{tr("ขอเปลี่ยนบัญชีรออนุมัติ")} {pendingBank} {tr("คน")}</span>}
          {due > 0 && <span>{tr("ครบเวลาอนุมัติเบี้ยขยันครั้งแรก")} {due} {tr("คน")}</span>}
        </Space>} />
      )}
      <Space wrap style={{ marginBottom: 8 }}>
        <Input.Search allowClear placeholder={tr("ค้นหาชื่อ / แผนก")} style={{ width: 260 }} onChange={(e) => setQ(e.target.value)} />
        <Select style={{ width: 240 }} value={only} onChange={setOnly} options={[
          { value: "all", label: tr("ทุกคน") }, { value: "noSalary", label: tr("ยังไม่ตั้งเงินเดือน/ค่าแรง") },
          { value: "bank", label: tr("ขอเปลี่ยนบัญชีรออนุมัติ") }, { value: "diligence", label: tr("รออนุมัติเบี้ยขยันครั้งแรก") },
        ]} />
      </Space>
      <Table
        size="small"
        rowKey={(r: any) => r.employee.id}
        loading={list.loading}
        dataSource={rows}
        pagination={{ pageSize: 50, hideOnSinglePage: true }}
        scroll={{ x: 1100 }}
        columns={[
          { title: tr("ชื่อ"), render: (_: any, r: any) => <Space direction="vertical" size={0}><span>{r.employee.displayName}{r.employee.nickname ? ` (${r.employee.nickname})` : ""}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.employee.department || "-"} · {tr("เริ่มงาน")} {dmy(r.employee.startDate)}</Typography.Text></Space> },
          { title: tr("ประเภท"), render: (_: any, r: any) => (r.employee.employmentType === "daily" ? tr("รายวัน") : tr("รายเดือน")) },
          { title: tr("เงินเดือน / ค่าแรง"), align: "right", render: (_: any, r: any) => { const v = r.employee.employmentType === "daily" ? r.profile?.dailyWage : r.profile?.salary; return v ? `${baht(v)}${r.employee.employmentType === "daily" ? tr("/วัน") : tr("/เดือน")}` : <Tag color="red">{tr("ยังไม่ตั้ง")}</Tag>; } },
          { title: tr("ประกันสังคม"), render: (_: any, r: any) => (r.profile?.ssoEnrolled === false ? <Tag>{tr("ไม่เข้า")}</Tag> : <Tag color="green">{tr("เข้า")}</Tag>) },
          {
            title: tr("รับเงิน"), render: (_: any, r: any) => {
              const p = r.profile, c = r.pendingBankChange;
              return (
                <Space direction="vertical" size={2}>
                  {!p || p.payMethod === "cash" ? <Tag>{tr("เงินสด")}</Tag> : <Tag color="blue">{banks[p.bankCode]?.name || p.bankCode} {p.bankAccountNo}</Tag>}
                  {c && (
                    <Space size={4} wrap>
                      <Tag color="gold">{tr("ขอเปลี่ยนเป็น")} {c.payMethod === "cash" ? tr("เงินสด") : `${banks[c.bankCode]?.name || c.bankCode} ${c.bankAccountNo} ${c.bankAccountName}`} · {c.requestedBy}</Tag>
                      {approve && c.requestedBy !== username && <Button size="small" type="link" onClick={() => decideBank(c.id, true)}>{tr("อนุมัติ")}</Button>}
                      {approve && c.requestedBy !== username && <Button size="small" type="link" danger onClick={() => decideBank(c.id, false)}>{tr("ไม่อนุมัติ")}</Button>}
                      {c.requestedBy === username && <Button size="small" type="link" onClick={async () => { if (await run(api.hr.post(`/pay/bank-changes/${c.id}/cancel`), tr("ยกเลิกแล้ว"))) list.reload(); }}>{tr("ยกเลิก")}</Button>}
                    </Space>
                  )}
                </Space>
              );
            },
          },
          {
            title: tr("เบี้ยขยัน"), render: (_: any, r: any) => {
              const p = r.profile;
              if (p?.diligenceApprovedOn) return <Space size={4}><Tag color="green" title={p.diligenceApprovedBy}>{tr("ได้ตั้งแต่")} {dmy(p.diligenceApprovedOn)}</Tag>{approve && <Button size="small" type="link" danger onClick={() => diligence(r.employee.id, "revoke")}>{tr("ยกเลิก")}</Button>}</Space>;
              return (
                <Space size={4} wrap>
                  {r.diligenceDue ? <Tag color="gold">{tr("ครบเวลาพิจารณา")}</Tag> : <Tag>{tr("ยังไม่อนุมัติ")}</Tag>}
                  {p?.diligenceSnooze && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("เลื่อนถึง")} {dmy(p.diligenceSnooze)}</Typography.Text>}
                  {approve && <Popconfirm title={tr("อนุมัติเบี้ยขยัน — ได้ตั้งแต่รอบที่วันนี้อยู่ ไม่ย้อนหลัง")} onConfirm={() => diligence(r.employee.id, "approve")}><Button size="small" type="link">{tr("อนุมัติ")}</Button></Popconfirm>}
                  {approve && r.diligenceDue && <Button size="small" type="link" onClick={() => diligence(r.employee.id, "snooze")}>{tr("เลื่อน")}</Button>}
                </Space>
              );
            },
          },
          ...(manage ? [{
            render: (_: any, r: any) => (
              <Space size={4}>
                <Button size="small" onClick={() => setEdit({ id: r.employee.id, name: r.employee.displayName, type: r.employee.employmentType, salary: r.profile?.salary ?? null, dailyWage: r.profile?.dailyWage ?? null, ssoEnrolled: r.profile?.ssoEnrolled !== false, reason: "" })}>{tr("แก้")}</Button>
                {!r.pendingBankChange && <Button size="small" onClick={() => setBank({ employeeId: r.employee.id, name: r.employee.displayName, payMethod: "transfer", bankCode: r.profile?.bankCode || "TTB", bankAccountNo: "", bankAccountName: r.employee.displayName, reason: "" })}>{tr("เปลี่ยนบัญชี")}</Button>}
              </Space>
            ),
          }] : []),
        ]}
      />

      <Drawer open={!!edit} title={`${tr("เงินเดือน")} — ${edit?.name || ""}`} width={380} onClose={() => setEdit(null)}
        extra={<Button type="primary" onClick={async () => {
          const body: any = { ssoEnrolled: edit.ssoEnrolled, reason: edit.reason };
          if (edit.type === "daily") body.dailyWage = edit.dailyWage; else body.salary = edit.salary;
          if (await run(api.hr.put(`/pay/profiles/${edit.id}`, body), tr("บันทึกแล้ว"))) { setEdit(null); list.reload(); }
        }}>{tr("บันทึก")}</Button>}>
        {edit && (
          <Form layout="vertical">
            {edit.type === "daily"
              ? <Form.Item label={tr("ค่าแรงต่อวัน (บาท)")}><InputNumber style={{ width: "100%" }} min={0} value={edit.dailyWage} onChange={(v) => setEdit({ ...edit, dailyWage: v })} /></Form.Item>
              : <Form.Item label={tr("เงินเดือน (บาท/เดือน)")}><InputNumber style={{ width: "100%" }} min={0} value={edit.salary} onChange={(v) => setEdit({ ...edit, salary: v })} /></Form.Item>}
            <Form.Item><Checkbox checked={edit.ssoEnrolled} onChange={(e) => setEdit({ ...edit, ssoEnrolled: e.target.checked })}>{tr("หักประกันสังคม")}</Checkbox></Form.Item>
            <Form.Item label={tr("เหตุผล (จำเป็น)")}><Input.TextArea rows={2} maxLength={300} value={edit.reason} onChange={(e) => setEdit({ ...edit, reason: e.target.value })} placeholder={tr("เช่น ปรับเงินเดือนประจำปี")} /></Form.Item>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ประเภทจ้าง (รายเดือน/รายวัน) แก้ที่ ตั้งค่า HR → พนักงาน · มีผลกับรอบที่ยังไม่อนุมัติเมื่อกดคำนวณใหม่")}</Typography.Text>
          </Form>
        )}
      </Drawer>

      <Drawer open={!!bank} title={`${tr("ขอเปลี่ยนบัญชีรับเงิน")} — ${bank?.name || ""}`} width={380} onClose={() => setBank(null)}
        extra={<Button type="primary" onClick={async () => {
          const body = bank.payMethod === "cash" ? { employeeId: bank.employeeId, payMethod: "cash", reason: bank.reason } : bank;
          if (await run(api.hr.post("/pay/bank-changes", body), tr("ส่งคำขอแล้ว — รออีกคนอนุมัติ"))) { setBank(null); list.reload(); }
        }}>{tr("ส่งคำขอ")}</Button>}>
        {bank && (
          <Form layout="vertical">
            <Form.Item label={tr("วิธีรับเงิน")}><Select value={bank.payMethod} onChange={(v) => setBank({ ...bank, payMethod: v })} options={[{ value: "transfer", label: tr("โอนเข้าบัญชี") }, { value: "cash", label: tr("เงินสด") }]} /></Form.Item>
            {bank.payMethod === "transfer" && (
              <>
                <Form.Item label={tr("ธนาคาร")}><Select value={bank.bankCode} onChange={(v) => setBank({ ...bank, bankCode: v })} options={Object.entries(banks).map(([k, b]) => ({ value: k, label: `${b.name} (${b.code})` }))} /></Form.Item>
                <Form.Item label={tr("เลขที่บัญชี")}><Input value={bank.bankAccountNo} maxLength={30} onChange={(e) => setBank({ ...bank, bankAccountNo: e.target.value })} /></Form.Item>
                <Form.Item label={tr("ชื่อบัญชี")}><Input value={bank.bankAccountName} maxLength={120} onChange={(e) => setBank({ ...bank, bankAccountName: e.target.value })} /></Form.Item>
              </>
            )}
            <Form.Item label={tr("เหตุผล (จำเป็น)")}><Input.TextArea rows={2} maxLength={300} value={bank.reason} onChange={(e) => setBank({ ...bank, reason: e.target.value })} /></Form.Item>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ต้องให้อีกคนที่มีสิทธิ์อนุมัติ (คนขอเองอนุมัติไม่ได้) จึงจะใช้บัญชีใหม่")}</Typography.Text>
          </Form>
        )}
      </Drawer>

      <SettingsDrawer open={setOpen} data={settings.data} canEdit={manage} onClose={() => setSetOpen(false)} onSaved={() => { setSetOpen(false); settings.reload(); }} />
    </PageCard>
  );
}

const FIELDS: [string, string, number?][] = [
  ["diligenceAmount", tr("เบี้ยขยันต่อรอบ (บาท)")], ["latePerMinute", tr("สายในช่วงผ่อน หักเบี้ยขยันนาทีละ (บาท)")], ["lateMinorMaxCount", tr("สายในช่วงผ่อนครบกี่ครั้ง = เสียเบี้ยขยันทั้งรอบ")],
  ["diligenceAlertMonths", tr("เตือนพิจารณาเบี้ยขยันครั้งแรกเมื่อทำงานครบ (เดือน)")], ["daysPerMonth", tr("รายเดือน: หารวันต่อเดือน")],
  ["driverPerRoute", tr("เบี้ยเลี้ยงคนขับต่อสาย (บาท — หารตามจำนวนคน)")], ["ssoRate", tr("ประกันสังคม อัตรา (0.05 = 5%)"), 0.01], ["ssoBaseMin", tr("ฐานประกันสังคมต่ำสุด")], ["ssoBaseMax", tr("ฐานประกันสังคมสูงสุด")],
];

function SettingsDrawer({ open, data, canEdit, onClose, onSaved }: { open: boolean; data: any; canEdit: boolean; onClose: () => void; onSaved: () => void }) {
  const api = usePif();
  const [v, setV] = useState<any>({});
  useEffect(() => { if (open && data) setV(data); }, [open, data]);
  return (
    <Drawer open={open} title={tr("ค่าตั้งการคำนวณเงินเดือน")} width={420} onClose={onClose}
      extra={canEdit && <Button type="primary" onClick={async () => { const { banks, ...body } = v; if (await run(api.hr.put("/pay/settings", body), tr("บันทึกแล้ว"))) onSaved(); }}>{tr("บันทึก")}</Button>}>
      <Form layout="vertical">
        {FIELDS.map(([k, label, step]) => (
          <Form.Item key={k} label={tr(label)}><InputNumber disabled={!canEdit} style={{ width: "100%" }} min={0} step={step} value={v[k]} onChange={(x) => setV({ ...v, [k]: x })} /></Form.Item>
        ))}
      </Form>
      <Card size="small">
        <Descriptions size="small" column={1}>
          <Descriptions.Item label={tr("เสียเบี้ยขยันทั้งรอบ")}>{tr("ขาด · สายเกินช่วงผ่อน · สายในช่วงผ่อนครบจำนวนครั้ง · ลาเกินสิทธิ์ลารวม · ไม่ได้ทำงานเต็มรอบ")}</Descriptions.Item>
          <Descriptions.Item label={tr("ช่วงผ่อนสาย")}>{tr("ตั้งที่ ตั้งค่า HR (นาที)")}</Descriptions.Item>
          <Descriptions.Item label={tr("ประกันสังคม")}>{tr("หักรอบสิ้นเดือนจากค่าจ้างทั้งเดือน")}</Descriptions.Item>
        </Descriptions>
      </Card>
    </Drawer>
  );
}
