"use client";
// ลูกค้ารออนุมัติ (VAL-0014 C-04 / C-06) — ลูกค้าสมัครใหม่ทาง ecommerce + คำขอแก้ข้อมูลโดยลูกค้า ต้องให้ admin ยืนยันก่อน
// คำขอแก้: เลือกอนุมัติทีละช่องได้ · ไม่อนุมัติต้องมีเหตุผล · ทุกการตัดสินลง log ค่าเดิม → ใหม่
// + สถานะส่งลูกค้ากลับระบบเดิม (core) — ข้อมูลหลักเป็นต้นฉบับลูกค้า
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Collapse, Descriptions, Image, Input, Modal, Segmented, Select, Space, Statistic, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { useRefs } from "@/app/lib/pif/master";

const STATUS: Record<string, [string, string]> = { pending: [tr("รอ"), "gold"], approved: [tr("อนุมัติ"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"], superseded: [tr("มีคำขอใหม่แทน"), "default"] };
const KIND: Record<string, string> = { signup: tr("สมัครใหม่"), update: tr("ขอแก้ข้อมูล") };
const isImg = (f: string) => f === "businessLicense" || f === "storefrontPhoto";
const show = (f: string, v: any) => (v === null || v === undefined || v === "" ? <Typography.Text type="secondary">-</Typography.Text> : isImg(f) ? <Image src={String(v)} width={80} alt={f} /> : f === "kind" ? tr(v === "org" ? tr("ร้าน/นิติบุคคล") : tr("บุคคล")) : String(v));

function CoreSyncCard() {
  const api = usePif();
  const st = useLoad<any>(() => (api.ready ? api.master.get("/customer-core-sync") : null), [api]);
  const [preview, setPreview] = useState<any>(null);
  const [link, setLink] = useState<any>(null);
  const [busy, setBusy] = useState("");
  const doPreview = async () => {
    setBusy("p");
    const r = await run(api.master.post("/customer-core-sync/preview", { limit: 100 }));
    setBusy("");
    if (r) setPreview(r);
  };
  const doLink = async (apply: boolean) => {
    setBusy("l");
    const r = await run(api.master.post("/customer-core-sync/link", { apply }), apply ? tr("ผูกแล้ว") : undefined);
    setBusy("");
    if (r) { setLink(r); if (apply) st.reload(); }
  };
  const retry = async (all: boolean) => {
    if (all && !(await new Promise((ok) => Modal.confirm({ title: tr("ส่งลูกค้าทุกรายไประบบเดิมใหม่?"), content: tr("ตาราง customer ของระบบเดิมจะถูกแก้ให้ตรงกับข้อมูลหลัก (ไม่แตะ username/รหัสผ่าน/เหรียญ) — ผูกลูกค้าและลองดูตัวอย่างก่อน"), onOk: () => ok(true), onCancel: () => ok(false) })))) return;
    (await run(api.master.post("/customer-core-sync/retry", { all }), tr("เข้าคิวแล้ว"))) && st.reload();
  };
  const s = st.data;
  return (
    <PageCard title={tr("ส่งลูกค้ากลับระบบเดิม (core)")}>
      {s && !s.enabled && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ยังไม่เปิดส่งจริง (CUSTOMER_CORE_SYNC_ENABLED) — แก้ลูกค้าในข้อมูลหลักจะเข้าคิวไว้ · ก่อนเปิด: ผูกลูกค้ากับระบบเดิม → ลองดูตัวอย่าง → ตรวจ")} />}
      <Space size={32} wrap>
        <Statistic title={tr("รอส่ง")} value={s?.pending ?? "-"} loading={st.loading} />
        <Statistic title={tr("ส่งไม่สำเร็จ")} value={s?.failing ?? "-"} valueStyle={s?.failing ? { color: "#cf1322" } : undefined} loading={st.loading} />
        <Statistic title={tr("ยังไม่ผูกกับระบบเดิม")} value={s?.unlinked ?? "-"} loading={st.loading} />
        <Space wrap>
          <Button onClick={st.reload}>{tr("รีเฟรช")}</Button>
          <Button loading={busy === "l"} onClick={() => doLink(false)}>{tr("ตรวจการผูก (ไม่เขียน)")}</Button>
          <Button loading={busy === "p"} onClick={doPreview}>{tr("ลองดูตัวอย่าง 100 ราย (ไม่เขียน)")}</Button>
          {!!s?.failing && <Button onClick={() => retry(false)}>{tr("ลองส่งที่ผิดใหม่")}</Button>}
          <Button danger onClick={() => retry(true)}>{tr("ส่งทุกรายใหม่")}</Button>
        </Space>
      </Space>
      {!!s?.errors?.length && (
        <Table scroll={{ x: "max-content" }} size="small" rowKey="customerId" style={{ marginTop: 12 }} pagination={false} dataSource={s.errors}
          columns={[
            { title: tr("ลูกค้า"), render: (_, r: any) => <Link href={`/page/master/customers/${r.customerId}`}>{r.code} · {r.displayName}</Link> },
            { title: tr("ครั้ง"), dataIndex: "attempts", width: 60 },
            { title: tr("ข้อผิดพลาด"), dataIndex: "lastError" },
            { title: tr("แก้เมื่อ"), render: (_, r: any) => dateTime(r.queuedAt), width: 150 },
          ]} />
      )}
      {link && (
        <Alert style={{ marginTop: 12 }} type={link.ambiguous.length ? "warning" : "success"} showIcon
          message={tr("ระบบเดิม {0} แถว · ผูกได้ {1} ราย · ซ้ำหลายแถว {2} · ไม่มีในระบบเดิม (จะสร้างใหม่ตอนส่ง) {3} · มีในระบบเดิมแต่ไม่มีในข้อมูลหลัก {4}", link.coreRows, link.linked, link.ambiguous.length, link.notInCore, link.coreOnly.length)}
          description={!link.applied && link.linked > 0 && <Button size="small" type="primary" loading={busy === "l"} onClick={() => doLink(true)}>{tr("ผูก {0} ราย", link.linked)}</Button>} />
      )}
      {preview && (
        <div style={{ marginTop: 12 }}>
          <Typography.Text>{tr("ตรวจ {0} ราย · ไม่เปลี่ยน {1} · จะเปลี่ยน {2} · สร้างใหม่ {3} · ส่งไม่ได้ {4}", preview.checked, preview.unchanged, preview.changed, preview.created, preview.failed)}</Typography.Text>
          <div style={{ margin: "6px 0" }}>{Object.entries(preview.counts).map(([k, n]) => <Tag key={k}>{k} {String(n)}</Tag>)}</div>
          <Collapse size="small" items={[{ key: "s", label: tr("ตัวอย่าง ({0})", preview.samples.length), children: (
            <Table scroll={{ x: "max-content" }} size="small" rowKey="code" pagination={false} dataSource={preview.samples}
              columns={[
                { title: tr("ลูกค้า"), width: 260, render: (_, r: any) => `${r.code} (${r.legacyCode || "-"}) ${r.displayName}` },
                { title: tr("สิ่งที่จะเปลี่ยนในระบบเดิม"), render: (_, r: any) => r.error ? <Typography.Text type="danger">{r.error}</Typography.Text> : r.changes.map((c: string, i: number) => <div key={i}>{c}</div>) },
              ]} />
          ) }]} />
        </div>
      )}
    </PageCard>
  );
}

function Decide({ req, onDone }: { req: any; onDone: () => void }) {
  const api = usePif();
  const refs = useRefs(["customer-type", "price-level"]);
  const asked: string[] = (req.diff || []).map((d: any) => d.field);
  const [fields, setFields] = useState<string[]>(asked);
  const [type, setType] = useState<string | undefined>(req.customer.customerType);
  const [level, setLevel] = useState<string | undefined>(req.customer.priceLevel);
  const [rep, setRep] = useState<string>(req.customer.salesRepUser || "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setFields(asked), [req.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = req.status === "pending";
  const approve = async () => {
    setBusy(true);
    const body = req.kind === "signup" ? { customerType: type, priceLevel: level, salesRepUser: rep || null } : { fields };
    const ok = await run(api.master.post(`/customer-requests/${req.id}/approve`, body), tr("อนุมัติแล้ว"));
    setBusy(false);
    if (ok) onDone();
  };
  const reject = async () => {
    if (!reason.trim()) return Modal.warning({ title: tr("ต้องระบุเหตุผลที่ไม่อนุมัติ") });
    setBusy(true);
    const ok = await run(api.master.post(`/customer-requests/${req.id}/reject`, { reason }), tr("บันทึกแล้ว"));
    setBusy(false);
    if (ok) onDone();
  };
  const opts = (k: string) => ((refs[k] || []) as any[]).filter((x) => x.active !== false).map((x) => ({ value: x.code, label: `${x.code} · ${x.name || x.code}` }));
  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      {!!req.duplicates?.length && (
        <Alert type="warning" showIcon message={tr("อาจเป็นลูกค้าเดิม (เบอร์/เลขภาษีตรงกัน)")}
          description={req.duplicates.map((d: any) => <div key={d.id + d.match}><Link href={`/page/master/customers/${d.id}`} target="_blank">{d.code} · {d.displayName}</Link> <Tag>{d.match === "phone" ? tr("เบอร์") : tr("เลขภาษี")}</Tag></div>)} />
      )}
      <Table scroll={{ x: "max-content" }} size="small" rowKey="field" pagination={false} dataSource={req.diff}
        rowSelection={req.kind === "update" && pending ? { selectedRowKeys: fields, onChange: (k) => setFields(k as string[]) } : undefined}
        columns={[
          { title: tr("ช่อง"), dataIndex: "label", width: 170 },
          ...(req.kind === "update" ? [{ title: tr("ค่าปัจจุบัน"), render: (_: any, d: any) => show(d.field, req.current[d.field]) }] : []),
          { title: req.kind === "update" ? tr("ค่าที่ลูกค้าขอ") : tr("ข้อมูลที่กรอก"), render: (_: any, d: any) => show(d.field, d.to) },
        ]} />
      {pending && req.kind === "signup" && (
        <Space wrap>
          <span>{tr("ประเภท")}</span><Select style={{ width: 220 }} value={type} onChange={setType} options={opts("customer-type")} />
          <span>{tr("ระดับราคา")}</span><Select style={{ width: 160 }} value={level} onChange={setLevel} options={opts("price-level")} />
          <span>{tr("เซลล์ดูแล")}</span><Input style={{ width: 140 }} value={rep} onChange={(e) => setRep(e.target.value)} placeholder="username" />
        </Space>
      )}
      {pending ? (
        <Space wrap>
          <Button type="primary" loading={busy} disabled={req.kind === "update" && !fields.length} onClick={approve}>
            {req.kind === "signup" ? tr("อนุมัติ") : tr("อนุมัติ {0} ช่องที่เลือก", fields.length)}
          </Button>
          <Input style={{ width: 280 }} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("เหตุผลที่ไม่อนุมัติ")} />
          <Button danger loading={busy} onClick={reject}>{tr("ไม่อนุมัติ")}</Button>
        </Space>
      ) : (
        <Typography.Text type="secondary">
          {tr("ตัดสินโดย {0} เมื่อ {1}", req.decidedBy || "-", dateTime(req.decidedAt))}{req.reason ? ` · ${req.reason}` : ""}
          {req.decision?.notApproved?.length ? ` · ${tr("ไม่อนุมัติช่อง")}: ${req.decision.notApproved.join(", ")}` : ""}
        </Typography.Text>
      )}
    </Space>
  );
}

export default function CustomerRequestsPage() {
  const api = usePif();
  const { can } = usePerms("master");
  const [status, setStatus] = useState("pending");
  const list = useLoad<any>(() => (api.ready ? api.master.get(`/customer-requests?status=${status}`) : null), [api, status]);
  const rows: any[] = list.data?.rows || [];
  const pend = list.data?.pending || {};
  return (
    <Space direction="vertical" style={{ width: "100%" }} size={16}>
      <PageCard title={tr("ลูกค้ารออนุมัติ (จาก ecommerce)")}
        extra={<Segmented value={status} onChange={(v) => setStatus(String(v))} options={[
          { value: "pending", label: tr("รออนุมัติ ({0})", (pend.signup || 0) + (pend.update || 0)) },
          { value: "approved", label: tr("อนุมัติแล้ว") }, { value: "rejected", label: tr("ไม่อนุมัติ") }, { value: "all", label: tr("ทั้งหมด") },
        ]} />}>
        {!can("customer.approve") && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ต้องมีสิทธิ์ \"อนุมัติลูกค้าสมัครใหม่ / คำขอแก้ข้อมูล\" (customer.approve)")} />}
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={list.loading} dataSource={rows} pagination={{ pageSize: 30 }}
          expandable={{ expandedRowRender: (r: any) => <Decide req={r} onDone={list.reload} />, expandRowByClick: true }}
          columns={[
            { title: tr("เมื่อ"), width: 150, render: (_, r: any) => dateTime(r.createdAt) },
            { title: tr("เรื่อง"), width: 120, render: (_, r: any) => <Tag color={r.kind === "signup" ? "blue" : "purple"}>{tr(KIND[r.kind] || r.kind)}</Tag> },
            { title: tr("ลูกค้า"), render: (_, r: any) => <Link href={`/page/master/customers/${r.customer.id}`} onClick={(e) => e.stopPropagation()}>{r.customer.code} · {r.customer.displayName}</Link> },
            { title: tr("บัญชีเว็บ"), width: 140, render: (_, r: any) => r.customer.username || "-" },
            { title: tr("ช่องที่ขอ"), render: (_, r: any) => r.kind === "update" ? (r.diff || []).map((d: any) => <Tag key={d.field}>{d.label}</Tag>) : `${(r.diff || []).length} ${tr("ช่อง")}` },
            { title: tr("อาจซ้ำ"), width: 80, render: (_, r: any) => (r.duplicates?.length ? <Tag color="orange">{r.duplicates.length}</Tag> : null) },
            { title: tr("สถานะ"), width: 120, render: (_, r: any) => <Tag color={STATUS[r.status]?.[1]}>{tr(STATUS[r.status]?.[0] || r.status)}</Tag> },
          ]} />
      </PageCard>
      {can("customer.manage") && <CoreSyncCard />}
      <Descriptions size="small" column={1} items={[
          { key: "a", label: tr("ช่องรับจาก ecommerce"), children: "POST /svc/master/ext/customers/signup · /ext/customers/:coreCusId/update-request · /ext/customers/:coreCusId/coin (x-api-key)" },
          { key: "b", label: tr("ช่องให้ ecommerce ดึง"), children: "GET /svc/master/feed/customers?since=…" },
        ]} />
    </Space>
  );
}
