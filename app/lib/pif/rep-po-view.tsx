"use client";
import { repApi, repUrl } from "@/app/lib/pif/rep-api";
// หน้าที่ผู้แทนเห็นจากลิงก์ (ไม่ต้อง login) — spec 4.2: แก้จำนวน/ราคา/วันส่ง, ไม่มีของ, ยาทดแทน, เพิ่มยา, เสนอโปร แล้วส่งกลับ
import { LangSwitch } from "@/app/lib/pif/lang-switch";
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Card, Collapse, DatePicker, Empty, Input, InputNumber, message, Result, Select, Space, Spin, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { dateTime, day, money, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { CompareRounds, LINE_STATUS, lineChanged, MessageBox, PhotoPicker, PoThread, UpFile } from "@/app/lib/pif/po-thread";
import { ProductPicker, useProductNames } from "@/app/lib/pif/pickers";
import { RepProposalCard } from "@/app/lib/pif/rep-proposals";

import { RepReturnsCard } from "@/app/lib/pif/rep-returns";

const err = (e: any) => trMsg(e?.response?.data?.message) || tr("เกิดข้อผิดพลาด");

// ผู้แทนแจ้งจัดส่ง: เลขบิล / ขนส่ง / วันถึง — ร้านเห็นในหน้า PO และหน้ารับสินค้าเติมเลขบิลให้
function ShipmentForm({ token, po, onSent }: { token: string; po: any; onSent: () => void }) {
  const [f, setF] = useState<{ invoiceNo: string; carrier: string; trackingNo: string; shippedDate: any; etaDate: any; note: string }>({ invoiceNo: "", carrier: "", trackingNo: "", shippedDate: dayjs(), etaDate: null, note: "" });
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!f.invoiceNo.trim()) return void message.warning(tr("ใส่เลขที่บิล / ใบส่งของ"));
    setBusy(true);
    try {
      await repApi.post(repUrl("rep", token, `/pos/${po.id}/shipments`), { ...f, shippedDate: f.shippedDate ? f.shippedDate.format("YYYY-MM-DD") : undefined, etaDate: f.etaDate ? f.etaDate.format("YYYY-MM-DD") : undefined });
      message.success(tr("แจ้งจัดส่งแล้ว ร้านจะเห็นเลขบิลตอนรับของ"));
      setF({ invoiceNo: "", carrier: "", trackingNo: "", shippedDate: dayjs(), etaDate: null, note: "" });
      onSent();
    } catch (e) {
      message.error(err(e));
    }
    setBusy(false);
  };
  return (
    <Card size="small" title={tr("แจ้งจัดส่ง")} style={{ marginTop: 8 }}>
      {po.shipments?.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          {po.shipments.map((s: any) => (
            <div key={s.id} style={{ fontSize: 13 }}>
              <Tag color="blue">{tr("บิล")}{" "}{s.invoiceNo}</Tag>
              {s.carrier || "-"}{s.trackingNo ? ` · ${s.trackingNo}` : ""}{s.etaDate ? tr(" · ถึง {0}", dayjs(s.etaDate).format("DD/MM/YYYY")) : ""}{" "}{tr("· แจ้งเมื่อ")}{" "}{dateTime(s.createdAt)}
            </div>
          ))}
        </div>
      )}
      <Space wrap>
        <Input placeholder={tr("เลขที่บิล / ใบส่งของ *")} value={f.invoiceNo} onChange={(e) => setF({ ...f, invoiceNo: e.target.value })} style={{ width: 200 }} />
        <Input placeholder={tr("ขนส่ง (เช่น รถบริษัท, Kerry)")} value={f.carrier} onChange={(e) => setF({ ...f, carrier: e.target.value })} style={{ width: 200 }} />
        <Input placeholder={tr("เลขพัสดุ (ถ้ามี)")} value={f.trackingNo} onChange={(e) => setF({ ...f, trackingNo: e.target.value })} style={{ width: 170 }} />
        <DatePicker placeholder={tr("วันที่ส่ง")} format="DD/MM/YYYY" value={f.shippedDate} onChange={(v) => setF({ ...f, shippedDate: v })} />
        <DatePicker placeholder={tr("คาดว่าถึง")} format="DD/MM/YYYY" value={f.etaDate} onChange={(v) => setF({ ...f, etaDate: v })} />
        <Input placeholder={tr("หมายเหตุ")} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} style={{ width: 220 }} />
        <Button type="primary" loading={busy} onClick={send}>{tr("แจ้งจัดส่ง")}</Button>
      </Space>
    </Card>
  );
}

// เหตุผลที่แก้ — เก็บเป็นภาษาไทยเสมอ (เป็นข้อมูล)
const REASONS = [tr("ของไม่พอ"), tr("ของขาดจากโรงงาน"), tr("ราคาปรับขึ้น"), tr("ราคาโปรโมชั่น"), tr("ต้องสั่งขั้นต่ำ / เต็มลัง"), tr("เลิกผลิตแล้ว")];
const REASON_LABELS = [tr("ของไม่พอ"), tr("ของขาดจากโรงงาน"), tr("ราคาปรับขึ้น"), tr("ราคาโปรโมชั่น"), tr("ต้องสั่งขั้นต่ำ / เต็มลัง"), tr("เลิกผลิตแล้ว")];

const Was = ({ show, children }: { show: boolean; children: React.ReactNode }) => (show ? <div style={{ fontSize: 12, color: "#d46b08" }}>{tr("ร้านส่งมา")}{" "}<del>{children}</del></div> : null);
const Field = ({ label, width, children }: { label: string; width: number; children: React.ReactNode }) => (
  <div style={{ width, maxWidth: "100%" }}><div style={{ fontSize: 12, color: "#8c8c8c" }}>{label}</div>{children}</div>
);

// ผู้แทนตอบ: แก้ทีละรายการ เห็นค่าที่ร้านส่งมากำกับทุกช่องที่แก้ และต้องบอกเหตุผล (การ์ดต่อรายการ ใช้บนมือถือได้)
function PoEditor({ token, po, names, onSent }: { token: string; po: any; names: Record<string, string>; onSent: () => void }) {
  const base: any[] = po.rounds[po.rounds.length - 1]?.lines || po.lines;
  const baseOf = (key: string) => base.find((l) => l.key === key);
  const [lines, setLines] = useState<any[]>(() => base.map((l) => ({ ...l, reason: "" })));
  const [note, setNote] = useState("");
  const [promo, setPromo] = useState("");
  const [files, setFiles] = useState<UpFile[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (i: number, patch: any) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const isAdded = (l: any) => !baseOf(l.key); // เพิ่มในรอบนี้
  const changed = lines.filter((l) => lineChanged(baseOf(l.key), l));
  const noReason = changed.filter((l) => !l.reason?.trim());
  const touched = changed.length > 0 || lines.some(isAdded) || lines.some((l) => (l.eta || null) !== (baseOf(l.key)?.eta || null));
  const sum = (ls: any[]) => ls.reduce((s, l) => s + (l.isFree || l.status === "out" ? 0 : l.qty * l.price), 0);

  const send = async () => {
    if (noReason.length) return void message.warning(tr("ใส่เหตุผลที่แก้ก่อน: {0}", noReason.map((l) => names[l.proId] || l.proId).join(", ")));
    setBusy(true);
    try {
      await repApi.post(repUrl("rep", token, `/pos/${po.id}/rounds`), { lines, note, promo, fileIds: files.map((f) => f.id) });
      message.success(tr("ส่งกลับให้ร้านแล้ว"));
      onSent();
    } catch (e) {
      message.error(err(e));
    }
    setBusy(false);
  };

  return (
    <>
      {lines.map((l, i) => {
        const b = baseOf(l.key);
        const diff = lineChanged(b, l);
        const off = l.status === "out";
        return (
          <div key={l.key} style={{ border: "1px solid #f0f0f0", borderInlineStart: `4px solid ${diff ? "#fa8c16" : isAdded(l) ? "#1677ff" : "#d9d9d9"}`, borderRadius: 8, padding: 12, marginBottom: 8, background: diff ? "#fffaf0" : "#fff" }}>
            <div style={{ marginBottom: 6 }}>
              {isAdded(l) ? (
                <Space wrap>
                  <Tag color="blue">{tr("เพิ่ม")}</Tag>
                  <ProductPicker value={l.proId} onChange={(v) => set(i, { proId: v })} style={{ width: 280 }} />
                  <Button danger type="text" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>{tr("ลบ")}</Button>
                </Space>
              ) : (
                <><b>{i + 1}. {names[l.proId] || l.proId}</b>{" "}{l.isNew ? <Tag color="blue">{tr("ผู้แทนเพิ่ม")}</Tag> : null}{l.isFree ? <Tag>{tr("ของแถม")}</Tag> : null}</>
              )}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <Field label={tr("สถานะ")} width={170}>
                <Select value={l.status || "ok"} style={{ width: "100%" }} onChange={(v) => set(i, { status: v, ...(b && l.status === "out" && v !== "out" && !l.qty ? { qty: b.qty || 1 } : {}) })} options={Object.entries(LINE_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
              </Field>
              <Field label={tr("จำนวน")} width={150}>
                <InputNumber min={0} disabled={off} value={l.qty} onChange={(v) => set(i, { qty: v ?? 0 })} addonAfter={isAdded(l) ? undefined : l.unitName} style={{ width: "100%" }} />
                <Was show={!!b && !off && Number(b.qty) !== Number(l.qty)}>{qty(b?.qty)}</Was>
              </Field>
              {!l.isFree && (
                <Field label={tr("แถม")} width={90}>
                  <InputNumber min={0} disabled={off} value={l.free || 0} onChange={(v) => set(i, { free: v ?? 0 })} style={{ width: "100%" }} />
                  <Was show={!!b && !off && Number(b.free || 0) !== Number(l.free || 0)}>{qty(b?.free || 0)}</Was>
                </Field>
              )}
              {isAdded(l) && <Field label={tr("หน่วย")} width={100}><Input value={l.unitName} onChange={(e) => set(i, { unitName: e.target.value })} /></Field>}
              <Field label={tr("ราคา/หน่วย")} width={120}>
                <InputNumber min={0} disabled={off || l.isFree} value={l.price} onChange={(v) => set(i, { price: v ?? 0 })} style={{ width: "100%" }} />
                <Was show={!!b && Number(b.price) !== Number(l.price)}>{money(b?.price)}</Was>
              </Field>
              <Field label={tr("วันส่ง")} width={150}>
                <DatePicker format="DD/MM/YYYY" value={l.eta ? dayjs(l.eta) : null} onChange={(v) => set(i, { eta: v ? v.format("YYYY-MM-DD") : null })} style={{ width: "100%" }} />
                <Was show={!!b?.eta && b.eta !== l.eta}>{day(b?.eta)}</Was>
              </Field>
              <Field label={tr("ส่งยาทดแทน (ถ้ามี)")} width={260}>
                <ProductPicker value={l.subProId || undefined} onChange={(v) => set(i, { subProId: v })} placeholder={tr("ไม่ทดแทน")} style={{ width: "100%" }} />
              </Field>
              <Field label={diff ? tr("เหตุผลที่แก้ *") : tr("หมายเหตุ")} width={280}>
                {diff
                  ? <AutoComplete value={l.reason} status={l.reason?.trim() ? undefined : "warning"} onChange={(v) => set(i, { reason: (v || "").slice(0, 500) })} placeholder={tr("เลือกหรือพิมพ์เหตุผล")} style={{ width: "100%" }} options={REASONS.map((v, k) => ({ value: v, label: REASON_LABELS[k] }))} />
                  : <Input value={l.note || ""} maxLength={500} onChange={(e) => set(i, { note: e.target.value })} />}
              </Field>
            </div>
          </div>
        );
      })}
      <Button icon={<PlusOutlined />} onClick={() => setLines((ls) => [...ls, { key: `add-${Date.now()}`, proId: undefined, unitName: tr("หน่วย"), unitNum: 1, qty: 1, price: 0, status: "ok", isNew: true }])}>{tr("เพิ่มยาที่ร้านไม่ได้สั่ง")}</Button>
      <Space direction="vertical" style={{ width: "100%", marginTop: 12 }}>
        <Input.TextArea rows={2} maxLength={500} placeholder={tr("เสนอโปร (ถ้ามี) เช่น ซื้อครบ 10 ลัง แถม 1")} value={promo} onChange={(e) => setPromo(e.target.value)} />
        <Input.TextArea rows={2} maxLength={500} placeholder={tr("หมายเหตุถึงร้าน")} value={note} onChange={(e) => setNote(e.target.value)} />
        <PhotoPicker token={token} files={files} onChange={setFiles} />
        <div>
          {tr("ยอดที่ร้านส่งมา {0}", money(sum(base)))} → <b>{money(sum(lines))}</b> {tr("บาท (ก่อน VAT)")}
          {changed.length > 0 && <Tag color="orange" style={{ marginInlineStart: 8 }}>{tr("แก้ {0} รายการ", changed.length)}</Tag>}
        </div>
        <Button type="primary" size="large" loading={busy} onClick={send} disabled={lines.some((l) => isAdded(l) && !l.proId)}>{touched ? tr("ส่งที่แก้กลับให้ร้าน") : tr("ยืนยันตามที่ร้านสั่ง")}</Button>
      </Space>
    </>
  );
}

// embedded = อยู่ในระบบผู้แทน (ไม่มีพื้นหลัง/หัวลิงก์) · token = ลิงก์ หรือ partnerToken(repId)
export function RepPoView({ token, embedded }: { token: string; embedded?: boolean }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string>();
  const load = useCallback(() => {
    repApi.get(repUrl("rep", token, ``)).then((r) => setData(r.data)).catch((e) => setError(err(e)));
  }, [token]);
  useEffect(load, [load]);
  const names = useProductNames((data?.pos || []).flatMap((p: any) => [...p.lines.map((l: any) => l.proId), ...p.rounds.flatMap((r: any) => r.lines.flatMap((l: any) => [l.proId, l.subProId])), ...p.thread.flatMap((e: any) => e.proIds || [])]).filter(Boolean));
  const sendMessage = (poId: string) => async (text: string, fileIds: string[]) => {
    try {
      await repApi.post(repUrl("rep", token, `/pos/${poId}/messages`), { text, fileIds });
      message.success(tr("ส่งข้อความแล้ว"));
      load();
      return true;
    } catch (e) {
      message.error(err(e));
      return false;
    }
  };

  if (error) return <Result status="warning" title={error} />;
  if (!data) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  return (
    // พื้นหลังสว่างเสมอ — ผู้แทนเปิดจากมือถือที่ตั้งโหมดมืดได้
    <div style={embedded ? undefined : { background: "#f0f2f5", minHeight: "100vh", colorScheme: "light" }}>
    <div style={embedded ? undefined : { maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      {!embedded && (<Card style={{ marginBottom: 12 }}>
        <div style={{ float: "right" }}><LangSwitch /></div>
        <Typography.Title level={4} style={{ margin: 0 }}>{tr("ใบสั่งซื้อจาก")}{" "}{data.shop}</Typography.Title>
        <Typography.Text type="secondary">{tr("ถึง")}{" "}{data.rep.name} · {data.supplier.name}{" "}{tr("· แผนก")}{" "}{data.department}{" "}{tr("· ลิงก์ใช้ได้ถึง")}{" "}{dateTime(data.expiresAt)}
        </Typography.Text>
      </Card>)}
      <RepReturnsCard token={token} />
      {!data.pos.length ? (
        <Card><Empty description={tr("ยังไม่มีใบสั่งซื้อที่รอคุณตอบ")} /></Card>
      ) : (
        <Collapse
          style={{ background: "#fff" }}
          defaultActiveKey={data.pos.filter((p: any) => p.canReply).map((p: any) => p.id)}
          items={data.pos.map((p: any) => ({
            key: p.id,
            label: (
              <Space wrap>
                <b>{p.no}</b>
                <Tag color={PO_STATUS[p.status]?.color}>{p.status === "replied" ? tr("ส่งแล้ว รอร้านตอบ") : PO_STATUS[p.status]?.label}</Tag>
                <Typography.Text type="secondary">{tr("ส่งเมื่อ")}{" "}{dateTime(p.sentAt)} · {p.rounds.length}{" "}{tr("รอบ")}</Typography.Text>
                {p.canReply && <Tag color="orange">{tr("รอคุณตอบ")}</Tag>}
              </Space>
            ),
            children: (
              <>
                {!p.canReply && <Alert style={{ marginBottom: 8 }} type={p.status === "cancelled" ? "error" : "info"} showIcon message={p.status === "replied" ? tr("ส่งกลับแล้ว รอร้านยืนยันหรือแก้กลับ") : p.status === "cancelled" ? tr("ร้านยกเลิก PO นี้แล้ว ไม่ต้องจัดส่ง") : tr("ร้านยืนยันแล้ว")} />}
                {p.note && <Alert style={{ marginBottom: 8 }} type="warning" showIcon message={tr("หมายเหตุจากร้าน: {0}", p.note)} />}
                {p.canReply ? <PoEditor key={p.rounds.length} token={token} po={p} names={names} onSent={load} /> : p.rounds.length > 0 && <CompareRounds rounds={p.rounds} names={names} />}
                {p.canShip && <ShipmentForm token={token} po={p} onSent={load} />}
                <Typography.Title level={5} style={{ marginTop: 20 }}>{tr("ลำดับเหตุการณ์")}</Typography.Title>
                <PoThread events={p.thread} names={names} token={token} />
                {p.canMessage && <MessageBox token={token} placeholder={tr("ข้อความถึงร้าน")} onSend={sendMessage(p.id)} />}
              </>
            ),
          }))}
        />
      )}
      <div style={{ marginTop: 12 }}>
        <RepProposalCard token={token} poOptions={data.pos.filter((p: any) => p.canMessage).map((p: any) => ({ id: p.id, no: p.no }))} proIds={Array.from(new Set(data.pos.flatMap((p: any) => p.lines.map((l: any) => l.proId)))) as string[]} names={names} onSent={load} />
      </div>
    </div>
    </div>
  );
}
