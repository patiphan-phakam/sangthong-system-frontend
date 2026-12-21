"use client";
// โต้ตอบเรื่อง PO ระหว่างร้านกับผู้แทน (spec 4.2): เทียบต้นฉบับ/รอบก่อน/ล่าสุด, ลำดับเหตุการณ์, กล่องข้อความ+รูป
// ใช้ชุดเดียวกันทั้งหน้าร้าน (login) และหน้าผู้แทน (ส่ง token มา)
import { repUrl } from "@/app/lib/pif/rep-api";
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { FilePdfOutlined, SendOutlined } from "@ant-design/icons";
import { Button, Image, Input, Space, Table, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import { ReactNode, useState } from "react";
import { AttachmentList, FilePicker, FileTags } from "./attachments";
import { dateTime, day, money, PO_STATUS, qty } from "./labels";

export const LINE_STATUS: Record<string, { label: string; color: string }> = {
  ok: { label: tr("ส่งได้"), color: "green" },
  partial: { label: tr("ส่งได้บางส่วน"), color: "gold" },
  wait: { label: tr("รอของเข้า"), color: "orange" },
  out: { label: tr("ไม่มีของ/ส่งไม่ได้"), color: "red" },
};
const PROPOSAL_KIND: Record<string, string> = { promotion: tr("โปรโมชั่น"), gimmick: tr("กิมมิกส่งเสริมการขาย"), other: tr("อื่น ๆ") };
const PROPOSAL_STATUS: Record<string, [string, string]> = { pending: [tr("รอร้านตรวจ"), "orange"], approved: [tr("ร้านรับไว้แล้ว"), "green"], rejected: [tr("ร้านไม่รับ"), "red"] };
export type UpFile = { id: string; mime: string; name: string };
type Names = Record<string, string>;

// แก้อะไรไปจากรอบก่อนบ้าง (วันส่งไม่นับ — ไม่ต้องมีเหตุผล) ตรงกับ needReasons ใน API
export const lineChanged = (a: any, b: any) =>
  !!a && !!b && ((a.status || "ok") !== (b.status || "ok") || (b.status !== "out" && (Number(a.qty) !== Number(b.qty) || Number(a.free || 0) !== Number(b.free || 0))) || Number(a.price) !== Number(b.price) || (a.subProId || null) !== (b.subProId || null));

// ---------- ตารางเทียบ ----------
const fmtCell = (x: any, names: Names) =>
  !x ? (
    <Typography.Text type="secondary">—</Typography.Text>
  ) : (
    <span>
      {x.status && x.status !== "ok" && <Tag color={LINE_STATUS[x.status]?.color}>{LINE_STATUS[x.status]?.label}</Tag>}
      {x.status !== "out" && <>{qty(x.qty)} {x.unitName} × {money(x.price)}{x.free ? tr(" +แถม {0}", qty(x.free)) : ""}</>}
      {x.eta ? tr(" · ส่ง {0}", dayjs(x.eta).format("DD/MM")) : ""}
      {x.subProId ? <div><Tag color="purple">{tr("ทดแทนด้วย")}{" "}{names[x.subProId] || x.subProId}</Tag></div> : null}
      {x.reason ? <div style={{ fontSize: 12 }}>{tr("เหตุผล:")}{" "}{x.reason}</div> : null}
      {x.note ? <div style={{ fontSize: 12, color: "#888" }}>{x.note}</div> : null}
    </span>
  );

export function CompareRounds({ rounds, names }: { rounds: any[]; names: Names }) {
  const first = rounds[0], last = rounds[rounds.length - 1], prev = rounds.length > 2 ? rounds[rounds.length - 2] : null;
  const keys = Array.from(new Set(rounds.flatMap((r) => (r.lines as any[]).map((l) => l.key)))) as string[];
  const find = (r: any, key: string) => r && (r.lines as any[]).find((l) => l.key === key);
  const sum = (r: any) => (r.lines as any[]).reduce((t, l) => t + (l.status === "out" || l.isFree ? 0 : Number(l.qty) * Number(l.price)), 0);
  const side = (r: any) => (r.by === "rep" ? tr("ผู้แทน") : tr("ร้าน"));
  const changed = (a: any, b: any) => !a !== !b || lineChanged(a, b) || (a?.eta || null) !== (b?.eta || null);
  const diff = sum(last) - sum(first);
  return (
    <>
      <Table
        rowKey="key"
        size="small"
        pagination={false}
        dataSource={keys.map((key) => ({ key }))}
        scroll={{ x: 760 }}
        columns={[
          { title: tr("สินค้า"), render: (_, { key: k }: any) => { const x = find(last, k) || find(first, k) || find(prev, k); return <>{names[x?.proId] || x?.proId}{" "}{x?.isNew ? <Tag color="blue">{tr("ผู้แทนเพิ่ม")}</Tag> : null}{x?.isFree ? <Tag>{tr("ของแถม")}</Tag> : null}</>; } },
          { title: tr("ต้นฉบับ (รอบ 1)"), render: (_, { key: k }: any) => fmtCell(find(first, k), names) },
          ...(prev ? [{ title: tr("รอบก่อน ({0})", prev.no), render: (_: any, { key: k }: any) => fmtCell(find(prev, k), names) }] : []),
          ...(rounds.length > 1
            ? [{
                title: tr("ล่าสุด (รอบ {0} · {1})", last.no, side(last)),
                onCell: ({ key: k }: any) => (changed(find(last, k), find(first, k)) ? { style: { background: "#fff7e6" } } : {}),
                render: (_: any, { key: k }: any) => fmtCell(find(last, k), names),
              }]
            : []),
        ]}
      />
      <Typography.Text type="secondary">
        {tr("ยอดต้นฉบับ {0}", money(sum(first)))}
        {rounds.length > 1 && <> → <b>{money(sum(last))}</b> ({diff > 0 ? "+" : ""}{money(diff)}) · {tr("ช่องสีส้ม = ต่างจากต้นฉบับ")}</>}
      </Typography.Text>
    </>
  );
}

// ---------- รูป/เอกสาร ----------
function Files({ files, token }: { files?: any[]; token?: string }) {
  if (!files?.length) return null;
  if (!token) return <div style={{ marginTop: 4 }}><AttachmentList items={files} size={72} /></div>;
  const url = (id: string) => repUrl("rep", token, `/files/${id}`);
  return (
    <div style={{ marginTop: 4 }}>
      <Image.PreviewGroup>
        <Space wrap>
          {files.map((f) =>
            f.mime === "application/pdf"
              ? <Button key={f.fileId} size="small" icon={<FilePdfOutlined />} href={url(f.fileId)} target="_blank">{f.name || tr("เอกสาร PDF")}</Button>
              : <Image key={f.fileId} src={url(f.fileId)} width={72} height={72} style={{ objectFit: "cover", borderRadius: 4 }} alt={f.name || ""} />)}
        </Space>
      </Image.PreviewGroup>
    </div>
  );
}

// ---------- ลำดับเหตุการณ์ ----------
const FIELD: Record<string, string> = { qty: tr("จำนวน"), free: tr("แถม"), price: tr("ราคา"), status: tr("สถานะ"), subProId: tr("ยาทดแทน"), eta: tr("วันส่ง") };

function Changes({ changes, names }: { changes: any[]; names: Names }) {
  const show = (f: string, v: any) =>
    v === null || v === undefined ? "—" : f === "price" ? money(v) : f === "qty" || f === "free" ? qty(v) : f === "status" ? LINE_STATUS[v]?.label || v : f === "eta" ? day(v) : names[v] || v;
  return (
    <ul style={{ margin: "4px 0 0", paddingInlineStart: 18 }}>
      {changes.map((c) => (
        <li key={c.key}>
          <b>{names[c.proId] || c.proId}</b>{" "}
          {c.kind === "added" && <Tag color="blue">{tr("เพิ่มรายการ")}</Tag>}
          {c.kind === "removed" && <Tag>{tr("เอาออก")}</Tag>}
          {c.fields.map((x: any, i: number) => (
            <span key={x.field}>{i ? " · " : ""}{FIELD[x.field]}{" "}{c.kind === "added" ? <b>{show(x.field, x.to)}</b> : <><del style={{ color: "#8c8c8c" }}>{show(x.field, x.from)}</del> → <b>{show(x.field, x.to)}</b></>}</span>
          ))}
          {c.reason && <div style={{ color: "#ad4e00" }}>{tr("เหตุผล:")}{" "}{c.reason}</div>}
        </li>
      ))}
    </ul>
  );
}

const COLOR: Record<string, string> = { round: "blue", message: "gray", follow_up: "orange", proposal: "purple", proposal_decided: "purple", shipment: "cyan", status: "green", line_closed: "red", created: "gray" };

function title(e: any): ReactNode {
  switch (e.type) {
    case "created": return tr("สร้าง PO");
    case "round": return e.no === 1 ? tr("ส่ง PO ให้ผู้แทน (ต้นฉบับ {0} รายการ)", e.lineCount) : e.changes.length ? tr("รอบ {0}: แก้ {1} รายการแล้วส่งกลับ", e.no, e.changes.length) : tr("รอบ {0}: รับตามนี้ ไม่แก้", e.no);
    case "message": return e.internal ? tr("บันทึกในร้าน") : tr("ส่งข้อความ");
    case "follow_up": return tr("ตาม PO");
    case "proposal": return tr("เสนอ{0}: {1}", PROPOSAL_KIND[e.kind] || e.kind, e.title);
    case "proposal_decided": return e.status === "approved" ? tr("รับข้อเสนอ: {0}", e.title) : tr("ไม่รับข้อเสนอ: {0}", e.title);
    case "shipment": return tr("แจ้งจัดส่ง บิล {0}", e.invoiceNo);
    case "line_closed": return tr("ปิดยอดค้างรายการ");
    default: return PO_STATUS[e.to]?.label || e.to;
  }
}

export function PoThread({ events, names, token, proposalActions }: { events?: any[]; names: Names; token?: string; proposalActions?: (e: any) => ReactNode }) {
  if (!events?.length) return null;
  return (
    <Timeline
      style={{ marginTop: 8 }}
      items={events.map((e, i) => ({
        key: i,
        color: e.type === "status" && e.to === "cancelled" ? "red" : COLOR[e.type],
        children: (
          <div>
            <Space size={6} wrap>
              <Typography.Text type="secondary">{dateTime(e.at)}</Typography.Text>
              <Tag color={e.by === "rep" ? "purple" : "blue"} style={{ margin: 0 }}>{e.by === "rep" ? tr("ผู้แทน") : tr("ร้าน")}{e.actor ? ` · ${e.actor}` : ""}</Tag>
              <b>{title(e)}</b>
              {e.type === "proposal" && <Tag color={PROPOSAL_STATUS[e.status]?.[1]}>{PROPOSAL_STATUS[e.status]?.[0]}</Tag>}
              {e.type === "follow_up" && e.internal && <Tag>{tr("ผู้แทนไม่เห็น")}</Tag>}
            </Space>
            {e.type === "line_closed" && <div>{names[e.proId] || e.proId}</div>}
            {e.type === "round" && !!e.changes?.length && <Changes changes={e.changes} names={names} />}
            {e.text && <div style={{ whiteSpace: "pre-wrap" }}>{e.text}</div>}
            {e.note && <div style={{ whiteSpace: "pre-wrap" }}>{tr("หมายเหตุ:")}{" "}{e.note}</div>}
            {e.promo && <div style={{ color: "#531dab" }}>{tr("เสนอโปร:")}{" "}{e.promo}</div>}
            {e.detail && <div style={{ whiteSpace: "pre-wrap" }}>{e.detail}</div>}
            {e.type === "proposal" && (e.startDate || e.endDate) && <div>{tr("ช่วง {0} – {1}", day(e.startDate), day(e.endDate))}</div>}
            {e.type === "proposal" && !!e.proIds?.length && <div>{e.proIds.map((p: string) => <Tag key={p}>{names[p] || p}</Tag>)}</div>}
            {e.type === "shipment" && <div>{[e.carrier, e.trackingNo, e.etaDate && tr("ถึง {0}", day(e.etaDate))].filter(Boolean).join(" · ")}</div>}
            {e.reason && <div>{tr("เหตุผล:")}{" "}{trMsg(e.reason)}</div>}
            <Files files={e.files} token={token} />
            {e.type === "proposal" && proposalActions?.(e)}
          </div>
        ),
      }))}
    />
  );
}

// ---------- กล่องพิมพ์ข้อความ + แนบรูป ----------
export function MessageBox({ token, placeholder, onSend, extra }: { token?: string; placeholder: string; onSend: (text: string, fileIds: string[]) => Promise<boolean>; extra?: ReactNode }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<UpFile[]>([]);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    if (await onSend(text.trim(), files.map((f) => f.id))) { setText(""); setFiles([]); }
    setBusy(false);
  };
  return (
    <div style={{ background: "#fafafa", border: "1px solid #f0f0f0", borderRadius: 8, padding: 12 }}>
      <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} />
      <Space wrap style={{ marginTop: 8 }}>
        <PhotoPicker token={token} files={files} onChange={setFiles} />
        {extra}
        <Button type="primary" icon={<SendOutlined />} loading={busy} disabled={!text.trim() && !files.length} onClick={send}>{tr("ส่งข้อความ")}</Button>
      </Space>
    </div>
  );
}

export function PhotoPicker({ token, files, onChange }: { token?: string; files: UpFile[]; onChange: (f: UpFile[]) => void }) {
  return (
    <Space wrap>
      <FilePicker publicToken={token} label={tr("แนบรูป / เอกสาร")} disabled={files.length >= 10} onUploaded={(f) => onChange([...files, ...f].slice(0, 10))} />
      <FileTags files={files} />
      {!!files.length && <Button size="small" type="link" onClick={() => onChange([])}>{tr("เอารูปออก")}</Button>}
    </Space>
  );
}
