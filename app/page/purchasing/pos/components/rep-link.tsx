"use client";
// ออกลิงก์ให้ผู้แทน (ไม่ต้อง login) — ใช้ในหน้า PO และหน้าส่งผู้แทน
import { tr } from "@/app/lib/pif/i18n";
import { CopyOutlined, EyeOutlined, LinkOutlined } from "@ant-design/icons";
import { Alert, Button, Input, message, Select, Space, Typography } from "antd";
import { useState } from "react";
import { copyText } from "@/app/lib/pif/clipboard";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";

export function RepLinkBox({ reps }: { reps: any[] }) {
  const api = usePif();
  const [picked, setPicked] = useState<string>();
  const [url, setUrl] = useState<string>();
  const repId = picked || reps[0]?.id;
  const { data: links, reload } = useLoad<any[]>(() => (api.ready && repId ? api.purchasing.get("/rep-links", { params: { repId } }) : null), [api, repId]);
  const active = (links || []).find((l) => l.purpose === "po" && !l.revokedAt && (!l.expiresAt || new Date(l.expiresAt) > new Date()));
  if (!reps.length) return <Alert type="warning" showIcon message={tr("PO นี้ยังไม่ได้ระบุแผนก หรือแผนกยังไม่มีเซลล์ — เพิ่มที่หน้าผู้ขาย")} />;
  const make = async () => {
    const r = await run<any>(api.purchasing.post("/rep-links", { repId, purpose: "po" }), tr("ออกลิงก์แล้ว"));
    if (r) { setUrl(`${window.location.origin}${r.path}`); reload(); }
  };
  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      <Space wrap>
        <Select value={repId} onChange={(v) => { setPicked(v); setUrl(undefined); }} style={{ minWidth: 280 }} options={reps.map((r) => ({ value: r.id, label: `${r.name}${r.phone ? ` · ${r.phone}` : ""}${r.lineId ? ` · LINE ${r.lineId}` : ""}` }))} />
        <Button type={url ? "default" : "primary"} icon={<LinkOutlined />} onClick={make}>{tr("ออกลิงก์ (อายุ 30 วัน)")}</Button>
      </Space>
      {!url && active && <Typography.Text type="secondary">{tr("ผู้แทนคนนี้มีลิงก์เดิมที่ใช้ได้ถึง {0} — เปิดลิงก์เดิมก็เห็น PO ใบใหม่ ไม่ต้องออกใหม่ก็ได้", dateTime(active.expiresAt))}</Typography.Text>}
      {url && (
        <>
          <Input.TextArea value={url} autoSize readOnly />
          <Space wrap>
            <Button type="primary" icon={<CopyOutlined />} onClick={() => copyText(url).then(() => message.success(tr("คัดลอกแล้ว — ส่งทาง LINE ได้เลย")))}>{tr("คัดลอกลิงก์")}</Button>
            <Button icon={<EyeOutlined />} href={url} target="_blank">{tr("เปิดดูแบบที่ผู้แทนเห็น")}</Button>
          </Space>
          <Typography.Text type="secondary">{tr("ลิงก์นี้แสดงครั้งเดียว ระบบไม่เก็บตัวจริง · ผู้แทนเห็นทุก PO ที่ส่งให้แผนกนี้")}</Typography.Text>
        </>
      )}
    </Space>
  );
}

// เซลล์ที่เกี่ยวกับ PO: แผนกของใบ (หรือทุกแผนกถ้าไม่ระบุ)
export const repsOf = (supplier: any, departmentId?: string | null) =>
  ((supplier?.departments || []) as any[]).filter((d) => !departmentId || d.id === departmentId).flatMap((d) => d.reps || []);
