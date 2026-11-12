"use client";
// ใช้ร่วมในหน้าระบบคืนสินค้า: ข้อความไทย, รูป (อัปโหลด/แสดงแบบแนบ token), ลายเซ็น, เลือกลูกค้า
import { CameraOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons";
import { Button, Image, message, Select, Space, Spin, Tag } from "antd";
import { useEffect, useRef, useState } from "react";
import { usePif } from "./api";

export const ROUTE: Record<string, string> = { restock: "กลับสต๊อกขาย", supplier: "ส่งคืนบริษัท", customer: "คืนของให้ลูกค้า", writeoff: "ตัดทิ้ง/ทำลาย" };
export const COMP: Record<string, string> = {
  cn: "CN ทันที (เต็มราคา)",
  cn_pct: "CN ทันทีหัก % (พี่แจ็คอนุมัติ)",
  replace: "ส่งของใหม่",
  wait: "รอผลบริษัท",
  return_goods: "คืนของให้ลูกค้า (ไม่มี CN)",
  none: "ไม่ต้องชดเชย",
};
export const LINE_STATUS: Record<string, [string, string]> = {
  need_items: ["รอระบุรายการ", "gold"],
  received: ["รับจากลูกค้าแล้ว", "blue"],
  arrived: ["ถึงคลัง/รอตรวจ", "orange"],
  pending_restock: ["รออนุมัติกลับสต๊อก", "gold"],
  pending_writeoff: ["รออนุมัติตัดทิ้ง", "gold"],
  restocked: ["กลับสต๊อกขาย", "green"],
  wait_supplier: ["รอส่งบริษัท", "orange"],
  at_supplier: ["ส่งบริษัทแล้ว", "blue"],
  supplier_ack: ["บริษัทรับเรื่อง", "blue"],
  supplier_decided: ["บริษัทมีผลแล้ว", "cyan"],
  wait_customer_choice: ["รอลูกค้าเลือก", "gold"],
  wait_return_customer: ["รอส่งคืนลูกค้า", "orange"],
  customer_received: ["ลูกค้าได้รับแล้ว", "green"],
  written_off: ["ตัดทิ้งแล้ว", "default"],
  closed: ["ปิด", "green"],
};
export const COMP_STATUS: Record<string, [string, string]> = { pending: ["ยังไม่ชดเชย", "gold"], done: ["ชดเชยแล้ว", "green"], na: ["ไม่ต้องชดเชย", "default"] };
export const SR_STATUS: Record<string, [string, string]> = {
  draft: ["ร่าง", "default"],
  sent: ["ส่งบริษัทแล้ว", "cyan"],
  ack: ["บริษัทรับเรื่อง", "blue"],
  partial: ["มีผลบางส่วน", "gold"],
  decided: ["มีผลครบ", "orange"],
  compensated: ["รับชดเชยครบ", "green"],
  closed: ["ปิด", "green"],
  cancelled: ["ยกเลิก", "red"],
};
export const CNC_STATUS: Record<string, [string, string]> = {
  pending_check: ["รอผู้ตรวจ CN", "gold"],
  pending_approval: ["รอพี่แจ็คอนุมัติ", "orange"],
  issued: ["ออกแล้ว", "green"],
  rejected: ["ไม่ผ่าน", "red"],
  cancelled: ["ยกเลิก", "default"],
};
export const CN_TOPIC_C: Record<string, string> = { return: "จากของคืน", price_fix: "แก้ราคา (คิดผิด)", retro_discount: "ส่วนลดย้อนหลัง", special_price: "ราคาพิเศษที่ตกลงภายหลัง", other: "อื่น ๆ" };
export const SETTLE: Record<string, string> = { next_bill: "หักบิลถัดไป", collect: "หักตอนเก็บเงิน (คนขับ/วางบิล)", goods: "ส่งของแทน" };
export const SUP_COMP: Record<string, string> = { same: "สินค้าตัวเดิม", other: "สินค้าตัวอื่น", cn: "CN", deduct_bill: "หักท้ายบิล", deduct_next: "หักบิลถัดไป" };
export const WHY: Record<string, string> = { cn_pct: "CN หัก %", over_limit: "ยอดเกินเพดาน", no_return: "ไม่มีของคืน", out_of_policy: "นอกเงื่อนไข" };

export const tag = (map: Record<string, [string, string]>, k: string) => <Tag color={map[k]?.[1]}>{map[k]?.[0] || k}</Tag>;

// รูปจาก service (returns / purchasing) ต้องแนบ token — โหลดเป็น blob แล้วแสดง
type FileService = "returns" | "purchasing";
export function AuthImage({ id, size = 64, service = "returns" }: { id: string; size?: number; service?: FileService }) {
  const api = usePif();
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    if (!api.ready || !id) return;
    let url: string | undefined;
    api[service].get(`/files/${id}`, { responseType: "blob" }).then((r) => {
      url = URL.createObjectURL(r.data);
      setSrc(url);
    }).catch(() => setSrc(undefined));
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [id, api, service]);
  if (!src) return <div style={{ width: size, height: size, background: "#f5f5f5", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Spin size="small" /></div>;
  return <Image src={src} width={size} height={size} style={{ objectFit: "cover", borderRadius: 4 }} alt="" />;
}

export function Photos({ ids, size, service }: { ids?: string[]; size?: number; service?: FileService }) {
  if (!ids?.length) return null;
  return (
    <Image.PreviewGroup>
      <Space size={4} wrap>{ids.map((i) => <AuthImage key={i} id={i} size={size} service={service} />)}</Space>
    </Image.PreviewGroup>
  );
}

// เลือก/ถ่ายรูปหลายรูป → อัปโหลดทันที คืน id
export function PhotoUpload({ value = [], onChange, label = "ถ่ายรูป / เลือกรูป", service = "returns" }: { value?: string[]; onChange?: (ids: string[]) => void; label?: string; service?: FileService }) {
  const api = usePif();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const out = [...value];
    for (const f of Array.from(files).slice(0, 10)) {
      const fd = new FormData();
      fd.append("file", f);
      try {
        const r = await api[service].post("/files", fd, { headers: { "Content-Type": "multipart/form-data" } });
        out.push(r.data.id);
      } catch (e: any) {
        message.error(e?.response?.data?.message || "อัปโหลดรูปไม่ได้");
      }
    }
    setBusy(false);
    onChange?.(out);
    if (ref.current) ref.current.value = "";
  };
  return (
    <Space wrap align="start">
      {value.map((id) => (
        <div key={id} style={{ position: "relative" }}>
          <AuthImage id={id} size={64} service={service} />
          <Button size="small" danger type="primary" shape="circle" icon={<DeleteOutlined />} style={{ position: "absolute", top: -8, right: -8 }} onClick={() => onChange?.(value.filter((x) => x !== id))} />
        </div>
      ))}
      <input ref={ref} type="file" accept="image/*" capture="environment" multiple hidden style={{ display: "none" }} onChange={(e) => pick(e.target.files)} />
      <Button icon={busy ? <LoadingOutlined /> : <CameraOutlined />} onClick={() => ref.current?.click()} disabled={busy}>{label}</Button>
    </Space>
  );
}

// ลายเซ็นบนจอ → อัปโหลดเป็นรูป PNG
export function SignaturePad({ onSaved }: { onSaved: (id: string | undefined) => void }) {
  const api = usePif();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState<string>();
  const pos = (e: any) => {
    const c = canvas.current!, r = c.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: ((p.clientX - r.left) * c.width) / r.width, y: ((p.clientY - r.top) * c.height) / r.height };
  };
  const start = (e: any) => { drawing.current = true; const ctx = canvas.current!.getContext("2d")!; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const move = (e: any) => {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = canvas.current!.getContext("2d")!;
    ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.strokeStyle = "#111";
    const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); setDirty(true); setSaved(undefined); onSaved(undefined);
  };
  const clear = () => { const c = canvas.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); setDirty(false); setSaved(undefined); onSaved(undefined); };
  const save = () => canvas.current!.toBlob(async (blob) => {
    if (!blob) return;
    const fd = new FormData();
    fd.append("file", blob, "signature.png");
    try {
      const r = await api.returns.post("/files", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setSaved(r.data.id);
      onSaved(r.data.id);
      message.success("บันทึกลายเซ็นแล้ว");
    } catch {
      message.error("บันทึกลายเซ็นไม่ได้");
    }
  }, "image/png");
  return (
    <div>
      <canvas ref={canvas} width={600} height={200} style={{ width: "100%", maxWidth: 600, height: 160, border: "1px dashed #aaa", borderRadius: 6, background: "#fff", touchAction: "none" }}
        onMouseDown={start} onMouseMove={move} onMouseUp={() => (drawing.current = false)} onMouseLeave={() => (drawing.current = false)}
        onTouchStart={start} onTouchMove={move} onTouchEnd={() => (drawing.current = false)} />
      <Space style={{ marginTop: 4 }}>
        <Button size="small" onClick={clear}>ล้าง</Button>
        <Button size="small" type="primary" disabled={!dirty || !!saved} onClick={save}>{saved ? "บันทึกลายเซ็นแล้ว ✓" : "บันทึกลายเซ็น"}</Button>
      </Space>
    </div>
  );
}

// ค้นลูกค้าจาก core (ชื่อร้าน / รหัส / รหัส MemberSoft)
export function CustomerPicker({ value, onChange, style }: { value?: string; onChange?: (cusId: string, c?: { cusId: string; name: string }) => void; style?: React.CSSProperties }) {
  const api = usePif();
  const [opts, setOpts] = useState<{ cusId: string; name: string }[]>([]);
  const timer = useRef<any>(null);
  const search = (text: string) => {
    clearTimeout(timer.current);
    if (!text || text.trim().length < 2) return;
    timer.current = setTimeout(async () => {
      const q = new URLSearchParams();
      ["storeName", "cusId", "cusIdMembersoft"].forEach((f, i) => {
        q.set(`query[OR][${i}][${f}][contains]`, text.trim());
        q.set(`query[OR][${i}][${f}][mode]`, "insensitive");
      });
      q.set("take", "20");
      q.set("sorter[field]", "cusId");
      q.set("sorter[order]", "asc");
      try {
        const r = await api.core.get(`/api/customer?${q}`);
        setOpts((r.data?.data || []).map((c: any) => ({ cusId: c.cusId, name: c.storeName || `${c.firstName || ""} ${c.lastName || ""}`.trim() || c.cusId })));
      } catch {
        setOpts([]);
      }
    }, 300);
  };
  return (
    <Select showSearch value={value} filterOption={false} onSearch={search} placeholder="พิมพ์ชื่อร้าน / รหัสลูกค้า" style={style || { width: "100%" }}
      notFoundContent="พิมพ์อย่างน้อย 2 ตัวอักษร" options={opts.map((c) => ({ value: c.cusId, label: `${c.name} (${c.cusId})` }))}
      onChange={(v) => onChange?.(v, opts.find((c) => c.cusId === v))} />
  );
}
