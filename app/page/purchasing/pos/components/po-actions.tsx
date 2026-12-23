"use client";
// ตาม PO / ยกเลิก PO พร้อมเหตุผล — ใช้ในหน้า PO, รายการ PO และหน้าจุดสั่งซื้อ
import { tr } from "@/app/lib/pif/i18n";
import { Alert, AutoComplete, Checkbox, Input, message, Modal, Radio, Space, Typography } from "antd";
import { useEffect, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PhotoPicker, UpFile } from "@/app/lib/pif/po-thread";

export const REP_OPEN = ["sent", "replied", "agreed", "partially_received"]; // ผู้แทนเห็นใบนี้
export const CANCELLABLE = ["draft", "pending_approval", "approved", "sent", "replied", "agreed"];
export interface PoRef { id: string; no: string; status: string }

// เก็บค่าเป็นภาษาไทยเสมอ (เป็นข้อมูล)
const FOLLOW = [tr("ยังไม่ได้ของ ขอวันส่งที่แน่นอน"), tr("ของใกล้หมดแล้ว ขอเร่งส่ง"), tr("ส่งมาไม่ครบ ขอส่วนที่เหลือ"), tr("ยังไม่ตอบกลับ PO")];
const FOLLOW_LABEL = [tr("ยังไม่ได้ของ ขอวันส่งที่แน่นอน"), tr("ของใกล้หมดแล้ว ขอเร่งส่ง"), tr("ส่งมาไม่ครบ ขอส่วนที่เหลือ"), tr("ยังไม่ตอบกลับ PO")];
const CANCEL = [tr("ผู้แทนไม่มีของ"), tr("ราคา/เงื่อนไขไม่ตกลงกัน"), tr("สั่งซ้ำ / สั่งผิด"), tr("รอนานเกินไป สั่งเจ้าอื่นแทน")];
const CANCEL_LABEL = [tr("ผู้แทนไม่มีของ"), tr("ราคา/เงื่อนไขไม่ตกลงกัน"), tr("สั่งซ้ำ / สั่งผิด"), tr("รอนานเกินไป สั่งเจ้าอื่นแทน")];

const Reason = ({ value, onChange, placeholder, values, labels }: { value: string; onChange: (v: string) => void; placeholder: string; values: string[]; labels: string[] }) => (
  <AutoComplete style={{ width: "100%" }} value={value} onChange={onChange} options={values.map((v, i) => ({ value: v, label: labels[i] }))}>
    <Input.TextArea rows={3} maxLength={500} placeholder={placeholder} />
  </AutoComplete>
);

export function FollowUpModal({ po, onClose, onDone }: { po: PoRef | null; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<UpFile[]>([]);
  const [how, setHow] = useState<"rep" | "internal">("rep");
  const [busy, setBusy] = useState(false);
  const visible = !!po && REP_OPEN.includes(po.status);
  useEffect(() => { setText(""); setFiles([]); setHow(visible ? "rep" : "internal"); }, [po?.id, visible]);
  const ok = async () => {
    if (!po) return;
    if (!text.trim()) return void message.warning(tr("ใส่เรื่องที่ตามก่อน"));
    setBusy(true);
    const r = await run(api.purchasing.post(`/pos/${po.id}/messages`, { kind: "follow_up", text: text.trim(), internal: how === "internal", fileIds: files.map((f) => f.id) }), tr("บันทึกการตามแล้ว"));
    setBusy(false);
    if (r) { onDone(); onClose(); }
  };
  return (
    <Modal title={tr("ตาม {0}", po?.no || "")} open={!!po} onOk={ok} onCancel={onClose} confirmLoading={busy} okText={how === "rep" ? tr("ส่งถึงผู้แทน") : tr("บันทึก")} cancelText={tr("ปิด")} destroyOnClose>
      <Space direction="vertical" style={{ width: "100%" }}>
        <Radio.Group value={how} onChange={(e) => setHow(e.target.value)}>
          <Radio value="rep" disabled={!visible}>{tr("ส่งถึงผู้แทน (เห็นในลิงก์)")}</Radio>
          <Radio value="internal">{tr("บันทึกไว้ในร้าน (เช่น โทรตามแล้ว)")}</Radio>
        </Radio.Group>
        {!visible && <Alert type="info" showIcon message={tr("ใบนี้ยังไม่ได้ส่งผู้แทน จึงบันทึกได้เฉพาะในร้าน")} />}
        <Reason value={text} onChange={setText} placeholder={tr("ตามเรื่องอะไร / เหตุผล (บังคับ)")} values={FOLLOW} labels={FOLLOW_LABEL} />
        <PhotoPicker files={files} onChange={setFiles} />
      </Space>
    </Modal>
  );
}

export function CancelPoModal({ po, onClose, onDone }: { po: PoRef | null; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const [text, setText] = useState("");
  const [tell, setTell] = useState(true);
  const [busy, setBusy] = useState(false);
  const sent = !!po && REP_OPEN.includes(po.status);
  useEffect(() => { setText(""); setTell(true); }, [po?.id]);
  const ok = async () => {
    if (!po) return;
    if (!text.trim()) return void message.warning(tr("ใส่เหตุผลก่อน"));
    setBusy(true);
    const r = await run(api.purchasing.post(`/pos/${po.id}/cancel`, { reason: text.trim(), tellRep: sent && tell }), tr("ยกเลิกแล้ว"));
    setBusy(false);
    if (r) { onDone(); onClose(); }
  };
  return (
    <Modal title={tr("ยกเลิก {0}", po?.no || "")} open={!!po} onOk={ok} onCancel={onClose} confirmLoading={busy} okText={tr("ยืนยันยกเลิก PO")} okButtonProps={{ danger: true }} cancelText={tr("ไม่ยกเลิก")} destroyOnClose>
      <Space direction="vertical" style={{ width: "100%" }}>
        <Alert type="warning" showIcon message={tr("ยกเลิกทั้งใบ ทุกรายการในใบนี้ และย้อนกลับไม่ได้")} />
        <Reason value={text} onChange={setText} placeholder={tr("เหตุผล (บังคับ)")} values={CANCEL} labels={CANCEL_LABEL} />
        {sent && <Checkbox checked={tell} onChange={(e) => setTell(e.target.checked)}>{tr("ให้ผู้แทนเห็นเหตุผลนี้ (ไม่ติ๊ก = เห็นแค่ว่ายกเลิก)")}</Checkbox>}
      </Space>
    </Modal>
  );
}

export function LastFollowUp({ f }: { f: any }) {
  if (!f) return null;
  return (
    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
      {tr("ตามแล้ว {0} ครั้ง ล่าสุด {1} · {2}", f.count, dateTime(f.at), f.by)}{f.text ? ` — ${f.text}` : ""}
    </Typography.Text>
  );
}
