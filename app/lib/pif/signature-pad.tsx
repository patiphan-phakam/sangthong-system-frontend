"use client";
// ช่องเซ็นชื่อบนจอ (เมาส์/นิ้ว/ปากกา) → ไฟล์ PNG · ใช้กับผู้แทนเซ็นรับเงิน (SRC-0101 B4)
import { tr } from "@/app/lib/pif/i18n";
import { Button, Input, Modal, Space, Typography, message } from "antd";
import { useEffect, useRef, useState } from "react";

export function SignaturePad({ open, title, onClose, onSave }: { open: boolean; title?: string; onClose: () => void; onSave: (file: File, signer: string) => Promise<boolean> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [signer, setSigner] = useState("");
  const [saving, setSaving] = useState(false);

  const clear = () => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    setDirty(false);
  };
  useEffect(() => { if (open) { setSigner(""); setTimeout(clear, 0); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!, r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height];
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const g = ref.current!.getContext("2d")!;
    const [x, y] = at(e);
    g.beginPath();
    g.moveTo(x, y);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const g = ref.current!.getContext("2d")!;
    const [x, y] = at(e);
    g.lineWidth = 2.5;
    g.lineCap = "round";
    g.strokeStyle = "#000";
    g.lineTo(x, y);
    g.stroke();
    setDirty(true);
  };
  const up = () => { drawing.current = false; };

  const save = async () => {
    if (!dirty) return message.warning(tr("ยังไม่ได้เซ็น"));
    if (!signer.trim()) return message.warning(tr("ใส่ชื่อผู้เซ็น"));
    const blob: Blob | null = await new Promise((res) => ref.current!.toBlob(res, "image/png"));
    if (!blob) return;
    setSaving(true);
    const ok = await onSave(new File([blob], `signature-${Date.now()}.png`, { type: "image/png" }), signer.trim());
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Modal open={open} title={title || tr("เซ็นรับเงิน")} onCancel={onClose} width={640} destroyOnClose
      footer={<Space><Button onClick={clear}>{tr("ล้าง")}</Button><Button onClick={onClose}>{tr("ปิด")}</Button><Button type="primary" loading={saving} onClick={save}>{tr("บันทึกลายเซ็น")}</Button></Space>}>
      <Input placeholder={tr("ชื่อผู้เซ็น (ผู้แทน)")} value={signer} onChange={(e) => setSigner(e.target.value)} maxLength={80} style={{ marginBottom: 8 }} />
      <canvas ref={ref} width={1200} height={400} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        style={{ width: "100%", height: 200, border: "1px dashed #999", borderRadius: 6, touchAction: "none", background: "#fff", cursor: "crosshair" }} />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("เซ็นในกรอบด้วยนิ้ว ปากกา หรือเมาส์ — บันทึกแล้วแก้/ลบไม่ได้ (เก็บเป็นหลักฐาน)")}</Typography.Text>
    </Modal>
  );
}
