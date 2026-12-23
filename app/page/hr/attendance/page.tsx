"use client";
// การลงเวลาของทุกคน (สิทธิ์ hr.attendance.view): วันนี้/วันที่เลือก, ช่วงวันที่ (รายวัน หรือ สรุปต่อคน: สาย/ขาด/ลา — H-08), ส่งออก CSV, ลงแทน (hr.punch.proxy — H-03)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, DatePicker, Image, Modal, Segmented, Select, Space, Statistic, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useEffect, useRef, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { deviceKey, FaceCamera, FaceCameraRef, getPosition, hhmm, KIND_LABEL, SOURCE_LABEL, STATUS_COLOR, STATUS_LABEL } from "@/app/lib/pif/hr-ui";

export default function HrAttendance() {
  const api = usePif();
  const { can, loaded } = usePerms("hr");
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [dept, setDept] = useState<string | undefined>();
  const depts = useLoad<any[]>(() => (api.ready ? api.hr.get("/departments") : null), [api]);
  const q = dept ? `&departmentId=${dept}` : "";
  const day = useLoad<any>(() => (api.ready && !range ? api.hr.get(`/attendance/day?date=${date.format("YYYY-MM-DD")}${q}`) : null), [api, date, dept, range]);
  const [view, setView] = useState<"days" | "summary">("days");
  const rq = range ? `from=${range[0].format("YYYY-MM-DD")}&to=${range[1].format("YYYY-MM-DD")}${q}` : "";
  const list = useLoad<any[]>(() => (api.ready && range && view === "days" ? api.hr.get(`/attendance?${rq}`) : null), [api, rq, view]);
  const summary = useLoad<any>(() => (api.ready && range && view === "summary" ? api.hr.get(`/attendance/summary?${rq}`) : null), [api, rq, view]);
  const [proxy, setProxy] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);

  const showPhoto = async (id: string) => {
    const r = await run(api.hr.get(`/punches/${id}/photo`, { responseType: "blob" }));
    if (r) setPhoto(URL.createObjectURL(r as any));
  };
  const exportCsv = async () => {
    const [f, t] = range || [date, date];
    const r = await run(api.hr.get(`/attendance/export.csv?from=${f.format("YYYY-MM-DD")}&to=${t.format("YYYY-MM-DD")}${q}`, { responseType: "blob" }));
    if (!r) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r as any);
    a.download = `attendance-${f.format("YYYYMMDD")}-${t.format("YYYYMMDD")}.csv`;
    a.click();
  };

  if (loaded && !can("hr.attendance.view")) return <PageCard title={tr("การลงเวลา")}><Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์ดูการลงเวลาของทุกคน")} /></PageCard>;
  const rows = range ? list.data || [] : day.data?.rows || [];
  const tot = day.data?.totals;

  return (
    <PageCard
      title={tr("การลงเวลา")}
      extra={<Space wrap>{can("hr.punch.proxy") && <Button onClick={() => setProxy(true)}>{tr("ลงแทน")}</Button>}<Button onClick={exportCsv}>{tr("ส่งออก CSV")}</Button></Space>}
    >
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker value={date} format="DD/MM/YYYY" onChange={(d) => { if (d) { setDate(d); setRange(null); } }} allowClear={false} />
        <Typography.Text type="secondary">{tr("หรือช่วง")}</Typography.Text>
        <DatePicker.RangePicker value={range as any} format="DD/MM/YYYY" onChange={(v) => setRange(v && v[0] && v[1] ? [v[0], v[1]] : null)} />
        <Select allowClear placeholder={tr("ทุกแผนก")} style={{ minWidth: 160 }} value={dept} onChange={setDept} options={(depts.data || []).map((d) => ({ value: d.id, label: d.name }))} />
        {range && <Segmented value={view} onChange={(v) => setView(v as any)} options={[{ value: "days", label: tr("รายวัน") }, { value: "summary", label: tr("สรุปต่อคน") }]} />}
      </Space>
      {!range && day.data?.holiday && <Alert style={{ marginBottom: 12 }} type="info" showIcon message={`${tr("วันหยุดบริษัท")}: ${day.data.holiday}`} />}
      {!range && tot && (
        <Space wrap size="large" style={{ marginBottom: 12 }}>
          <Statistic title={tr("พนักงาน")} value={tot.employees} />
          <Statistic title={tr("มา/กำลังทำงาน")} value={tot.present} />
          <Statistic title={tr("สาย")} value={tot.late} valueStyle={{ color: tot.late ? "#d46b08" : undefined }} />
          <Statistic title={tr("ยังไม่มา")} value={tot.notYet} />
          <Statistic title={tr("ขาด")} value={tot.absent} valueStyle={{ color: tot.absent ? "#cf1322" : undefined }} />
          <Statistic title={tr("ไม่ได้ลงออก")} value={tot.incomplete} />
          <Statistic title={tr("ลา")} value={tot.leave ?? 0} />
        </Space>
      )}
      {range && view === "summary" ? <Summary data={summary.data} loading={summary.loading} /> : <Table scroll={{ x: "max-content" }}
        size="small"
        rowKey={(r: any) => `${r.employee.id}:${r.date}`}
        loading={range ? list.loading : day.loading}
        dataSource={rows}
        pagination={{ pageSize: 50 }}
        columns={[
          ...(range ? [{ title: tr("วันที่"), dataIndex: "date", render: (d: string) => dayjs(d).format("DD/MM/YY") }] : []),
          { title: tr("พนักงาน"), render: (_: any, r: any) => <Space direction="vertical" size={0}><Typography.Text>{r.employee.nickname || r.employee.displayName}</Typography.Text><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.employee.department || ""}</Typography.Text></Space> },
          { title: tr("สถานะ"), dataIndex: "status", render: (s: string, r: any) => <Space size={4}><Tag color={STATUS_COLOR[s]}>{tr(STATUS_LABEL[s])}</Tag>{r.lateMinutes > 0 && (s === "late" ? <Typography.Text type="warning">{r.lateMinutes} {tr("นาที")}</Typography.Text> : <Tag color="orange">{tr("สาย")} {r.lateMinutes} {tr("นาที")}</Tag>)}{(r.leaves || []).map((x: string) => <Tag key={x} color="purple">{x}</Tag>)}</Space> },
          { title: tr("เข้า"), dataIndex: "firstIn", render: hhmm },
          { title: tr("ออก"), dataIndex: "lastOut", render: hhmm },
          { title: tr("พัก (นาที)"), dataIndex: "breakMinutes", render: (v: number) => v || "" },
          {
            title: tr("รายการ"),
            render: (_: any, r: any) => (
              <Space wrap size={4}>
                {r.punches.map((p: any) => (
                  <Tag key={p.id} style={{ cursor: p.hasPhoto ? "pointer" : undefined }} onClick={() => p.hasPhoto && showPhoto(p.id)} title={[p.distanceM !== null ? tr("{0} ม.", p.distanceM) : "", p.source !== "self" ? `${tr(SOURCE_LABEL[p.source])} ${tr("โดย")} ${p.by}` : "", p.note || ""].filter(Boolean).join(" · ")}>
                    {tr(KIND_LABEL[p.kind])} {hhmm(p.at)}{p.source !== "self" ? ` (${tr(SOURCE_LABEL[p.source])})` : ""}{p.hasPhoto ? " 📷" : ""}
                  </Tag>
                ))}
              </Space>
            ),
          },
        ]}
      />}
      <Modal open={!!photo} footer={null} onCancel={() => setPhoto(null)} title={tr("รูปตอนลงเวลา")}>{photo && <Image src={photo} alt="punch" preview={false} />}</Modal>
      <ProxyModal open={proxy} onClose={() => setProxy(false)} onDone={() => (range ? (view === "days" ? list.reload() : summary.reload()) : day.reload())} />
    </PageCard>
  );
}

// สรุปต่อคนในช่วง — สายแยก "ไม่เกิน N นาที" / "เกิน" (ค่าตั้ง) ไว้คิดเบี้ยขยันช่วงเงินเดือน · วันลานับเฉพาะใบที่อนุมัติ
function Summary({ data, loading }: { data?: any; loading: boolean }) {
  const b = data?.lateBucketMinutes ?? 5;
  return (
    <Table scroll={{ x: "max-content" }} size="small" rowKey={(r: any) => r.employee.id} loading={loading} dataSource={data?.rows || []} pagination={{ pageSize: 50 }} columns={[
      { title: tr("พนักงาน"), render: (_: any, r: any) => <Space direction="vertical" size={0}><span>{r.employee.nickname || r.employee.displayName}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.employee.department || ""}</Typography.Text></Space> },
      { title: tr("วันทำงาน"), dataIndex: "workdays" },
      { title: tr("วันหยุดบริษัท"), dataIndex: "holidays", render: (v: number, r: any) => (v ? `${v}${r.holidayWorked ? ` (${tr("มาทำ")} ${r.holidayWorked})` : ""}` : "") },
      { title: tr("มา"), dataIndex: "present" },
      { title: tr("สาย (ครั้ง)"), dataIndex: "late", render: (v: number) => (v ? <Typography.Text type="warning">{v}</Typography.Text> : "") },
      { title: `${tr("สายไม่เกิน")} ${b} ${tr("นาที")}`, dataIndex: "lateWithin", render: (v: number) => v || "" },
      { title: `${tr("สายเกิน")} ${b} ${tr("นาที")}`, dataIndex: "lateOver", render: (v: number) => (v ? <Typography.Text type="danger">{v}</Typography.Text> : "") },
      { title: tr("สายรวม (นาที)"), dataIndex: "lateMinutes", render: (v: number) => v || "" },
      { title: tr("ขาด"), dataIndex: "absent", render: (v: number) => (v ? <Typography.Text type="danger">{v}</Typography.Text> : "") },
      { title: tr("ไม่ได้ลงออก"), dataIndex: "incomplete", render: (v: number) => v || "" },
      { title: tr("ลา (วัน)"), render: (_: any, r: any) => <Space wrap size={4}>{Object.entries(r.leaveByType).map(([k, v]) => <Tag key={k} color="purple">{k} {String(v)}</Tag>)}{r.pendingLeaves > 0 && <Tag color="magenta">{tr("รออนุมัติ")} {r.pendingLeaves} {tr("ใบ")}</Tag>}</Space> },
    ]} />
  );
}

// ลงแทน: ผู้มีสิทธิ์ใช้มือถือของตัวเอง (ต้องผูกแล้ว) ถ่ายรูปพนักงานคนนั้น ที่จุดลงเวลา
function ProxyModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const emps = useLoad<any[]>(() => (api.ready && open ? api.hr.get("/employees?status=active") : null), [api, open]);
  const [emp, setEmp] = useState<string>();
  const [kind, setKind] = useState("in");
  const [busy, setBusy] = useState(false);
  const cam = useRef<FaceCameraRef>(null);
  useEffect(() => { if (!open) { setEmp(undefined); setKind("in"); } }, [open]);
  const submit = async () => {
    const photo = cam.current?.capture();
    if (!emp || !photo) return Modal.error({ title: tr(!emp ? tr("เลือกพนักงาน") : tr("ยังไม่ได้ภาพจากกล้อง")) });
    setBusy(true);
    try {
      const p = await getPosition();
      const r = await run(api.hr.post("/punch/proxy", { employeeId: emp, kind, lat: p.lat, lng: p.lng, accuracy: p.accuracy, deviceKey: deviceKey(), photo }), tr("ลงแทนแล้ว"));
      if (r) { onDone(); onClose(); }
    } catch (e: any) {
      Modal.error({ title: tr("หาตำแหน่งไม่ได้"), content: e.message });
    }
    setBusy(false);
  };
  return (
    <Modal open={open} title={tr("ลงเวลาแทน (พนักงานมาถึงแล้ว)")} onCancel={onClose} onOk={submit} okText={tr("บันทึก")} confirmLoading={busy} destroyOnClose>
      <Space direction="vertical" style={{ width: "100%" }}>
        <Alert type="info" showIcon message={tr("ใช้มือถือของคุณที่ผูกไว้ ต้องอยู่ที่จุดลงเวลา และถ่ายรูปหน้าพนักงานคนนั้น — บันทึกว่าคุณเป็นคนลงแทน")} />
        <Select showSearch optionFilterProp="label" placeholder={tr("พนักงาน")} style={{ width: "100%" }} value={emp} onChange={setEmp} options={(emps.data || []).map((e) => ({ value: e.id, label: `${e.displayName}${e.nickname ? ` (${e.nickname})` : ""}` }))} />
        <Select style={{ width: "100%" }} value={kind} onChange={setKind} options={Object.entries(KIND_LABEL).map(([value, l]) => ({ value, label: tr(l) }))} />
        {open && <FaceCamera ref={cam} height={220} />}
      </Space>
    </Modal>
  );
}
