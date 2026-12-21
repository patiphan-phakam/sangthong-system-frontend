"use client";
// ไฟล์ของ service partner (รูปสินค้าที่ผู้แทนเสนอ / เอกสาร-สัญญา) ฝั่งร้าน — ต้องแนบ token จึงโหลดเป็น blob ก่อนแสดง
import { usePif } from "@/app/lib/pif/api";
import { FilePdfOutlined } from "@ant-design/icons";
import { Button, Image } from "antd";
import { useEffect, useState } from "react";

export function AuthFile({ f, size = 96 }: { f: any; size?: number }) {
  const api = usePif();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!api.ready) return;
    let u: string | undefined;
    api.partner.get(`/files/${f.id}`, { responseType: "blob" }).then((r) => setUrl((u = URL.createObjectURL(r.data)))).catch(() => undefined);
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [api, f.id]);
  if (f.contentType === "application/pdf") return <Button icon={<FilePdfOutlined />} disabled={!url} onClick={() => window.open(url, "_blank")}>{f.filename}</Button>;
  return url ? <Image src={url} width={size} height={size} style={{ objectFit: "cover", borderRadius: 8 }} alt={f.filename} /> : <div style={{ width: size, height: size, borderRadius: 8, background: "#f5f5f5" }} />;
}

