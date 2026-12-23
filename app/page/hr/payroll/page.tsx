"use client";
// เงินเดือน (HR ช่วงที่ 5 — hr.pay.view/manage/approve): รอบครึ่งเดือน 1–15 / 16–สิ้นเดือน → คำนวณ → ใส่รายการเอง (ภาษี / มาทำวันหยุด / อื่น ๆ) → อนุมัติ (พี่แจ็ค) → ไฟล์โอน / รายชื่อรับเงินสด / ประกันสังคม → บันทึกจ่ายแล้ว
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Statistic, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { askText } from "@/app/lib/pif/leave-ui";
import { baht, dmy } from "@/app/lib/pif/bonus-ui";
import { PayItems, ROUND_STATUS } from "@/app/lib/pif/pay-ui";

const MANUAL = [
  { value: "wht", label: tr("ภาษีหัก ณ ที่จ่าย (หัก)") },
  { value: "holiday_work", label: tr("มาทำงานวันหยุด (รับ)") },
  { value: "other:earning", label: tr("อื่น ๆ (รับ)") },
  { value: "other:deduction", label: tr("อื่น ๆ (หัก)") },
];

export default function HrPayroll() {
  const api = usePif();
  const { can, loaded } = usePerms("hr");
  const rounds = useLoad<any>(() => (api.ready ? api.hr.get("/pay/rounds") : null), [api]);
  const [sel, setSel] = useState<string | undefined>();
  const detail = useLoad<any>(() => (api.ready && sel ? api.hr.get(`/pay/rounds/${sel}`) : null), [api, sel]);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState<any | null>(null);
  const [item, setItem] = useState<any | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!sel && rounds.data?.rows?.length) setSel(rounds.data.rows[0].id);
  }, [rounds.data, sel]);

  if (loaded && !can("hr.pay.view")) return <PageCard title={tr("เงินเดือน")}><Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์ดูเงินเดือน")} /></PageCard>;
  const manage = can("hr.pay.manage"), approve = can("hr.pay.approve");
  const R = detail.data?.round;
  const draft = R?.status === "draft";
  const reloadAll = () => { rounds.reload(); detail.reload(); };
  const act = async (p: Promise<any>, ok: string) => { setBusy(true); const r = await run(p, ok); setBusy(false); if (r) reloadAll(); return r; };

  const download = async (kind: string) => {
    const r = await run(api.hr.get(`/pay/rounds/${R.id}/export/${kind}`, { responseType: "blob" }));
    if (!r) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r as any);
    a.download = `pay-${R.month}-${R.half}-${kind}.csv`;
    a.click();
  };
  const reopen = async () => {
    const reason = await askText(tr("เปิดรอบกลับมาแก้ — เหตุผล"), true);
    if (reason) act(api.hr.post(`/pay/rounds/${R.id}/reopen`, { reason }), tr("เปิดรอบแล้ว"));
  };
  const lines: any[] = (detail.data?.lines || []).filter((l: any) => !q || `${l.displayName} ${l.department || ""}`.toLowerCase().includes(q.toLowerCase()));
  const roundWarnings: string[] = R?.warnings || [];
  const T = detail.data?.totals;

  return (
    <PageCard title={tr("เงินเดือน")} extra={manage && <Button type="primary" onClick={() => setCreating({ month: dayjs(`${rounds.data?.next?.month || dayjs().format("YYYY-MM")}-01`), half: rounds.data?.next?.half || 1 })}>{tr("สร้างรอบ")}</Button>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select style={{ minWidth: 300 }} value={sel} onChange={setSel} placeholder={tr("เลือกรอบ")} options={(rounds.data?.rows || []).map((r: any) => ({ value: r.id, label: `${r.name} · ${tr(ROUND_STATUS[r.status]?.[0] || r.status)}${r.people ? ` · ${r.people} ${tr("คน")} ${baht(r.total)}` : ""}` }))} />
        {R && <Tag color={ROUND_STATUS[R.status]?.[1]}>{tr(ROUND_STATUS[R.status]?.[0] || R.status)}</Tag>}
      </Space>
      {!rounds.loading && !rounds.data?.rows?.length && <Alert type="info" showIcon message={tr("ยังไม่มีรอบเงินเดือน — กด \"สร้างรอบ\" (รอบ 1 = วันที่ 1–15 จ่ายวันที่ 15 · รอบ 2 = 16–สิ้นเดือน จ่ายสิ้นเดือน)")} />}
      {R && (
        <>
          <Card size="small" style={{ marginBottom: 12 }}>
            <Space wrap size="large">
              <Statistic title={tr("ช่วง")} value={`${dmy(R.periodFrom)} – ${dmy(R.periodTo)}`} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("วันจ่าย")} value={dmy(R.payDate)} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("จำนวนคน")} value={detail.data?.lines?.length || 0} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("รวมรับ")} value={baht(T?.earnings)} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("รวมหัก")} value={baht(T?.deductions)} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("สุทธิ")} value={baht(T?.net)} valueStyle={{ fontSize: 16, fontWeight: 600 }} />
              <Statistic title={tr("โอน / เงินสด")} value={`${baht(T?.transfer)} / ${baht(T?.cash)}`} valueStyle={{ fontSize: 16 }} />
            </Space>
            <div style={{ marginTop: 12 }}>
              <Space wrap>
                {draft && manage && <Button type="primary" loading={busy} onClick={() => act(api.hr.post(`/pay/rounds/${R.id}/calculate`), tr("คำนวณแล้ว"))}>{R.calculatedAt ? tr("คำนวณใหม่") : tr("คำนวณ")}</Button>}
                {draft && manage && (
                  <DatePicker format="DD/MM/YYYY" value={dayjs(R.payDate)} allowClear={false} onChange={(d) => d && act(api.hr.patch(`/pay/rounds/${R.id}`, { payDate: d.format("YYYY-MM-DD") }), tr("แก้วันจ่ายแล้ว"))} />
                )}
                {draft && approve && R.calculatedAt && (
                  <Popconfirm title={tr("อนุมัติรอบนี้? หลังอนุมัติแก้ไม่ได้จนกว่าเปิดรอบ (ต้องมีเหตุผล)")} onConfirm={() => act(api.hr.post(`/pay/rounds/${R.id}/approve`), tr("อนุมัติแล้ว"))}>
                    <Button type="primary" ghost>{tr("อนุมัติรอบ")}</Button>
                  </Popconfirm>
                )}
                {R.status === "approved" && approve && <Button onClick={reopen}>{tr("เปิดรอบกลับมาแก้")}</Button>}
                {R.status === "approved" && approve && (
                  <Popconfirm title={tr("บันทึกว่าจ่ายเงินรอบนี้แล้ว? หลังจากนี้แก้/เปิดรอบไม่ได้อีก")} onConfirm={() => act(api.hr.post(`/pay/rounds/${R.id}/paid`), tr("บันทึกแล้ว"))}>
                    <Button>{tr("บันทึกจ่ายแล้ว")}</Button>
                  </Popconfirm>
                )}
                {!!detail.data?.lines?.length && <Button onClick={() => download("summary")}>{tr("สรุป CSV")}</Button>}
                {!draft && <Button onClick={() => download("bank")}>{tr("ไฟล์โอน ttb")}</Button>}
                {!draft && <Button onClick={() => download("cash")}>{tr("รายชื่อรับเงินสด")}</Button>}
                {R.half === 2 && !!detail.data?.lines?.length && <Button onClick={() => download("sso")}>{tr("ประกันสังคม")}</Button>}
                {draft && manage && (
                  <Popconfirm title={tr("ลบรอบนี้และผลคำนวณทั้งหมด?")} onConfirm={async () => { if (await act(api.hr.delete(`/pay/rounds/${R.id}`), tr("ลบแล้ว"))) setSel(undefined); }}>
                    <Button danger>{tr("ลบรอบ")}</Button>
                  </Popconfirm>
                )}
              </Space>
            </div>
            {draft && R.calculatedAt && <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{tr("คำนวณล่าสุด")} {dayjs(R.calculatedAt).format("DD/MM/YYYY HH:mm")} {tr("โดย")} {R.calculatedBy} — {tr("ลงเวลา/ใบลา/เงินเดือน/เบิกที่แก้หลังจากนี้ ต้องกดคำนวณใหม่ (รายการที่ใส่เองคงอยู่)")}</Typography.Paragraph>}
            {R.approvedAt && <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{tr("อนุมัติ")} {R.approvedBy} {dayjs(R.approvedAt).format("DD/MM/YYYY HH:mm")}{R.paidAt ? ` · ${tr("จ่ายแล้ว")} ${R.paidBy} ${dayjs(R.paidAt).format("DD/MM/YYYY HH:mm")}` : ""}</Typography.Paragraph>}
            {draft && !R.calculatedAt && <Alert style={{ marginTop: 8 }} type="info" showIcon message={tr("ยังไม่ได้คำนวณ")} />}
            {!!roundWarnings.length && <Alert style={{ marginTop: 8 }} type="warning" showIcon message={roundWarnings.map((w, i) => <div key={i}>{w}</div>)} />}
            {!draft && <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{tr("ไฟล์โอน ttb: เปิดไฟล์ เลือกตั้งแต่แถว 2 ทั้งหมด แล้ววางที่ช่อง B5 ของชีต Transaction ในไฟล์ ttb Excel Convert · ไฟล์ประกันสังคม: 6 ช่องแบบเดิม เปิดแล้ว Save As .xls ได้")}</Typography.Paragraph>}
          </Card>
          <Input.Search allowClear placeholder={tr("ค้นหาชื่อ / แผนก")} style={{ maxWidth: 300, marginBottom: 8 }} onChange={(e) => setQ(e.target.value)} />
          <Table
            size="small"
            rowKey="id"
            loading={detail.loading}
            dataSource={lines}
            pagination={{ pageSize: 50, hideOnSinglePage: true }}
            scroll={{ x: 1000 }}
            expandable={{
              expandedRowRender: (l: any) => (
                <PayItems line={l} onDeleteManual={draft && manage ? (id) => act(api.hr.delete(`/pay/items/${id}`), tr("ลบรายการแล้ว")) : undefined} />
              ),
            }}
            columns={[
              { title: tr("ชื่อ"), dataIndex: "displayName", render: (v: string, l: any) => <Space direction="vertical" size={0}><span>{v}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.department || ""} · {l.employmentType === "daily" ? tr("รายวัน") : tr("รายเดือน")}</Typography.Text></Space> },
              { title: tr("ค่าจ้าง"), dataIndex: "wage", align: "right", render: baht },
              { title: tr("เบี้ยขยัน"), align: "right", render: (_: any, l: any) => { const d = l.detail?.diligence; return d?.amount ? baht(d.amount) : <Typography.Text type="secondary" style={{ fontSize: 12 }}>{d?.reason || "-"}</Typography.Text>; } },
              { title: tr("รวมรับ"), dataIndex: "earnings", align: "right", render: baht },
              { title: tr("รวมหัก"), dataIndex: "deductions", align: "right", render: baht },
              { title: tr("สุทธิ"), dataIndex: "net", align: "right", render: (v: number) => <b style={{ color: v < 0 ? "#cf1322" : undefined }}>{baht(v)}</b> },
              { title: tr("รับเงิน"), render: (_: any, l: any) => (l.payMethod === "cash" ? <Tag>{tr("เงินสด")}</Tag> : l.bank ? <Tag color="blue">{l.bank.code} ···{String(l.bank.accountNo || "").slice(-4)}</Tag> : <Tag color="red">{tr("ไม่มีบัญชี")}</Tag>) },
              { title: tr("เตือน"), render: (_: any, l: any) => (l.detail?.warnings?.length ? <Tag color="gold" title={l.detail.warnings.join("\n")}>{l.detail.warnings.length}</Tag> : "") },
              ...(draft && manage ? [{ render: (_: any, l: any) => <Button size="small" onClick={() => setItem({ lineId: l.id, name: l.displayName, code: "wht", amount: null, label: "", reason: "", rate: l.detail?.rate, holidayWork: l.detail?.holidayWork || [] })}>{tr("เพิ่มรายการ")}</Button> }] : []),
            ]}
          />
          {!!detail.data?.history?.length && (
            <Card size="small" title={tr("ประวัติ")} style={{ marginTop: 12 }}>
              {detail.data.history.slice(0, 30).map((h: any, i: number) => (
                <div key={i} style={{ fontSize: 12 }}>
                  {dayjs(h.at).format("DD/MM/YY HH:mm")} · {h.actor} · {h.action}{h.detail?.reason ? ` — ${h.detail.reason}` : ""}
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      <Modal open={!!creating} title={tr("สร้างรอบเงินเดือน")} okText={tr("สร้าง")} onCancel={() => setCreating(null)}
        onOk={async () => {
          const r: any = await run(api.hr.post("/pay/rounds", { month: creating.month.format("YYYY-MM"), half: creating.half }), tr("สร้างรอบแล้ว"));
          if (r) { setCreating(null); rounds.reload(); setSel(r.id); }
        }}>
        {creating && (
          <Form layout="vertical">
            <Form.Item label={tr("เดือน")}><DatePicker picker="month" format="MM/YYYY" value={creating.month} allowClear={false} onChange={(d) => d && setCreating({ ...creating, month: d })} /></Form.Item>
            <Form.Item label={tr("รอบ")}>
              <Select value={creating.half} onChange={(v) => setCreating({ ...creating, half: v })} options={[{ value: 1, label: tr("รอบ 1 — วันที่ 1–15 (จ่ายวันที่ 15)") }, { value: 2, label: tr("รอบ 2 — วันที่ 16–สิ้นเดือน (จ่ายสิ้นเดือน · หักประกันสังคม)") }]} />
            </Form.Item>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("วันจ่ายตรงวันอาทิตย์/วันหยุดบริษัท เลื่อนเป็นวันทำงานก่อนหน้าให้อัตโนมัติ (แก้ได้ทีหลัง)")}</Typography.Text>
          </Form>
        )}
      </Modal>

      <Modal open={!!item} title={`${tr("เพิ่มรายการ")} — ${item?.name || ""}`} okText={tr("บันทึก")} onCancel={() => setItem(null)}
        onOk={async () => {
          const [code, kind] = String(item.code).split(":");
          const r = await run(api.hr.post(`/pay/lines/${item.lineId}/items`, { code, kind, label: item.label || undefined, amount: item.amount, reason: item.reason }), tr("เพิ่มแล้ว"));
          if (r) { setItem(null); detail.reload(); rounds.reload(); }
        }}>
        {item && (
          <Space direction="vertical" style={{ width: "100%" }}>
            <Select style={{ width: "100%" }} value={item.code} onChange={(v) => setItem({ ...item, code: v })} options={MANUAL.map((m) => ({ ...m, label: tr(m.label) }))} />
            {item.code === "holiday_work" && !!item.holidayWork.length && (
              <Alert type="info" showIcon message={item.holidayWork.map((h: any) => (
                <div key={h.date}>
                  {dmy(h.date)} {h.name} · {tr("แนะนำ")} {baht(h.suggest)} ({baht(item.rate)} × {h.multiplier}) <Button size="small" type="link" onClick={() => setItem({ ...item, amount: h.suggest, label: `${tr("มาทำงานวันหยุด")} ${dmy(h.date)}` })}>{tr("ใช้ยอดนี้")}</Button>
                </div>
              ))} />
            )}
            <Input value={item.label} maxLength={120} onChange={(e) => setItem({ ...item, label: e.target.value })} placeholder={tr("ชื่อรายการ (ไม่ใส่ = ใช้ชื่อตามประเภท)")} />
            <InputNumber style={{ width: "100%" }} min={0} value={item.amount} onChange={(v) => setItem({ ...item, amount: v })} addonAfter={tr("บาท")} placeholder={tr("จำนวนเงิน")} />
            <Input.TextArea rows={2} maxLength={300} value={item.reason} onChange={(e) => setItem({ ...item, reason: e.target.value })} placeholder={tr("เหตุผล / ที่มา (จำเป็น) เช่น ยอดภาษีจากบัญชี, มาทำวันหยุดอนุมัติโดย…")} />
          </Space>
        )}
      </Modal>
    </PageCard>
  );
}
