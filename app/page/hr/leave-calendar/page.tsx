"use client";
// ปฏิทินการลาบริษัท — ทุกคนเห็นว่าใครลาอะไร วันไหน (ใบรออนุมัติ + อนุมัติแล้ว) + วันหยุดบริษัท
// กดชื่อในช่องวัน = รายละเอียดใบลา · กดวันที่ / "+N" = รายชื่อทุกคนที่ลาวันนั้น · ตารางท้ายหน้า = สรุปวันลาต่อคนของเดือน
// เหตุผล/ประวัติอนุมัติ เห็นเฉพาะผู้จัดการการลา / ผู้ดูการลงเวลา / ผู้อนุมัติของใบ / เจ้าของใบ (API ตัดให้)
// API: GET /leave-calendar?from&to&departmentId&pending=0|1
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Checkbox, Descriptions, Drawer, Input, Modal, Select, Space, Switch, Table, Tag, Timeline, Tooltip, Typography } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import { useMemo, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { fmtDays } from "@/app/lib/pif/leave-ui";

const WD = [tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส."), tr("อา.")];
const MONTH = [tr("มกราคม"), tr("กุมภาพันธ์"), tr("มีนาคม"), tr("เมษายน"), tr("พฤษภาคม"), tr("มิถุนายน"), tr("กรกฎาคม"), tr("สิงหาคม"), tr("กันยายน"), tr("ตุลาคม"), tr("พฤศจิกายน"), tr("ธันวาคม")];
const TYPE_COLOR: Record<string, string> = { sick: "#cf1322", personal: "#1677ff", vacation: "#389e0d", maternity: "#c41d7f", ordination: "#d48806", unpaid: "#595959" };
const EXTRA = ["#08979c", "#531dab", "#d4380d", "#7cb305", "#1d39c4", "#ad6800"];
const colorOf = (code: string) => TYPE_COLOR[code] || EXTRA[code.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % EXTRA.length];
const ACTION: Record<string, string> = { submit: tr("ยื่นใบลา"), approve: tr("อนุมัติ"), reject: tr("ไม่อนุมัติ"), cancel: tr("ยกเลิก") };
const ACTION_COLOR: Record<string, string> = { submit: "blue", approve: "green", reject: "red", cancel: "gray" };
const STATUS: Record<string, [string, string]> = { pending: [tr("รออนุมัติ"), "gold"], approved: [tr("อนุมัติ"), "green"] };
const thDate = (d: string) => dayjs(d).format("DD/MM/YYYY");
const who = (e: any) => e.nickname || e.displayName;
const part = (l: any) => (l.unit === "half" ? (l.halfPart === "am" ? tr("ครึ่งเช้า") : tr("ครึ่งบ่าย")) : l.unit === "hour" ? `${l.startTime}–${l.endTime}` : "");
const perDay = (l: any) => (l.unit === "full" ? 1 : l.days);

export default function LeaveCalendar() {
  const api = usePif();
  const [month, setMonth] = useState<Dayjs>(dayjs().startOf("month"));
  const [dept, setDept] = useState<string | undefined>();
  const [pending, setPending] = useState(true);
  const [types, setTypes] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<any>(null);
  const [day, setDay] = useState<string | null>(null);

  // ช่องปฏิทินเริ่มจันทร์ — ช่วงที่ดึงครอบทั้งตาราง (≤ 42 วัน)
  const gridStart = month.subtract((month.day() + 6) % 7, "day");
  const gridEnd = month.endOf("month").add((7 - month.endOf("month").day()) % 7, "day");
  const from = gridStart.format("YYYY-MM-DD"), to = gridEnd.format("YYYY-MM-DD");
  const depts = useLoad<any[]>(() => (api.ready ? api.hr.get("/departments") : null), [api]);
  const cal = useLoad<any>(() => (api.ready ? api.hr.get(`/leave-calendar?from=${from}&to=${to}${dept ? `&departmentId=${dept}` : ""}&pending=${pending ? 1 : 0}`) : null), [api, from, to, dept, pending]);

  const allTypes = useMemo(() => {
    const m = new Map<string, string>();
    for (const l of cal.data?.leaves || []) m.set(l.leaveType.code, l.leaveType.name);
    return Array.from(m, ([code, name]) => ({ code, name }));
  }, [cal.data]);
  const leaves: any[] = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (cal.data?.leaves || []).filter((l: any) => (!types.length || types.includes(l.leaveType.code)) && (!s || [l.employee.displayName, l.employee.nickname, l.employee.username].some((x: string) => x?.toLowerCase().includes(s))));
  }, [cal.data, types, q]);
  const byDate = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const l of leaves) for (const d of l.dates) (m.get(d) || m.set(d, []).get(d)!).push(l);
    m.forEach((v) => v.sort((a: any, b: any) => who(a.employee).localeCompare(who(b.employee))));
    return m;
  }, [leaves]);
  const holidays = useMemo(() => new Map<string, string>((cal.data?.holidays || []).map((h: any) => [h.date, h.name])), [cal.data]);

  // สรุปต่อคนในเดือนที่ดู (นับเฉพาะวันในเดือน)
  const mStart = month.format("YYYY-MM-DD"), mEnd = month.endOf("month").format("YYYY-MM-DD");
  const summary = useMemo(() => {
    const m = new Map<string, any>();
    for (const l of leaves) {
      const ds = l.dates.filter((d: string) => d >= mStart && d <= mEnd);
      if (!ds.length) continue;
      const k = l.employee.id;
      if (!m.has(k)) m.set(k, { employee: l.employee, total: 0, pending: 0, byType: {} as Record<string, number> });
      const x = m.get(k);
      const n = Math.round(ds.length * perDay(l) * 1000) / 1000;
      if (l.status === "pending") x.pending = Math.round((x.pending + n) * 1000) / 1000;
      else {
        x.total = Math.round((x.total + n) * 1000) / 1000;
        x.byType[l.leaveType.name] = Math.round(((x.byType[l.leaveType.name] || 0) + n) * 1000) / 1000;
      }
    }
    return Array.from(m.values()).sort((a, b) => b.total + b.pending - (a.total + a.pending));
  }, [leaves, mStart, mEnd]);

  const weeks: string[][] = [];
  for (let d = gridStart; !d.isAfter(gridEnd); d = d.add(1, "day")) {
    if (!weeks.length || weeks[weeks.length - 1].length === 7) weeks.push([]);
    weeks[weeks.length - 1].push(d.format("YYYY-MM-DD"));
  }
  const today = dayjs().format("YYYY-MM-DD");
  const MAX = 4;

  const chip = (l: any, d: string) => {
    const c = colorOf(l.leaveType.code);
    const pend = l.status === "pending";
    return (
      <Tooltip key={l.id + d} title={`${l.employee.displayName} · ${l.label}${pend ? ` · ${tr("รออนุมัติ")}` : ""}`}>
        <div
          onClick={(e) => { e.stopPropagation(); setOpen(l); }}
          style={{ cursor: "pointer", fontSize: 12, lineHeight: "18px", padding: "0 4px", marginTop: 2, borderRadius: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: pend ? c : "#fff", background: pend ? "#fff" : c, border: `1px ${pend ? "dashed" : "solid"} ${c}` }}
        >
          {who(l.employee)} · {l.leaveType.name}{part(l) ? ` ${part(l)}` : ""}
        </div>
      </Tooltip>
    );
  };

  const dayList = day ? byDate.get(day) || [] : [];
  return (
    <PageCard title={tr("ปฏิทินการลา")}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Button icon={<LeftOutlined />} onClick={() => setMonth(month.subtract(1, "month"))} />
        <Typography.Title level={4} style={{ margin: 0, minWidth: 170, textAlign: "center" }}>{tr(MONTH[month.month()])} {month.year() + 543}</Typography.Title>
        <Button icon={<RightOutlined />} onClick={() => setMonth(month.add(1, "month"))} />
        <Button onClick={() => setMonth(dayjs().startOf("month"))}>{tr("เดือนนี้")}</Button>
        <Select allowClear placeholder={tr("ทุกแผนก")} style={{ minWidth: 160 }} value={dept} onChange={setDept} options={(depts.data || []).filter((d) => d.active !== false).map((d) => ({ value: d.id, label: d.name }))} />
        <Input.Search allowClear placeholder={tr("ค้นหาชื่อ")} style={{ width: 160 }} onChange={(e) => setQ(e.target.value)} />
        <Space size={4}><Switch size="small" checked={pending} onChange={setPending} /><span>{tr("แสดงใบรออนุมัติ")}</span></Space>
      </Space>
      {!!allTypes.length && (
        <div style={{ marginBottom: 8 }}>
          <Checkbox.Group value={types} onChange={(v) => setTypes(v as string[])}>
            {allTypes.map((t) => (
              <Checkbox key={t.code} value={t.code}><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: colorOf(t.code), marginRight: 4 }} />{t.name}</Checkbox>
            ))}
          </Checkbox.Group>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ไม่เลือก = ทุกประเภท · กรอบประ = รออนุมัติ")}</Typography.Text>
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: 720, border: "1px solid #f0f0f0", borderRadius: 8, overflow: "hidden", opacity: cal.loading ? 0.5 : 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", background: "#fafafa" }}>
            {WD.map((w, i) => <div key={w} style={{ padding: "6px 8px", fontWeight: 600, color: i === 6 ? "#cf1322" : undefined }}>{tr(w)}</div>)}
          </div>
          {weeks.map((wk) => (
            <div key={wk[0]} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {wk.map((d, i) => {
                const inMonth = d >= mStart && d <= mEnd;
                const hol = holidays.get(d);
                const list = byDate.get(d) || [];
                return (
                  <div
                    key={d}
                    onClick={() => list.length && setDay(d)}
                    style={{ minHeight: 110, padding: 4, borderTop: "1px solid #f0f0f0", borderLeft: i ? "1px solid #f0f0f0" : undefined, background: hol ? "#e6fffb" : i === 6 ? "#fafafa" : "#fff", opacity: inMonth ? 1 : 0.45, cursor: list.length ? "pointer" : "default" }}
                  >
                    <Space size={4} style={{ width: "100%", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: d === today ? 700 : 400, color: d === today ? "#fff" : i === 6 ? "#cf1322" : undefined, background: d === today ? "#1677ff" : undefined, borderRadius: 10, padding: "0 6px" }}>{dayjs(d).date()}</span>
                      {!!list.length && <Typography.Text type="secondary" style={{ fontSize: 11 }}>{list.length} {tr("คน")}</Typography.Text>}
                    </Space>
                    {hol && <div style={{ fontSize: 11, color: "#08979c", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>🏖 {hol}</div>}
                    {list.slice(0, MAX).map((l) => chip(l, d))}
                    {list.length > MAX && <Typography.Link style={{ fontSize: 12 }}>+{list.length - MAX} {tr("คน")}</Typography.Link>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {!cal.loading && !leaves.length && <Alert style={{ marginTop: 12 }} type="info" showIcon message={tr("เดือนนี้ไม่มีใบลา")} />}

      <Card size="small" title={`${tr("สรุปวันลา")} ${tr(MONTH[month.month()])} ${month.year() + 543}`} style={{ marginTop: 16 }}>
        <Table scroll={{ x: "max-content" }} size="small" rowKey={(r) => r.employee.id} dataSource={summary} pagination={false} columns={[
          { title: tr("พนักงาน"), render: (_: any, r: any) => <Space direction="vertical" size={0}><span>{who(r.employee)}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.employee.department || ""}</Typography.Text></Space> },
          { title: tr("ลา (อนุมัติ)"), render: (_: any, r: any) => <Space wrap size={4}>{Object.entries(r.byType).map(([k, v]) => <Tag key={k}>{k} {fmtDays(v as number)}</Tag>)}</Space> },
          { title: tr("รวม (วัน)"), dataIndex: "total", render: (v: number) => (v ? fmtDays(v) : "") },
          { title: tr("รออนุมัติ (วัน)"), dataIndex: "pending", render: (v: number) => (v ? <Tag color="gold">{fmtDays(v)}</Tag> : "") },
        ]} />
      </Card>

      <Drawer open={!!day} onClose={() => setDay(null)} title={day ? `${tr("ลาวันที่")} ${thDate(day)}${holidays.get(day) ? ` · ${holidays.get(day)}` : ""}` : ""} width={520}>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" dataSource={dayList} pagination={false} onRow={(l) => ({ onClick: () => setOpen(l), style: { cursor: "pointer" } })} columns={[
          { title: tr("พนักงาน"), render: (_: any, l: any) => <Space direction="vertical" size={0}><span>{l.employee.displayName}{l.employee.nickname ? ` (${l.employee.nickname})` : ""}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.employee.department || ""}</Typography.Text></Space> },
          { title: tr("ประเภท"), render: (_: any, l: any) => <Tag color={colorOf(l.leaveType.code)}>{l.leaveType.name}{part(l) ? ` ${part(l)}` : ""}</Tag> },
          { title: tr("สถานะ"), dataIndex: "status", render: (v: string) => <Tag color={STATUS[v]?.[1]}>{tr(STATUS[v]?.[0] || v)}</Tag> },
        ]} />
      </Drawer>

      <Modal open={!!open} onCancel={() => setOpen(null)} footer={null} title={open ? `${open.employee.displayName} · ${open.label}` : ""} width={560}>
        {open && (
          <>
            <Descriptions size="small" column={1} bordered items={[
              { key: "e", label: tr("พนักงาน"), children: `${open.employee.displayName}${open.employee.nickname ? ` (${open.employee.nickname})` : ""}` },
              { key: "d", label: tr("แผนก / ตำแหน่ง"), children: [open.employee.department, open.employee.position].filter(Boolean).join(" / ") || "-" },
              { key: "t", label: tr("ประเภท"), children: <Tag color={colorOf(open.leaveType.code)}>{open.leaveType.name}</Tag> },
              { key: "w", label: tr("วันที่"), children: `${open.startDate === open.endDate ? thDate(open.startDate) : `${thDate(open.startDate)} – ${thDate(open.endDate)}`}${part(open) ? ` (${part(open)})` : ""}` },
              { key: "n", label: tr("จำนวน"), children: `${fmtDays(open.days)} ${tr("วัน")}` },
              { key: "s", label: tr("สถานะ"), children: <Space><Tag color={STATUS[open.status]?.[1]}>{tr(STATUS[open.status]?.[0] || open.status)}</Tag>{open.status === "pending" && <Typography.Text type="secondary">{tr("รอ")} {open.currentApprover || tr("ผู้จัดการการลา")}</Typography.Text>}</Space> },
              ...(open.requestedBy && open.requestedBy !== open.employee.username ? [{ key: "b", label: tr("ยื่นแทนโดย"), children: open.requestedBy }] : []),
              ...(open.reason !== null ? [{ key: "r", label: tr("เหตุผล"), children: open.reason }] : []),
            ]} />
            {!!open.actions?.length && (
              <Timeline style={{ marginTop: 16 }} items={open.actions.map((x: any) => ({ color: ACTION_COLOR[x.action] || "gray", children: <>{dayjs(x.at).format("DD/MM/YYYY HH:mm")} · {tr(ACTION[x.action] || x.action)} {tr("โดย")} {x.actor}{x.note ? ` — ${x.note}` : ""}</> }))} />
            )}
          </>
        )}
      </Modal>
    </PageCard>
  );
}
