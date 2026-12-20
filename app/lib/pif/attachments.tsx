"use client";
// ไฟล์แนบ (รูป / PDF): แสดง, อัปโหลด, ผูกกับเอกสาร (ข้อตกลง, rebate, PO) — ใช้ endpoint กลาง /attachments ของ purchasing
import { repApi, repUrl } from "@/app/lib/pif/rep-api";
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, FilePdfOutlined, LoadingOutlined, PaperClipOutlined } from "@ant-design/icons";
import { Button, Image, message, Popconfirm, Space, Tag } from "antd";
import { useRef, useState } from "react";
import { run, usePif } from "./api";
import { AuthImage } from "./returns-ui";

export interface AttachmentItem { id?: string; fileId: string; mime?: string | null; name?: string | null; kind?: string; uploadedBy?: string; uploadedAt?: string }

// รูป = ภาพย่อ (กดดูใหญ่ได้) · PDF = ปุ่มเปิดในแท็บใหม่ (ต้องแนบ token จึงโหลดเป็น blob ก่อน)
export function FileThumb({ item, size = 64 }: { item: AttachmentItem; size?: number }) {
  const api = usePif();
  if (item.mime === "application/pdf") {
    const open = async () => {
      try {
        const r = await api.purchasing.get(`/files/${item.fileId}`, { responseType: "blob" });
        window.open(URL.createObjectURL(r.data), "_blank");
      } catch {
        message.error(tr("เปิดไฟล์ไม่ได้"));
      }
    };
    return <Button size="small" icon={<FilePdfOutlined />} onClick={open}>{item.name || tr("เอกสาร PDF")}</Button>;
  }
  return <AuthImage id={item.fileId} size={size} service="purchasing" />;
}

export function AttachmentList({ items, onRemove, size = 64 }: { items?: AttachmentItem[]; onRemove?: (a: AttachmentItem) => void; size?: number }) {
  if (!items?.length) return <span style={{ color: "#999" }}>{tr("ยังไม่มีไฟล์แนบ")}</span>;
  return (
    <Image.PreviewGroup>
      <Space size={8} wrap align="start">
        {items.map((a) => (
          <div key={a.id || a.fileId} style={{ position: "relative" }}>
            <FileThumb item={a} size={size} />
            {onRemove && (
              <Popconfirm title={tr("ลบไฟล์แนบนี้?")} okText={tr("ลบ")} cancelText={tr("ไม่ลบ")} onConfirm={() => onRemove(a)}>
                <Button size="small" danger type="primary" shape="circle" icon={<DeleteOutlined />} style={{ position: "absolute", top: -8, right: -8 }} />
              </Popconfirm>
            )}
          </div>
        ))}
      </Space>
    </Image.PreviewGroup>
  );
}

// เลือกไฟล์ → อัปโหลด → เรียก onUploaded(ไฟล์ที่ได้) ; mode "public" = ผู้แทนผ่านลิงก์ (ไม่ต้อง login)
export function FilePicker({ onUploaded, label = tr("แนบรูป / เอกสาร"), publicToken, disabled }: { onUploaded: (files: { id: string; mime: string; name: string }[]) => void | Promise<void>; label?: string; publicToken?: string; disabled?: boolean }) {
  const api = usePif();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const out: { id: string; mime: string; name: string }[] = [];
    for (const f of Array.from(files).slice(0, 10)) {
      const fd = new FormData();
      fd.append("file", f);
      try {
        const r = publicToken
          ? await repApi.post(repUrl("rep-files", publicToken), fd)
          : await api.purchasing.post("/files", fd, { headers: { "Content-Type": "multipart/form-data" } });
        out.push({ id: r.data.id, mime: r.data.mime, name: f.name });
      } catch (e: any) {
        message.error(e?.response?.data?.message || tr("อัปโหลดไม่ได้"));
      }
    }
    if (out.length) await onUploaded(out);
    setBusy(false);
    if (ref.current) ref.current.value = "";
  };
  return (
    <>
      <input ref={ref} type="file" accept="image/*,application/pdf" multiple style={{ display: "none" }} onChange={(e) => pick(e.target.files)} />
      <Button icon={busy ? <LoadingOutlined /> : <PaperClipOutlined />} onClick={() => ref.current?.click()} disabled={busy || disabled}>{label}</Button>
    </>
  );
}

// ที่แนบของเอกสารที่มีอยู่แล้ว (ข้อตกลง / rebate / PO): แสดง + เพิ่ม + ลบ
export function AttachmentBox({ entityType, entityId, items, kind = "other", canEdit, onChanged }: { entityType: "po" | "supplier_agreement" | "rebate"; entityId: string; items?: AttachmentItem[]; kind?: string; canEdit?: boolean; onChanged: () => void }) {
  const api = usePif();
  const add = async (files: { id: string }[]) => {
    const r = await run(api.purchasing.post("/attachments", { entityType, entityId, photos: files.map((f) => ({ fileId: f.id, kind })) }), tr("แนบไฟล์แล้ว"));
    if (r) onChanged();
  };
  const remove = async (a: AttachmentItem) => {
    if (a.id && (await run(api.purchasing.delete(`/attachments/${a.id}`), tr("ลบไฟล์แนบแล้ว")))) onChanged();
  };
  return (
    <Space direction="vertical" size={6}>
      <AttachmentList items={items} onRemove={canEdit ? remove : undefined} />
      {canEdit && <FilePicker onUploaded={add} />}
    </Space>
  );
}

export const FileTags = ({ files }: { files: { id: string; mime: string; name: string }[] }) => (
  <Space size={4} wrap>{files.map((f) => <Tag key={f.id} icon={<PaperClipOutlined />}>{f.name}</Tag>)}</Space>
);
