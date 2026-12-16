"use client";
// แอปคนขับ: รับของคืนหน้างาน / ส่งของคืน (spec returns-cn 5.1, 5.6) — ใช้บนมือถือ
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Badge, Button, Card, DatePicker, Empty, Input, InputNumber, List, message, Modal, Segmented, Select, Space, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { day, qty as fq } from "@/app/lib/pif/labels";
import { ProductPicker, useProductNames, useProductUnits } from "@/app/lib/pif/pickers";
import { CustomerPicker, PhotoUpload, SignaturePad } from "@/app/lib/pif/returns-ui";

interface Line {
  key: number;
  mode: "bill" | "manual" | "unknown";
  billKey?: string; // billId|proId
  proId?: string;
  unitName?: string;
  unitNum?: number;
  qty?: number;
  reason?: string;
  reasonNote?: string;
  lotNo?: string;
  expDate?: any;
  photoIds: string[];
}

function UnitSel({ proId, value, onChange }: { proId?: string; value?: string; onChange: (u: { unitName: string; unitNum: number }) => void }) {
  const units = useProductUnits(proId);
  useEffect(() => {
    if (units.length && !units.some((u) => u.unitName === value)) onChange(units[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units]);
  return <Select value={value} style={{ width: 130 }} onChange={(v) => onChange(units.find((u) => u.unitName === v)!)} options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} />;
}

function ReceiveForm() {
  const api = usePif();
  const perms = usePerms("returns");
  const reasons = useLoad<any[]>(() => (api.ready ? api.returns.get("/reasons") : null), [api]);
  const [cus, setCus] = useState<{ cusId: string; name: string }>();
  const hist = useLoad<any[]>(() => (api.ready && cus ? api.returns.get(`/customers/${encodeURIComponent(cus.cusId)}/purchases`) : null), [api, cus?.cusId]);
  const names = useProductNames((hist.data || []).map((h) => h.proId));
  const [lines, setLines] = useState<Line[]>([]);
  const [returner, setReturner] = useState("");
  const [routeName, setRouteName] = useState("");
  const [note, setNote] = useState("");
  const [signatureId, setSignatureId] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<string>();

  const billOpts = useMemo(
    () => (hist.data || []).map((h) => ({ value: `${h.billId}|${h.proId}`, label: tr("{0} · บิล {1} · {2} · {3} {4}{5}", day(h.billDate), h.billId, names[h.proId] || h.proId, fq(h.qty), h.unitName || "", h.returnedBase ? tr(" (คืนแล้ว {0} {1})", fq(h.qty && h.qtyBase ? h.returnedBase / (h.qtyBase / h.qty) : h.returnedBase), h.unitName || "") : "") })),
    [hist.data, names]
  );
  const set = (k: number, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...p } : l)));
  const add = (mode: Line["mode"]) => setLines((ls) => [...ls, { key: Date.now(), mode, qty: 1, photoIds: [] }]);

  const submit = async () => {
    if (!cus) return message.warning(tr("เลือกลูกค้าก่อน"));
    if (!lines.length) return message.warning(tr("เพิ่มรายการที่รับคืน"));
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (!l.reason) return message.warning(tr("รายการ {0}: เลือกสาเหตุ", i + 1));
      if (!l.photoIds.length) return message.warning(tr("รายการ {0}: ต้องมีรูปสินค้าอย่างน้อย 1 รูป", i + 1));
      if (l.mode !== "unknown" && (!l.proId || !l.qty)) return message.warning(tr("รายการ {0}: เลือกสินค้าและจำนวน", i + 1));
    }
    const body = {
      cusId: cus.cusId, cusName: cus.name, channel: "driver", routeName, returnerName: returner, signatureId, note,
      lines: lines.map((l) => {
        const h = l.mode === "bill" ? (hist.data || []).find((x) => `${x.billId}|${x.proId}` === l.billKey) : null;
        return {
          proId: l.mode === "unknown" ? undefined : l.proId, unitName: l.unitName, unitNum: l.unitNum, qty: l.qty, reason: l.reason, reasonNote: l.reasonNote,
          billId: h?.billId, billDate: h?.billDate, priceBase: h?.priceBase, lotNo: l.lotNo, expDate: l.expDate ? dayjs(l.expDate).format("YYYY-MM-DD") : undefined, photoIds: l.photoIds,
        };
      }),
    };
    setSaving(true);
    const r = await run<any>(api.returns.post("/rts", body), tr("บันทึกรับของคืนแล้ว"));
    setSaving(false);
    if (r) {
      setDone(r.no);
      setLines([]);
      setCus(undefined);
      setReturner("");
      setNote("");
      setSignatureId(undefined);
    }
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      {done && <Alert type="success" showIcon closable onClose={() => setDone(undefined)} message={tr("บันทึกแล้ว {0} — ไม่ต้องเขียนเลขที่บนของคืน คลังจับคู่จากร้านและรูป", done)} />}
      <Card size="small" title={tr("ลูกค้า")}>
        <CustomerPicker value={cus?.cusId} onChange={(id, c) => { setCus(c || { cusId: id, name: id }); setLines([]); }} />
        {cus && <Typography.Text type="secondary">{tr("ประวัติซื้อ")}{" "}{hist.data?.length ?? "…"}{" "}{tr("รายการ (ย้อนหลังตามค่าตั้ง)")}</Typography.Text>}
      </Card>
      {cus && lines.map((l, i) => (
        <Card key={l.key} size="small" title={tr("รายการ {0}", i + 1)} extra={<Button type="text" danger icon={<DeleteOutlined />} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} />}>
          <Space direction="vertical" style={{ width: "100%" }}>
            {l.mode === "bill" && (
              <Select showSearch optionFilterProp="label" placeholder={tr("เลือกบิลและสินค้าที่คืน")} style={{ width: "100%" }} value={l.billKey} options={billOpts}
                onChange={(v) => { const h = (hist.data || []).find((x) => `${x.billId}|${x.proId}` === v); set(l.key, { billKey: v, proId: h?.proId, unitName: h?.unitName, unitNum: h?.unitNum }); }} />
            )}
            {l.mode === "manual" && <ProductPicker value={l.proId} onChange={(v) => set(l.key, { proId: v })} />}
            {l.mode === "unknown" && <Alert type="warning" showIcon message={tr("ไม่ทราบสินค้า — บันทึกแค่รูป + สาเหตุ เกดกรอกต่อที่คลัง")} />}
            {l.mode !== "unknown" && l.proId && (
              <Space wrap>
                <InputNumber min={0.001} value={l.qty} onChange={(v) => set(l.key, { qty: v ?? undefined })} placeholder={tr("จำนวน")} style={{ width: 110 }} />
                <UnitSel proId={l.proId} value={l.unitName} onChange={(u) => set(l.key, u)} />
              </Space>
            )}
            <Select placeholder={tr("สาเหตุ")} style={{ width: "100%" }} value={l.reason} onChange={(v) => set(l.key, { reason: v })} options={(reasons.data || []).map((r) => ({ value: r.code, label: trMsg(r.label) }))} />
            <Input placeholder={tr("หมายเหตุ (เช่น คุยกับแอดมินแล้ว)")} value={l.reasonNote} onChange={(e) => set(l.key, { reasonNote: e.target.value })} />
            <Space wrap>
              <Input placeholder={tr("ล็อต (ถ้าอ่านได้)")} value={l.lotNo} onChange={(e) => set(l.key, { lotNo: e.target.value })} style={{ width: 150 }} />
              <DatePicker placeholder={tr("วันหมดอายุ")} format="DD/MM/YYYY" value={l.expDate} onChange={(v) => set(l.key, { expDate: v })} />
            </Space>
            <PhotoUpload value={l.photoIds} onChange={(ids) => set(l.key, { photoIds: ids })} label={tr("ถ่ายรูปสินค้า (บังคับ)")} />
          </Space>
        </Card>
      ))}
      {cus && (
        <Space wrap>
          <Button icon={<PlusOutlined />} onClick={() => add("bill")}>{tr("จากบิลเดิม")}</Button>
          <Button icon={<PlusOutlined />} onClick={() => add("manual")}>{tr("เลือกสินค้าเอง")}</Button>
          <Button icon={<PlusOutlined />} onClick={() => add("unknown")}>{tr("ไม่ทราบสินค้า")}</Button>
        </Space>
      )}
      {cus && lines.length > 0 && (
        <Card size="small" title={tr("ผู้คืน")}>
          <Space direction="vertical" style={{ width: "100%" }}>
            <Input placeholder={tr("ชื่อผู้คืน")} value={returner} onChange={(e) => setReturner(e.target.value)} />
            <Input placeholder={tr("สาย / รถ")} value={routeName} onChange={(e) => setRouteName(e.target.value)} />
            <Input.TextArea placeholder={tr("หมายเหตุ")} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            <Typography.Text type="secondary">{tr("ลายเซ็น (ไม่บังคับตอนรับคืน)")}</Typography.Text>
            <SignaturePad onSaved={setSignatureId} />
            <Button type="primary" size="large" block loading={saving} disabled={!perms.can("rt.create")} onClick={submit}>{tr("บันทึกรับของคืน")}</Button>
            {perms.loaded && !perms.can("rt.create") && <Alert type="warning" showIcon message={tr("คุณไม่มีสิทธิ์เปิดใบรับคืน")} />}
          </Space>
        </Card>
      )}
    </Space>
  );
}

function Deliveries({ onChanged }: { onChanged?: () => void }) {
  const api = usePif();
  const { can } = usePerms("returns");
  const list = useLoad<any[]>(() => (api.ready ? api.returns.get("/deliveries") : null), [api]);
  const names = useProductNames((list.data || []).flatMap((d) => (d.items as any[]).map((x) => x.proId)));
  const [open, setOpen] = useState<any>(null);
  const [receiver, setReceiver] = useState("");
  const [sig, setSig] = useState<string>();
  const [photos, setPhotos] = useState<string[]>([]);
  const deliver = async () => {
    if (!sig) return message.warning(tr("ต้องมีลายเซ็นลูกค้า"));
    if (await run(api.returns.post(`/fulfillments/${open.id}/deliver`, { receiverName: receiver, signatureId: sig, photoIds: photos }), tr("บันทึกส่งถึงลูกค้าแล้ว"))) {
      setOpen(null);
      list.reload();
      onChanged?.();
    }
  };
  if (!list.data?.length) return <Empty description={tr("ไม่มีงานส่งของคืน")} />;
  return (
    <>
      <List
        dataSource={list.data}
        renderItem={(d: any) => (
          <List.Item actions={can("delivery.deliver") ? [<Button key="go" type="primary" onClick={() => { setOpen(d); setReceiver(""); setSig(undefined); setPhotos([]); }}>{tr("ส่งแล้ว")}</Button>] : []}>
            <List.Item.Meta
              title={<>{d.rt?.cusName} <Tag color={d.kind === "return_goods" ? "orange" : "blue"}>{d.kind === "return_goods" ? tr("คืนของ") : tr("ของใหม่")}</Tag></>}
              description={<>{d.rt?.no} · {(d.items as any[]).map((x) => `${names[x.proId] || x.proId} ${fq(x.qtyBase / (x.unitNum || 1))} ${x.unitName || ""}`).join(", ")}</>}
            />
          </List.Item>
        )}
      />
      <Modal title={tr("ส่งถึงลูกค้า · {0}", open?.rt?.cusName || "")} open={!!open} okText={tr("ยืนยันส่งแล้ว")} cancelText={tr("ยกเลิก")} onOk={deliver} onCancel={() => setOpen(null)} destroyOnClose>
        <Space direction="vertical" style={{ width: "100%" }}>
          <Input placeholder={tr("ชื่อผู้รับ")} value={receiver} onChange={(e) => setReceiver(e.target.value)} />
          <Typography.Text strong>{tr("ลายเซ็นลูกค้า (บังคับ)")}</Typography.Text>
          <SignaturePad onSaved={setSig} />
          <PhotoUpload value={photos} onChange={setPhotos} label={tr("รูปสินค้าที่ส่ง")} />
        </Space>
      </Modal>
    </>
  );
}

export default function DriverPage() {
  const api = usePif();
  const pending = useLoad<any[]>(() => (api.ready ? api.returns.get("/deliveries") : null), [api]);
  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <Card style={{ marginBottom: 12 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>{tr("แอปคนขับ: รับของคืน / ส่งของคืน")}</Typography.Title>
      </Card>
      <Card>
        <Tabs
          items={[
            { key: "receive", label: tr("รับของคืน"), children: <ReceiveForm /> },
            { key: "deliver", label: <Badge count={pending.data?.length || 0} offset={[10, -2]}>{tr("ส่งของคืน")}</Badge>, children: <Deliveries onChanged={pending.reload} /> },
          ]}
        />
      </Card>
    </div>
  );
}
