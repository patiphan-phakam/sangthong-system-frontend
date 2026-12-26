"use client";
// ดีลและเงื่อนไขการค้า (spec 3.8): ดีลรายสินค้า · ดีลจากผู้แทน (ร้านตรวจก่อนใช้) · rebate
import { tr } from "@/app/lib/pif/i18n";
import { CopyOutlined, EditOutlined, LinkOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Badge, Button, Card, DatePicker, Empty, Form, Input, InputNumber, message, Modal, Progress, Radio, Select, Space, Switch, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { copyText } from "@/app/lib/pif/clipboard";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dealBody, dealForm, DealFormFields, dealText } from "@/app/lib/pif/deal-form";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { AttachmentBox, AttachmentList, FilePicker, FileTags } from "@/app/lib/pif/attachments";
import { ProductPicker, SupplierSelect, useProductNames, useSuppliers } from "@/app/lib/pif/pickers";

const ACTION: Record<string, string> = { add: tr("เสนอดีลใหม่"), edit: tr("ขอแก้ดีล"), remove: tr("ขอยกเลิกดีล") };

export default function DealsPage() {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const canEdit = can("deal.edit");
  const canLink = can("replink.manage");
  const canDecide = can("proposal.decide");
  const { list: suppliers, byId } = useSuppliers();
  const [supplierId, setSupplierId] = useState<string>();
  const [proId, setProId] = useState<string>();
  const deals = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/deals", { params: { all: 1, supplierId, proId } }) : null), [api, supplierId, proId]);
  const subs = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/deal-submissions", { params: { status: "all" } }) : null), [api]);
  const rebates = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/rebates") : null), [api]);
  const proposals = useLoad<any[]>(() => (api.ready && canDecide ? api.purchasing.get("/proposals") : null), [api, canDecide]);
  const pendingProposals = (proposals.data || []).filter((p) => p.status === "pending");
  const [linkKind, setLinkKind] = useState<"deals" | "stock">("deals");
  const [linkHours, setLinkHours] = useState<number | null>(null);
  const [rbFiles, setRbFiles] = useState<{ id: string; mime: string; name: string }[]>([]);
  const names = useProductNames([
    ...(deals.data || []).flatMap((d) => [d.proId, ...d.frees.map((f: any) => f.proId)]),
    ...(subs.data || []).map((s) => s.proId),
    ...(proposals.data || []).flatMap((p) => (Array.isArray(p.proIds) ? p.proIds : [])),
    ...(proId ? [proId] : []),
  ]);

  const [editing, setEditing] = useState<{ proId: string; deal?: any } | null>(null);
  const [form] = Form.useForm();
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkRep, setLinkRep] = useState<string>();
  const [linkUrl, setLinkUrl] = useState<string>();
  const [rbOpen, setRbOpen] = useState(false);
  const [rbForm] = Form.useForm();

  const grouped = useMemo(() => {
    const m = new Map<string, any[]>();
    (deals.data || []).forEach((d) => m.set(d.proId, [...(m.get(d.proId) || []), d]));
    if (proId && !m.has(proId)) m.set(proId, []);
    return Array.from(m.entries()).map(([p, list]) => ({ proId: p, list }));
  }, [deals.data, proId]);
  const pending = (subs.data || []).filter((s) => s.status === "pending");
  const allReps = suppliers.flatMap((s) => s.departments.flatMap((d) => d.reps.map((r) => ({ ...r, label: `${s.name} · ${d.name} · ${r.name}` }))));

  const openEdit = (p: string, deal?: any) => {
    setEditing({ proId: p, deal });
    form.resetFields();
    form.setFieldsValue(dealForm(deal?.def));
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !editing) return;
    const body = { ...dealBody(v), proId: editing.proId };
    const r = editing.deal ? await run(api.purchasing.put(`/deals/${editing.deal.id}`, body), tr("บันทึกดีลแล้ว")) : await run(api.purchasing.post("/deals", body), tr("เพิ่มดีลแล้ว"));
    if (r) {
      setEditing(null);
      deals.reload();
    }
  };
  const decide = (s: any, ok: boolean) => {
    if (ok) return run(api.purchasing.post(`/deal-submissions/${s.id}/approve`), tr("ใช้ดีลนี้แล้ว")).then((r) => r && (subs.reload(), deals.reload()));
    let reason = "";
    Modal.confirm({
      title: tr("ไม่รับดีลนี้"),
      content: <Input.TextArea rows={3} placeholder={tr("เหตุผล (บังคับ — ผู้แทนเห็น)")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ไม่รับ"),
      okButtonProps: { danger: true },
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        if (!reason.trim()) throw new Error(tr("ใส่เหตุผล"));
        (await run(api.purchasing.post(`/deal-submissions/${s.id}/reject`, { reason: reason.trim() }), tr("บันทึกแล้ว"))) && subs.reload();
      },
    });
  };
  const rejectProposal = (r: any) => {
    let reason = "";
    Modal.confirm({
      title: tr("ไม่รับข้อเสนอนี้"),
      content: <Input.TextArea rows={3} placeholder={tr("เหตุผล (บังคับ — ผู้แทนเห็น)")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ไม่รับ"),
      okButtonProps: { danger: true },
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        if (!reason.trim()) throw new Error(tr("ใส่เหตุผล"));
        (await run(api.purchasing.post(`/proposals/${r.id}/decide`, { action: "reject", reason: reason.trim() }), tr("บันทึกแล้ว"))) && proposals.reload();
      },
    });
  };
  const makeLink = async () => {
    const r = await run<any>(api.purchasing.post("/rep-links", { repId: linkRep, purpose: linkKind, ...(linkKind === "stock" && linkHours ? { hours: linkHours } : {}) }), tr("ออกลิงก์แล้ว"));
    if (r) setLinkUrl(`${window.location.origin}${r.path}`);
  };
  const saveRebate = async () => {
    const v = await rbForm.validateFields().catch(() => null);
    if (!v) return;
    const body = { supplierId: v.supplierId, target: v.target, pct: v.pct, note: v.note, fromDate: dayjs(v.range[0]).format("YYYY-MM-DD"), toDate: dayjs(v.range[1]).format("YYYY-MM-DD"), photos: rbFiles.map((f) => ({ fileId: f.id, kind: "rebate" })) };
    if (await run(api.purchasing.post("/rebates", body), tr("ตั้ง rebate แล้ว"))) {
      setRbOpen(false);
      setRbFiles([]);
      rebates.reload();
    }
  };

  return (
    <div>
      <PageCard
        title={tr("ดีลและเงื่อนไขการค้า")}
        extra={canLink && <Button icon={<LinkOutlined />} onClick={() => { setLinkUrl(undefined); setLinkOpen(true); }}>{tr("ลิงก์ให้ผู้แทน (กรอกดีล / ดูสต๊อก)")}</Button>}
      >
        <Space wrap>
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={(v) => { setSupplierId(v); setProId(undefined); }} style={{ width: 300 }} />
          <ProductPicker value={proId} onChange={(v) => { setProId(v); setSupplierId(undefined); }} style={{ width: 360 }} placeholder={tr("หรือค้นสินค้า (เพิ่มดีลให้สินค้าที่ยังไม่มี)")} />
          {(proId || supplierId) && <a onClick={() => { setProId(undefined); setSupplierId(undefined); }}>{tr("ล้าง")}</a>}
        </Space>
      </PageCard>
      <Card>
        <Tabs
          items={[
            {
              key: "deals",
              label: tr("ดีลรายสินค้า ({0})", deals.data?.length ?? 0),
              children: !grouped.length ? (
                <Empty description={tr("ยังไม่มีดีล — ค้นสินค้าด้านบนเพื่อเพิ่มดีล")} />
              ) : (
                <Table scroll={{ x: "max-content" }}
                  rowKey="proId"
                  loading={deals.loading}
                  dataSource={grouped}
                  pagination={{ pageSize: 20 }}
                  columns={[
                    { title: tr("สินค้า"), width: 260, render: (_, g: any) => <><div>{names[g.proId] || g.proId}</div><Typography.Text type="secondary">{g.proId}</Typography.Text></> },
                    {
                      title: tr("ดีล"),
                      render: (_, g: any) =>
                        g.list.length ? (
                          g.list.map((d: any) => (
                            <div key={d.id} style={{ marginBottom: 4, opacity: d.active ? 1 : 0.5 }}>
                              <Tag color={d.source === "rep" ? "purple" : "green"}>{d.name}</Tag>
                              {dealText({ ...d.def, owner: d.proId }, names)}
                              {d.source === "rep" && <Typography.Text type="secondary">{" "}{tr("· จากผู้แทน อนุมัติโดย")}{" "}{d.approvedBy}</Typography.Text>}
                              {canEdit && (
                                <Space size={4} style={{ marginLeft: 8 }}>
                                  <Button size="small" type="link" icon={<EditOutlined />} onClick={() => openEdit(d.proId, d)} />
                                  <Switch size="small" checked={d.active} onChange={(on) => run(api.purchasing.post(`/deals/${d.id}/active`, { active: on }), on ? tr("เปิดใช้แล้ว") : tr("ปิดใช้แล้ว")).then((r) => r && deals.reload())} />
                                </Space>
                              )}
                            </div>
                          ))
                        ) : (
                          <Typography.Text type="secondary">{tr("ยังไม่มีดีล")}</Typography.Text>
                        ),
                    },
                    { title: "", width: 110, render: (_, g: any) => canEdit && <Button size="small" icon={<PlusOutlined />} onClick={() => openEdit(g.proId)}>{tr("เพิ่มดีล")}</Button> },
                  ]}
                />
              ),
            },
            {
              key: "subs",
              label: <Badge count={pending.length} offset={[12, -2]}>{tr("ดีลจากผู้แทน")}</Badge>,
              children: !subs.data?.length ? (
                <Empty description={tr("ยังไม่มีดีลที่ผู้แทนส่งมา")} />
              ) : (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  loading={subs.loading}
                  dataSource={subs.data}
                  columns={[
                    { title: tr("เมื่อ"), dataIndex: "createdAt", render: dateTime, width: 130 },
                    { title: tr("ผู้แทน"), render: (_, s: any) => s.rep ? <>{s.rep.name}<div style={{ fontSize: 12, color: "#888" }}>{s.rep.supplier} · {s.rep.department}</div></> : "-" },
                    { title: tr("สินค้า"), render: (_, s: any) => <>{names[s.proId] || s.proId}<div style={{ fontSize: 12, color: "#888" }}>{s.proId}</div></> },
                    { title: tr("ขอ"), dataIndex: "action", render: (v) => <Tag>{ACTION[v]}</Tag> },
                    {
                      title: tr("เดิม → ขอเป็น"),
                      render: (_, s: any) => (
                        <>
                          {s.current && <div><Typography.Text type="secondary">{tr("เดิม:")}{" "}</Typography.Text>{s.current.name} — {dealText({ ...s.current, owner: s.proId }, names)}</div>}
                          {s.payload && <div><Typography.Text strong>{tr("ขอเป็น:")}{" "}</Typography.Text>{s.payload.name} — {dealText({ ...s.payload, owner: s.proId }, names)}</div>}
                          {s.note && <div style={{ color: "#888" }}>“{s.note}”</div>}
                        </>
                      ),
                    },
                    {
                      title: "",
                      width: 190,
                      render: (_, s: any) =>
                        s.status === "pending" ? (
                          can("deal.submission") && (
                            <Space>
                              <Button size="small" type="primary" onClick={() => decide(s, true)}>{tr("ใช้ดีลนี้")}</Button>
                              <Button size="small" danger onClick={() => decide(s, false)}>{tr("ไม่รับ")}</Button>
                            </Space>
                          )
                        ) : (
                          <Typography.Text type="secondary">
                            {s.status === "approved" ? tr("ใช้แล้ว") : tr("ไม่รับ")} · {s.decidedBy}
                            {s.reason ? ` — ${s.reason}` : ""}
                          </Typography.Text>
                        ),
                    },
                  ]}
                />
              ),
            },
            {
              key: "proposals",
              label: <Badge count={pendingProposals.length} offset={[12, -2]}>{tr("โปร/กิมมิกจากผู้แทน")}</Badge>,
              children: (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  loading={proposals.loading}
                  dataSource={proposals.data || []}
                  pagination={{ pageSize: 10 }}
                  columns={[
                    { title: tr("เมื่อ"), dataIndex: "createdAt", render: (v) => day(v) },
                    { title: tr("ผู้แทน"), render: (_, r: any) => (r.rep ? <><div>{r.rep.name}</div><Typography.Text type="secondary">{r.rep.supplier} · {r.rep.department}</Typography.Text></> : "-") },
                    { title: tr("ประเภท"), dataIndex: "kindLabel" },
                    {
                      title: tr("ข้อเสนอ"),
                      render: (_, r: any) => (
                        <>
                          <b>{r.title}</b>
                          {r.poNo && <Tag style={{ marginLeft: 6 }}>{tr("ผ่าน")}{" "}{r.poNo}</Tag>}
                          {r.detail && <div style={{ whiteSpace: "pre-wrap" }}>{r.detail}</div>}
                          {(r.startDate || r.endDate) && <div style={{ color: "#888" }}>{tr("ช่วง")}{" "}{day(r.startDate)} – {day(r.endDate)}</div>}
                          {Array.isArray(r.proIds) && r.proIds.length > 0 && <div style={{ color: "#888" }}>{tr("สินค้า:")}{" "}{(r.proIds as string[]).map((p) => names[p] || p).join(", ")}</div>}
                        </>
                      ),
                    },
                    { title: tr("รูป/เอกสาร"), width: 200, render: (_, r: any) => <AttachmentList items={r.attachments} /> },
                    {
                      title: tr("ผล"),
                      width: 200,
                      render: (_, r: any) =>
                        r.status === "pending" ? (
                          canDecide ? (
                            <Space>
                              <Button size="small" type="primary" onClick={() => run(api.purchasing.post(`/proposals/${r.id}/decide`, { action: "accept" }), tr("รับไว้พิจารณาแล้ว")).then((x) => x && proposals.reload())}>{tr("รับไว้")}</Button>
                              <Button size="small" danger onClick={() => rejectProposal(r)}>{tr("ไม่รับ")}</Button>
                            </Space>
                          ) : <Tag color="orange">{tr("รอร้านตรวจ")}</Tag>
                        ) : (
                          <><Tag color={r.status === "approved" ? "green" : "red"}>{r.status === "approved" ? tr("รับไว้แล้ว") : tr("ไม่รับ")}</Tag>{r.reason && <div style={{ color: "#888" }}>{r.reason}</div>}<div style={{ color: "#aaa", fontSize: 12 }}>{r.decidedBy}</div></>
                        ),
                    },
                  ]}
                />
              ),
            },
            {
              key: "rebates",
              label: `Rebate (${rebates.data?.length ?? 0})`,
              children: (
                <>
                  {can("rebate.record") && <Button icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => { rbForm.resetFields(); setRbFiles([]); setRbOpen(true); }}>{tr("ตั้งเป้า rebate")}</Button>}
                  <Table scroll={{ x: "max-content" }}
                    rowKey="id"
                    loading={rebates.loading}
                    dataSource={rebates.data || []}
                    columns={[
                      { title: tr("ผู้ขาย"), render: (_, r: any) => byId[r.supplierId]?.name || "-" },
                      { title: tr("ช่วง"), render: (_, r: any) => `${day(r.fromDate)} – ${day(r.toDate)}` },
                      { title: tr("เป้ายอดซื้อ"), dataIndex: "target", align: "right", render: money },
                      { title: tr("% คืน"), dataIndex: "pct", align: "right" },
                      { title: tr("ซื้อแล้ว (ก่อน VAT)"), dataIndex: "bought", align: "right", render: money },
                      { title: "", width: 200, render: (_, r: any) => <Progress percent={Math.min(100, r.pctOfTarget)} format={() => `${r.pctOfTarget}%`} status={r.pctOfTarget >= 100 ? "success" : "active"} /> },
                      { title: tr("หมายเหตุ"), dataIndex: "note" },
                      { title: tr("รูป/เอกสาร"), width: 220, render: (_, r: any) => <AttachmentBox entityType="rebate" entityId={r.id} items={r.attachments} kind="rebate" canEdit={can("attachment.manage")} onChanged={rebates.reload} /> },
                    ]}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal title={`${editing?.deal ? tr("แก้ดีล") : tr("เพิ่มดีล")} · ${editing ? names[editing.proId] || editing.proId : ""}`} open={!!editing} width={860} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        {editing && (
          <Form form={form} layout="vertical">
            <DealFormFields form={form} proId={editing.proId} />
          </Form>
        )}
      </Modal>

      <Modal title={tr("ลิงก์ให้ผู้แทน (ไม่ต้อง login)")} open={linkOpen} onCancel={() => setLinkOpen(false)} footer={null} destroyOnClose>
        <Space direction="vertical" style={{ width: "100%" }}>
          <Radio.Group optionType="button" value={linkKind} onChange={(e) => { setLinkKind(e.target.value); setLinkUrl(undefined); }} options={[{ value: "deals", label: tr("กรอกดีล (30 วัน)") }, { value: "stock", label: tr("ดูสต๊อก/ยอดขาย (อายุสั้น)") }]} />
          {linkKind === "stock" && (
            <Space>
              <span>{tr("อายุลิงก์ (ชั่วโมง):")}</span>
              <InputNumber min={1} max={168} placeholder={tr("ค่าเริ่ม 3")} value={linkHours ?? undefined} onChange={(v) => setLinkHours(v)} />
              <span style={{ color: "#888" }}>{tr("ว่าง = ตามค่าตั้ง (ปกติ 3 ชั่วโมง)")}</span>
            </Space>
          )}
          <Select showSearch optionFilterProp="label" placeholder={tr("เลือกเซลล์")} value={linkRep} onChange={setLinkRep} style={{ width: "100%" }} options={allReps.map((r) => ({ value: r.id, label: r.label }))} />
          <Alert type="info" showIcon message={tr("ผู้แทนเห็นเฉพาะสินค้าที่ตั้งแผนกไว้ตรงกับแผนกของเซลล์คนนี้ (หน้าถึงจุดสั่งซื้อ → ตั้งค่าสินค้า)")} />
          <Button type="primary" disabled={!linkRep} onClick={makeLink}>{linkKind === "stock" ? tr("ออกลิงก์ดูสต๊อก (อายุ {0} ชั่วโมง)", linkHours || tr("ตามค่าตั้ง")) : tr("ออกลิงก์ (อายุ 30 วัน)")}</Button>
          {linkUrl && (
            <>
              <Input.TextArea value={linkUrl} autoSize readOnly />
              <Button icon={<CopyOutlined />} onClick={() => copyText(linkUrl).then(() => message.success(tr("คัดลอกแล้ว")))}>{tr("คัดลอกลิงก์")}</Button>
            </>
          )}
        </Space>
      </Modal>

      <Modal title={tr("ตั้งเป้า rebate")} open={rbOpen} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveRebate} onCancel={() => setRbOpen(false)} destroyOnClose>
        <Form form={rbForm} layout="vertical">
          <Form.Item name="supplierId" label={tr("ผู้ขาย")} rules={[{ required: true, message: tr("เลือกผู้ขาย") }]}>
            <SupplierSelect activeOnly={false} />
          </Form.Item>
          <Form.Item name="range" label={tr("ช่วง")} rules={[{ required: true, message: tr("เลือกช่วง") }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" />
          </Form.Item>
          <Space>
            <Form.Item name="target" label={tr("เป้ายอดซื้อ (บาท ก่อน VAT)")} rules={[{ required: true, message: tr("ใส่เป้า") }]}>
              <InputNumber min={0} style={{ width: 180 }} />
            </Form.Item>
            <Form.Item name="pct" label={tr("% คืน")} rules={[{ required: true, message: tr("ใส่ %") }]}>
              <InputNumber min={0} max={100} style={{ width: 100 }} />
            </Form.Item>
          </Space>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input /></Form.Item>
          <Form.Item label={tr("รูปถ่าย / เอกสารข้อตกลง rebate")}>
            <Space wrap>
              <FilePicker onUploaded={(f) => setRbFiles((x) => [...x, ...f])} />
              <FileTags files={rbFiles} />
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
