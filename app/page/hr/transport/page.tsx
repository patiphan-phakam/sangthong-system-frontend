"use client";
// ตารางขนส่ง (คนจัด — พี่เจี๊ยบ) VAL-0025 R23-R1–R4, R23-D1
// จัดทีละเดือน: ระบบเสนอคู่ (สลับทุกเดือน ไม่ซ้ำเดือนก่อน · คนใหม่จับคนที่จำทางได้) + สายแต่ละวัน (เวียนใกล้/กลาง/ไกลให้เท่ากัน) → แก้เอง → บันทึก → ประกาศ
// คำเตือน (คนลา ไม่มีใครจำทาง ไม่มีคนขับ คนเดียว 2 สาย คู่ซ้ำ) แสดงที่ช่อง — ไม่บล็อก · ของจริงนับจากโครงรถในระบบเดิม
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Badge, Button, Card, Checkbox, DatePicker, Form, Input, Modal, Popconfirm, Segmented, Select, Space, Switch, Table, Tabs, Tag, TimePicker, Tooltip, Typography } from "antd";
import { WarningOutlined } from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { CREW_HINT, CREW_LABEL, Crew, EVERY_OPTS, isoWd, nextWeekday, ROLE_LABEL, Run, runOn, runText, scheduleOf, thDate, TIER_COLOR, TIER_LABEL, TIERS, WEEKDAYS } from "@/app/lib/pif/transport-ui";

type Asg = { date: string; tptlId: string; employeeIds: string[]; note?: string | null };
type Warn = { date: string; tptlId?: string; message: string };

export default function TransportRoster() {
  const api = usePif();
  const perms = usePerms("hr");
  const manage = perms.can("hr.transport.manage");
  const [month, setMonth] = useState<Dayjs>(dayjs().add(1, "month"));
  const ym = month.format("YYYY-MM");
  const view = useLoad<any>(() => (api.ready ? api.hr.get(`/transport/rosters/${ym}`) : null), [api, ym]);
  const setup = useLoad<any>(() => (api.ready ? api.hr.get("/transport/setup") : null), [api]);
  const [pairs, setPairs] = useState<string[][]>([]);
  const [rows, setRows] = useState<Asg[]>([]);
  const [warnings, setWarnings] = useState<Warn[]>([]);
  const [fair, setFair] = useState<Record<string, any>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    const v = view.data;
    if (!v) return;
    setPairs((v.roster?.pairs as string[][]) || []);
    setRows(v.assignments || []);
    setWarnings(v.warnings || []);
    setFair(v.fairness || {});
    setDirty(false);
  }, [view.data]);

  const members: any[] = view.data?.members || [];
  const names = useMemo(() => new Map(members.map((m) => [m.employeeId, m.name])), [members]);
  const activeMembers = members.filter((m) => m.active);
  const lines: any[] = (view.data?.lines || []).filter((l: any) => l.active);
  const holidays = new Set<string>(view.data?.holidays || []);
  const leaves: Record<string, string[]> = view.data?.leaves || {};
  const dates: string[] = view.data?.dates || [];
  const cell = (d: string, l: string) => rows.find((r) => r.date === d && r.tptlId === l);
  const cellWarn = (d: string, l: string) => warnings.filter((w) => w.date === d && (!w.tptlId || w.tptlId === l));
  const status = view.data?.roster?.status;

  const setCell = (d: string, l: string, ids: string[]) => {
    setRows((rs) => {
      const rest = rs.filter((r) => !(r.date === d && r.tptlId === l));
      return ids.length ? [...rest, { date: d, tptlId: l, employeeIds: ids.slice(0, 3) }] : rest;
    });
    setDirty(true);
  };

  const propose = async (newPairs: boolean) => {
    setBusy("propose");
    const r = await run<any>(api.hr.post(`/transport/rosters/${ym}/propose`, newPairs ? {} : { pairs }));
    setBusy("");
    if (!r) return;
    setPairs(r.pairs);
    setRows(r.assignments);
    setWarnings(r.warnings);
    setFair(r.fairness);
    setDirty(true);
    if (r.pairWarnings?.length) Modal.warning({ title: tr("คำเตือนเรื่องคู่"), content: <ul>{r.pairWarnings.map((w: string, i: number) => <li key={i}>{w}</li>)}</ul> });
  };
  const save = async () => {
    setBusy("save");
    const r = await run(api.hr.put(`/transport/rosters/${ym}`, { pairs, assignments: rows, expectUpdatedAt: view.data?.roster?.updatedAt }), tr("บันทึกแล้ว"));
    setBusy("");
    if (r) view.reload();
  };
  const publish = async () => (await run(api.hr.post(`/transport/rosters/${ym}/publish`), tr("ประกาศแล้ว — คนขับเห็นตารางของตัวเอง"))) && view.reload();
  const unpublish = () => {
    let reason = "";
    Modal.confirm({
      title: tr("ยกเลิกประกาศ"),
      content: <Input.TextArea placeholder={tr("เหตุผล")} onChange={(e) => (reason = e.target.value)} />,
      onOk: async () => { if (await run(api.hr.post(`/transport/rosters/${ym}/unpublish`, { reason }), tr("กลับเป็นร่างแล้ว"))) view.reload(); else throw new Error(); },
    });
  };

  const memberOpts = activeMembers.map((m) => ({ value: m.employeeId, label: `${m.name} (${tr(ROLE_LABEL[m.role])})` }));

  const grid = (
    <>
      {!lines.length && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ยังไม่มีสายที่ตั้งระดับไว้ — ตั้งที่แท็บ \"ตั้งค่า\" ก่อน")} />}
      <Table
        size="small"
        rowKey="date"
        dataSource={dates.map((date) => ({ date }))}
        pagination={false}
        scroll={{ x: 220 + lines.length * 230, y: 640 }}
        loading={view.loading}
        columns={[
          {
            title: tr("วันที่"), fixed: "left", width: 120,
            render: (_: any, { date: d }: any) => (
              <Space direction="vertical" size={0}>
                <Typography.Text strong={dayjs(d).day() !== 0} type={dayjs(d).day() === 0 || holidays.has(d) ? "secondary" : undefined}>{thDate(d)}</Typography.Text>
                {holidays.has(d) && <Tag color="cyan">{tr("วันหยุด")}</Tag>}
                {!!leaves[d]?.length && <Tooltip title={leaves[d].map((id) => names.get(id) || id).join(", ")}><Tag color="purple">{tr("ลา")} {leaves[d].length}</Tag></Tooltip>}
              </Space>
            ),
          },
          ...lines.map((l: any) => ({
            title: <Space size={4}>{l.name}<Tag color={TIER_COLOR[l.tier]}>{tr(TIER_LABEL[l.tier])}</Tag></Space>,
            width: 230,
            render: (_: any, { date: d }: any) => {
              const c = cell(d, l.tptlId);
              const w = cellWarn(d, l.tptlId).filter((x) => x.tptlId || (c && x.message && c.employeeIds.some((id) => x.message.includes(names.get(id) || "\u0000"))));
              const sel = (
                <Select
                  mode="multiple" size="small" style={{ width: "100%" }} disabled={!manage} maxCount={3} allowClear
                  status={w.length ? "warning" : undefined}
                  value={c?.employeeIds || []} options={memberOpts}
                  onChange={(v) => setCell(d, l.tptlId, v)}
                  placeholder={(() => { const r = runOn(l, d); return r ? (r.joinWith ? `${tr("รวมกับ")} ${lines.find((x: any) => x.tptlId === r.joinWith)?.name || r.joinWith}` : `${tr("ว่าง")} · ${CREW_LABEL[r.crew]}`) : "-"; })()}
                />
              );
              return (
                <Space size={2} style={{ width: "100%" }} align="start">
                  <div style={{ flex: 1, minWidth: 180 }}>{sel}</div>
                  {!!w.length && <Tooltip title={<ul style={{ margin: 0, paddingLeft: 16 }}>{w.map((x, i) => <li key={i}>{x.message}</li>)}</ul>}><WarningOutlined style={{ color: "#faad14", marginTop: 4 }} /></Tooltip>}
                </Space>
              );
            },
          })),
        ]}
      />
    </>
  );

  const pairTab = (
    <Card size="small" extra={manage && <Space><Button onClick={() => { setPairs((p) => [...p, []]); setDirty(true); }}>{tr("เพิ่มคู่")}</Button><Button loading={busy === "propose"} onClick={() => propose(true)}>{tr("ระบบเสนอคู่ใหม่")}</Button></Space>}>
      <Typography.Paragraph type="secondary">{tr("คู่ = คนขับ + เด็กรถ หรือคนขับ 2 คน · สลับทุกเดือน ไม่ซ้ำคู่เดือนก่อน · คนเดียว = ไปคนเดียว · แก้คู่แล้วกด \"เสนอตารางจากคู่นี้\"")}</Typography.Paragraph>
      <Table scroll={{ x: "max-content" }}
        size="small" pagination={false} rowKey={(_, i) => String(i)} dataSource={pairs}
        columns={[
          { title: "#", width: 40, render: (_: any, __: any, i: number) => i + 1 },
          ...[0, 1].map((k) => ({
            title: k === 0 ? tr("คนที่ 1") : tr("คนที่ 2 (ว่าง = ไปคนเดียว)"),
            render: (_: any, p: string[], i: number) => (
              <Select size="small" style={{ width: 260 }} allowClear disabled={!manage} value={p[k]} options={memberOpts.filter((o) => o.value === p[k] || !pairs.some((q) => q.includes(o.value)))}
                onChange={(v) => { setPairs((ps) => ps.map((q, j) => (j === i ? (k === 0 ? [v, q[1]] : [q[0], v]).filter(Boolean) : q))); setDirty(true); }} />
            ),
          })),
          { width: 60, render: (_: any, __: any, i: number) => manage && <Button size="small" danger onClick={() => { setPairs((ps) => ps.filter((_, j) => j !== i)); setDirty(true); }}>{tr("ลบ")}</Button> },
        ]}
      />
      {(() => {
        const used = new Set(pairs.flat());
        const left = activeMembers.filter((m) => !used.has(m.employeeId));
        return left.length ? <Alert style={{ marginTop: 8 }} type="info" showIcon message={`${tr("ยังไม่มีคู่")}: ${left.map((m) => m.name).join(", ")}`} /> : null;
      })()}
    </Card>
  );

  const actual = useLoad<any>(() => (api.ready ? api.hr.get(`/transport/rosters/${ym}/actual`) : null), [api, ym]);
  const fairTab = (
    <Card size="small" title={tr("เสมอภาคของเดือน (จำนวนเที่ยวต่อคน)")} extra={<Button size="small" onClick={actual.reload}>{tr("ดึงของจริงใหม่")}</Button>}>
      {actual.data?.error && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={`${tr("ของจริง")}: ${actual.data.error}`} />}
      <Table scroll={{ x: "max-content" }}
        size="small" pagination={false} rowKey="employeeId" dataSource={activeMembers}
        columns={[
          { title: tr("ชื่อ"), dataIndex: "name" },
          { title: tr("บทบาท"), dataIndex: "role", render: (v: string) => tr(ROLE_LABEL[v]) },
          ...TIERS.map((t) => ({
            title: <Tag color={TIER_COLOR[t]}>{tr(TIER_LABEL[t])}</Tag>, align: "center" as const,
            render: (_: any, m: any) => <Space size={4}><span>{fair[m.employeeId]?.[t] ?? 0}</span><Typography.Text type="secondary">/ {actual.data?.fairness?.[m.employeeId]?.[t] ?? 0}</Typography.Text></Space>,
          })),
          { title: tr("รวม (ตาราง / จริง)"), align: "center" as const, render: (_: any, m: any) => <b>{fair[m.employeeId]?.total ?? 0} / {actual.data?.fairness?.[m.employeeId]?.total ?? 0}</b> },
        ]}
      />
      <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>{tr("ตัวเลขแรก = ตามตาราง · หลัง / = ของจริงจากโครงรถในระบบเดิม (ใช้คิดเบี้ยเลี้ยง/เบี้ยกลับเร็ว)")}</Typography.Paragraph>
      <Card size="small" title={tr("ช่องที่คนไปจริงไม่ตรงตาราง")}>
        <Table scroll={{ x: "max-content" }}
          size="small" pagination={{ pageSize: 20 }} rowKey={(r: any) => r.date + r.tptlId} dataSource={actual.data?.diffs || []} loading={actual.loading}
          locale={{ emptyText: tr("ตรงทั้งหมด (หรือยังไม่มีข้อมูล)") }}
          columns={[
            { title: tr("วันที่"), dataIndex: "date", render: thDate },
            { title: tr("สาย"), dataIndex: "name" },
            { title: tr("ตาราง"), dataIndex: "planned", render: (v: string[]) => v.map((id) => names.get(id) || id).join(", ") },
            { title: tr("ไปจริง"), dataIndex: "actual", render: (v: string[]) => (v.length ? v.map((id) => names.get(id) || id).join(", ") : <Typography.Text type="secondary">{tr("ไม่พบเที่ยว")}</Typography.Text>) },
          ]}
        />
      </Card>
    </Card>
  );

  return (
    <PageCard
      title={tr("ตารางขนส่ง")}
      extra={
        <Space wrap>
          <DatePicker picker="month" value={month} onChange={(v) => v && setMonth(v)} allowClear={false} format="MM/YYYY" />
          {status === "published" ? <Tag color="green">{tr("ประกาศแล้ว")}</Tag> : view.data?.roster ? <Tag>{tr("ร่าง")}</Tag> : <Tag>{tr("ยังไม่จัด")}</Tag>}
          {manage && <Button loading={busy === "propose"} onClick={() => propose(!pairs.length)}>{pairs.length ? tr("เสนอตารางจากคู่นี้") : tr("ระบบเสนอ")}</Button>}
          {manage && <Badge dot={dirty}><Button type="primary" loading={busy === "save"} onClick={save} disabled={!dirty}>{tr("บันทึก")}</Button></Badge>}
          {manage && status !== "published" && view.data?.roster && <Popconfirm title={tr("ประกาศให้คนขับเห็น?")} disabled={dirty} onConfirm={publish}><Button disabled={dirty}>{tr("ประกาศ")}</Button></Popconfirm>}
          {manage && status === "published" && <Button onClick={unpublish}>{tr("ยกเลิกประกาศ")}</Button>}
        </Space>
      }
    >
      {dirty && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("ยังไม่ได้บันทึก — ระบบเสนอวันที่ตั้งแต่วันนี้เป็นต้นไป วันที่ผ่านมาคงเดิม")} />}
      {!!warnings.length && <Alert type="warning" style={{ marginBottom: 8 }} showIcon message={`${tr("คำเตือน")} ${warnings.length} ${tr("รายการ")} — ${tr("ชี้ที่ไอคอนในช่องเพื่อดู")}`} />}
      <Tabs
        items={[
          { key: "grid", label: tr("ตาราง"), children: grid },
          { key: "pairs", label: `${tr("คู่ของเดือน")} (${pairs.length})`, children: pairTab },
          { key: "fair", label: tr("เสมอภาค / ของจริง"), children: fairTab },
          { key: "checkin", label: tr("กลับถึงร้าน"), children: <Checkins manage={manage} members={members} /> },
          { key: "setup", label: tr("ตั้งค่า"), children: <Setup data={setup.data} reload={() => { setup.reload(); view.reload(); }} manage={manage} /> },
        ]}
      />
    </PageCard>
  );
}

function Checkins({ manage, members }: { manage: boolean; members: any[] }) {
  const api = usePif();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(6, "day"), dayjs()]);
  const list = useLoad<any[]>(() => (api.ready ? api.hr.get(`/transport/checkins?from=${range[0].format("YYYY-MM-DD")}&to=${range[1].format("YYYY-MM-DD")}`) : null), [api, range]);
  const [form, setForm] = useState<any | null>(null);
  const SRC: Record<string, string> = { self: tr("กดเอง"), manual: tr("คนจัดคีย์"), cancel: tr("ยกเลิก") };
  return (
    <Card size="small" extra={<Space><DatePicker.RangePicker value={range} onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} allowClear={false} format="DD/MM/YY" />{manage && <Button onClick={() => setForm({ date: dayjs(), time: null, note: "" })}>{tr("คีย์ / แก้เวลากลับ")}</Button>}</Space>}>
      <Typography.Paragraph type="secondary">{tr("รายการล่าสุดของวัน (ตัวหนา) ใช้คิดเบี้ยกลับเร็ว · แก้ = เพิ่มรายการใหม่ ประวัติเดิมคงอยู่")}</Typography.Paragraph>
      <Table scroll={{ x: "max-content" }}
        size="small" rowKey="id" loading={list.loading} dataSource={list.data || []} pagination={{ pageSize: 30 }}
        columns={[
          { title: tr("วันที่"), dataIndex: "date", render: thDate },
          { title: tr("ชื่อ"), render: (_: any, r: any) => r.employee.nickname || r.employee.displayName },
          { title: tr("เวลากลับ"), render: (_: any, r: any) => (r.source === "cancel" ? "-" : r.current ? <b>{r.time}</b> : <Typography.Text delete type="secondary">{r.time}</Typography.Text>) },
          { title: tr("ที่มา"), dataIndex: "source", render: (v: string) => <Tag color={v === "self" ? "green" : v === "cancel" ? "red" : "blue"}>{tr(SRC[v])}</Tag> },
          { title: tr("ระยะ"), dataIndex: "distanceM", render: (v: number | null) => (v === null ? "-" : tr("{0} ม.", v)) },
          { title: tr("โดย / เหตุผล"), render: (_: any, r: any) => <Space direction="vertical" size={0}><span>{r.by}</span>{r.note && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.note}</Typography.Text>}</Space> },
        ]}
      />
      <Modal open={!!form} title={tr("คีย์ / แก้เวลากลับถึงร้าน")} onCancel={() => setForm(null)}
        onOk={async () => {
          if (await run(api.hr.post("/transport/checkins", { employeeId: form.employeeId, date: form.date.format("YYYY-MM-DD"), time: form.cancel ? null : form.time?.format("HH:mm"), note: form.note }), tr("บันทึกแล้ว"))) { setForm(null); list.reload(); }
        }}>
        {form && (
          <Form layout="vertical">
            <Form.Item label={tr("พนักงาน")} required><Select showSearch optionFilterProp="label" value={form.employeeId} onChange={(v) => setForm({ ...form, employeeId: v })} options={members.map((m) => ({ value: m.employeeId, label: m.name }))} /></Form.Item>
            <Space>
              <Form.Item label={tr("วันที่")} required><DatePicker value={form.date} onChange={(v) => setForm({ ...form, date: v })} format="DD/MM/YYYY" allowClear={false} disabledDate={(d) => d.isAfter(dayjs(), "day")} /></Form.Item>
              <Form.Item label={tr("เวลากลับ")}><TimePicker format="HH:mm" value={form.time} disabled={form.cancel} onChange={(v) => setForm({ ...form, time: v })} /></Form.Item>
            </Space>
            <Form.Item><Checkbox checked={form.cancel} onChange={(e) => setForm({ ...form, cancel: e.target.checked })}>{tr("ยกเลิกเช็กอินของวันนั้น (ไม่ได้เบี้ยกลับเร็ว)")}</Checkbox></Form.Item>
            <Form.Item label={tr("เหตุผล")} required><Input.TextArea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Form.Item>
          </Form>
        )}
      </Modal>
    </Card>
  );
}

function Setup({ data, reload, manage }: { data: any; reload: () => void; manage: boolean }) {
  const api = usePif();
  const emps = useLoad<any[]>(() => (api.ready ? api.hr.get("/employees") : null), [api]);
  const [add, setAdd] = useState<{ employeeId?: string; role: string }>({ role: "driver" });
  const [editing, setEditing] = useState<any>(null);
  const [learnOpen, setLearnOpen] = useState(false);
  if (!data) return null;
  const members: any[] = data.members || [];
  const lines: any[] = data.lines || [];
  const knows = new Map<string, Set<string>>((data.knows || []).map((k: any) => [k.employeeId, new Set(k.tptlIds)]));
  const lineRows = [...lines, ...(data.coreLines || []).filter((c: any) => !lines.some((l) => l.tptlId === c.tptlId)).map((c: any) => ({ ...c, tier: null, weekdays: [], schedule: [], fixedIds: [], solo: false, active: true, unset: true }))];
  const lineName = (id: string) => lines.find((l) => l.tptlId === id)?.name || id;
  const memberName = (id: string) => { const m = members.find((x) => x.employeeId === id); return m ? m.employee.nickname || m.employee.displayName : id; };
  const putMember = async (employeeId: string, role: string, active = true) => (await run(api.hr.put(`/transport/members/${employeeId}`, { role, active }), tr("บันทึกแล้ว"))) && reload();
  const putLine = async (l: any, patch: any) => {
    const next = { name: l.name, tier: l.tier || "near", schedule: l.unset ? [] : scheduleOf(l), fixedIds: l.fixedIds || [], active: l.active !== false, ...patch };
    const ok = await run(api.hr.put(`/transport/lines/${encodeURIComponent(l.tptlId)}`, next));
    if (ok) reload();
    return !!ok;
  };
  const toggleKnow = async (employeeId: string, tptlId: string, v: boolean) => (await run(api.hr.post("/transport/knows", { employeeId, tptlId, knows: v }))) && reload();
  const activeLines = lines.filter((l) => l.active);
  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      <Card size="small" title={tr("ทีมขนส่ง")} extra={manage && (
        <Space>
          <Select showSearch optionFilterProp="label" style={{ width: 240 }} placeholder={tr("เลือกพนักงาน")} value={add.employeeId} onChange={(v) => setAdd({ ...add, employeeId: v })}
            options={(emps.data || []).filter((e) => e.status === "active" && !members.some((m) => m.employeeId === e.id && m.active)).map((e) => ({ value: e.id, label: e.nickname ? `${e.displayName} (${e.nickname})` : e.displayName }))} />
          <Select style={{ width: 110 }} value={add.role} onChange={(v) => setAdd({ ...add, role: v })} options={[{ value: "driver", label: tr("คนขับ") }, { value: "helper", label: tr("เด็กรถ") }]} />
          <Button disabled={!add.employeeId} onClick={async () => { await putMember(add.employeeId!, add.role); setAdd({ role: add.role }); }}>{tr("เพิ่ม")}</Button>
        </Space>
      )}>
        <Table
          size="small" pagination={false} rowKey="employeeId" dataSource={members} scroll={{ x: 300 + activeLines.length * 90 }}
          columns={[
            { title: tr("ชื่อ"), fixed: "left", width: 180, render: (_: any, m: any) => <Typography.Text delete={!m.active}>{m.employee.nickname ? `${m.employee.displayName} (${m.employee.nickname})` : m.employee.displayName}</Typography.Text> },
            { title: tr("บทบาท"), width: 120, render: (_: any, m: any) => <Select size="small" disabled={!manage} value={m.role} onChange={(v) => putMember(m.employeeId, v, m.active)} options={[{ value: "driver", label: tr("คนขับ") }, { value: "helper", label: tr("เด็กรถ") }]} /> },
            { title: tr("ใช้งาน"), width: 70, render: (_: any, m: any) => <Switch size="small" disabled={!manage} checked={m.active} onChange={(v) => putMember(m.employeeId, m.role, v)} /> },
            ...activeLines.map((l) => ({
              title: <Tooltip title={tr("จำทางได้")}>{l.name}</Tooltip>, width: 90, align: "center" as const,
              render: (_: any, m: any) => <Checkbox disabled={!manage || !m.active} checked={knows.get(m.employeeId)?.has(l.tptlId)} onChange={(e) => toggleKnow(m.employeeId, l.tptlId, e.target.checked)} />,
            })),
          ]}
        />
        <Typography.Text type="secondary">{tr("ติ๊ก = จำทางสายนั้นได้ · คนที่ยังจำทางไม่ได้ ระบบจะจับคู่กับคนที่จำได้")}</Typography.Text>
      </Card>
      <Card size="small" title={tr("สายส่ง (จากระบบเดิม) — ระดับ / รอบวิ่ง")} extra={manage && <Button onClick={() => setLearnOpen(true)}>{tr("ตั้งค่าอัตโนมัติจากตาราง")}</Button>}>
        {data.coreError && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={`${tr("อ่านรายชื่อสายจากระบบเดิมไม่ได้")}: ${data.coreError}`} />}
        <Table scroll={{ x: "max-content" }}
          size="small" pagination={false} rowKey="tptlId" dataSource={lineRows}
          columns={[
            { title: tr("สาย"), dataIndex: "name", render: (v: string, l: any) => <Space>{v}{l.unset && <Tag>{tr("ยังไม่ตั้ง")}</Tag>}</Space> },
            { title: tr("ระดับ"), width: 130, render: (_: any, l: any) => <Select size="small" style={{ width: 110 }} disabled={!manage} value={l.tier} placeholder={tr("เลือก")} onChange={(v) => putLine(l, { tier: v })} options={TIERS.map((t) => ({ value: t, label: tr(TIER_LABEL[t]) }))} /> },
            {
              title: tr("รอบวิ่ง"),
              render: (_: any, l: any) => {
                const runs = l.unset ? [] : scheduleOf(l);
                return (
                  <Space size={[4, 4]} wrap>
                    {runs.length ? runs.map((r: Run) => <Tag key={r.wd} color={r.crew === "solo" ? "blue" : r.crew === "pair" ? "green" : undefined}>{runText(r, lineName)}</Tag>) : <Typography.Text type="secondary">{l.unset ? tr("ตั้งระดับก่อน") : tr("ไม่วิ่ง")}</Typography.Text>}
                    {manage && !l.unset && <Button size="small" type="link" onClick={() => setEditing(l)}>{tr("แก้")}</Button>}
                  </Space>
                );
              },
            },
            { title: tr("คนประจำสาย"), width: 160, render: (_: any, l: any) => (l.fixedIds || []).map((id: string) => <Tag key={id}>{memberName(id)}</Tag>) },
            { title: tr("ใช้ในตาราง"), width: 90, render: (_: any, l: any) => <Switch size="small" disabled={!manage || l.unset} checked={l.active} onChange={(v) => putLine(l, { active: v })} /> },
          ]}
        />
        <Typography.Text type="secondary">{tr("รอบวิ่ง: ต่อวัน — ทุกสัปดาห์/เว้นสัปดาห์ · อัตโนมัติ (ระบบเลือกคู่หรือคนเดียวตามคนที่มี) / คู่ / คนเดียว · รวมเที่ยว = ไปพร้อมสายอื่นคนชุดเดียวกัน · คนประจำสาย = ไปสายนี้ทุกครั้งที่วิ่ง (เพิ่มจากคนตามรอบ)")}</Typography.Text>
      </Card>
      {editing && <ScheduleEditor line={editing} lines={activeLines} members={members} memberName={memberName} onClose={() => setEditing(null)} onSave={async (patch) => (await putLine(editing, patch)) && setEditing(null)} />}
      {learnOpen && <LearnModal lineName={lineName} memberName={memberName} onClose={() => setLearnOpen(false)} onApplied={() => { setLearnOpen(false); reload(); }} />}
    </Space>
  );
}

// แก้รอบวิ่งของสาย — 1 แถวต่อวัน กดวันเพื่อเปิด/ปิด แล้วเลือก ทุกกี่สัปดาห์ · คู่/คนเดียว · รวมเที่ยว
function ScheduleEditor({ line, lines, members, memberName, onClose, onSave }: { line: any; lines: any[]; members: any[]; memberName: (id: string) => string; onClose: () => void; onSave: (patch: any) => Promise<any> }) {
  const [runs, setRuns] = useState<Run[]>(() => scheduleOf(line).map((r) => ({ ...r })));
  const [fixedIds, setFixedIds] = useState<string[]>(line.fixedIds || []);
  const [saving, setSaving] = useState(false);
  const byWd = new Map(runs.map((r) => [r.wd, r]));
  const set = (wd: number, patch: Partial<Run> | null) =>
    setRuns((cur) => {
      const rest = cur.filter((r) => r.wd !== wd);
      if (patch === null) return rest;
      const prev = cur.find((r) => r.wd === wd) || { wd, every: 1, crew: "auto" as Crew };
      const next = { ...prev, ...patch };
      if (next.every > 1 && !next.start) next.start = nextWeekday(wd);
      if (next.every === 1) delete next.start;
      return [...rest, next].sort((a, b) => a.wd - b.wd);
    });
  const others = lines.filter((l) => l.tptlId !== line.tptlId);
  const preset = (wds: number[], crew: Crew) => setRuns(wds.map((wd) => ({ wd, every: 1, crew })));
  return (
    <Modal open width={860} title={`${tr("รอบวิ่ง")} — ${line.name}`} onCancel={onClose} okText={tr("บันทึก")} confirmLoading={saving}
      onOk={async () => { setSaving(true); try { await onSave({ schedule: runs.map((r) => ({ ...r, joinWith: r.joinWith || undefined })), fixedIds }); } finally { setSaving(false); } }}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Typography.Text type="secondary">{tr("ตั้งเร็ว")}:</Typography.Text>
        <Button size="small" onClick={() => preset([1, 2, 3, 4, 5, 6], "auto")}>{tr("จ.–ส. อัตโนมัติ")}</Button>
        <Button size="small" onClick={() => preset([1, 2, 3, 4, 5, 6], "pair")}>{tr("จ.–ส. คู่")}</Button>
        <Button size="small" onClick={() => preset([1, 2, 3, 4, 5, 6], "solo")}>{tr("จ.–ส. คนเดียว")}</Button>
        <Button size="small" danger onClick={() => setRuns([])}>{tr("ล้าง")}</Button>
      </Space>
      <Table size="small" pagination={false} rowKey="value" dataSource={WEEKDAYS}
        columns={[
          { title: tr("วัน"), width: 80, render: (_: any, w: any) => <Checkbox checked={byWd.has(w.value)} onChange={(e) => set(w.value, e.target.checked ? {} : null)}>{w.label}</Checkbox> },
          {
            title: tr("ทุก"), width: 230, render: (_: any, w: any) => {
              const r = byWd.get(w.value);
              if (!r) return null;
              return (
                <Space size={4}>
                  <Select size="small" style={{ width: 120 }} value={r.every} options={EVERY_OPTS} onChange={(v) => set(w.value, { every: v })} />
                  {r.every > 1 && (
                    <Tooltip title={tr("สัปดาห์ที่วิ่ง — นับจากวันนี้ทุก N สัปดาห์")}>
                      <DatePicker size="small" style={{ width: 100 }} allowClear={false} format="DD/MM/YY" value={r.start ? dayjs(r.start) : null}
                        disabledDate={(d) => isoWd(d.format("YYYY-MM-DD")) !== w.value} onChange={(d) => d && set(w.value, { start: d.format("YYYY-MM-DD") })} />
                    </Tooltip>
                  )}
                </Space>
              );
            },
          },
          {
            title: tr("ไป"), width: 230, render: (_: any, w: any) => {
              const r = byWd.get(w.value);
              return r && <Tooltip title={CREW_HINT[r.crew]}><Segmented size="small" value={r.crew} onChange={(v) => set(w.value, { crew: v as Crew })} options={(["auto", "pair", "solo"] as Crew[]).map((c) => ({ value: c, label: CREW_LABEL[c] }))} /></Tooltip>;
            },
          },
          {
            title: <Tooltip title={tr("สายนี้ไปพร้อมสายที่เลือก คนชุดเดียวกัน (นับเสมอภาคครั้งเดียว)")}>{tr("รวมเที่ยวกับ")}</Tooltip>, render: (_: any, w: any) => {
              const r = byWd.get(w.value);
              return r && <Select size="small" allowClear style={{ width: "100%" }} placeholder={tr("ไม่รวม")} value={r.joinWith || undefined} onChange={(v) => set(w.value, { joinWith: v || null })} options={others.map((l) => ({ value: l.tptlId, label: l.name }))} showSearch optionFilterProp="label" />;
            },
          },
        ]}
      />
      <Form layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item label={tr("คนประจำสาย (ไม่เกิน 3 — ไปทุกครั้งที่สายวิ่ง เพิ่มจากคนตามรอบ)")} style={{ marginBottom: 0 }}>
          <Select mode="multiple" maxCount={3} allowClear value={fixedIds} onChange={setFixedIds} placeholder={tr("ไม่มี")}
            options={members.filter((m) => m.active).map((m) => ({ value: m.employeeId, label: `${memberName(m.employeeId)} (${ROLE_LABEL[m.role]})` }))} optionFilterProp="label" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// ตั้งค่าอัตโนมัติ: เลือกเดือนที่คีย์ตารางไว้แล้ว (เช่น ลอกจากตารางกระดาษ) → ระบบเดารอบวิ่งทุกสาย → ดู เลือกสาย แล้วกดใช้
function LearnModal({ lineName, memberName, onClose, onApplied }: { lineName: (id: string) => string; memberName: (id: string) => string; onClose: () => void; onApplied: () => void }) {
  const api = usePif();
  const [month, setMonth] = useState<Dayjs>(dayjs().subtract(1, "month"));
  const [res, setRes] = useState<any>(null);
  const [pick, setPick] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const preview = async () => {
    setBusy(true);
    try {
      const r: any = await run(api.hr.post("/transport/lines/learn", { month: month.format("YYYY-MM") }));
      if (r) { setRes(r); setPick(r.items.filter((x: any) => x.current).map((x: any) => x.tptlId)); }
    } finally { setBusy(false); }
  };
  const apply = async () => {
    setBusy(true);
    try {
      const r: any = await run(api.hr.post("/transport/lines/learn", { month: month.format("YYYY-MM"), tptlIds: pick, apply: true }), tr("ตั้งรอบวิ่งแล้ว"));
      if (r) onApplied();
    } finally { setBusy(false); }
  };
  const txt = (runs: Run[]) => (runs?.length ? runs.map((r) => runText(r, lineName)).join(" / ") : "-");
  return (
    <Modal open width={900} title={tr("ตั้งค่าอัตโนมัติจากตาราง")} onCancel={onClose}
      footer={<Space><Button onClick={onClose}>{tr("ปิด")}</Button><Button type="primary" disabled={!res || !pick.length} loading={busy} onClick={apply}>{`${tr("ใช้กับ")} ${pick.length} ${tr("สาย")}`}</Button></Space>}>
      <Typography.Paragraph type="secondary">{tr("คีย์ตารางเดือนที่ผ่านมา (เช่น ลอกจากกระดาษ) แล้วบันทึกก่อน — ระบบจะอ่านว่าแต่ละสายวิ่งวันไหน เว้นสัปดาห์ไหม ไปคู่หรือคนเดียว รวมเที่ยวกับสายไหน และมีคนประจำไหม แล้วเสนอให้ดูก่อนใช้")}</Typography.Paragraph>
      <Space style={{ marginBottom: 12 }}>
        <DatePicker picker="month" allowClear={false} value={month} onChange={(v) => v && (setMonth(v), setRes(null))} format="MM/YYYY" />
        <Button loading={busy} onClick={preview}>{tr("อ่านตาราง")}</Button>
      </Space>
      {res && (
        <Table size="small" pagination={false} rowKey="tptlId" dataSource={res.items}
          rowSelection={{ selectedRowKeys: pick, onChange: (k) => setPick(k as string[]), getCheckboxProps: (x: any) => ({ disabled: !x.current }) }}
          columns={[
            { title: tr("สาย"), width: 140, render: (_: any, x: any) => <Space direction="vertical" size={0}>{x.name}{!x.current && <Tag>{tr("ยังไม่ตั้งระดับ")}</Tag>}</Space> },
            { title: tr("ตอนนี้"), render: (_: any, x: any) => <Typography.Text type="secondary">{txt(x.current?.schedule)}</Typography.Text> },
            {
              title: tr("ระบบอ่านได้"), render: (_: any, x: any) => (
                <Space direction="vertical" size={0}>
                  <span>{txt(x.schedule)}</span>
                  {!!x.fixedIds.length && <span>{tr("คนประจำ")}: {x.fixedIds.map(memberName).join(", ")}</span>}
                  {x.notes.map((n: string, i: number) => <Typography.Text key={i} type="warning">{n}</Typography.Text>)}
                </Space>
              ),
            },
          ]}
        />
      )}
    </Modal>
  );
}
