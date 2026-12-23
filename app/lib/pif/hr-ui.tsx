"use client";
// ส่วนที่ใช้ร่วมกันของหน้า HR (service hr — /svc/hr): กล้องหน้า, ตำแหน่ง GPS, รหัสเครื่อง
import { tr } from "@/app/lib/pif/i18n";
import { Button, Space, Typography } from "antd";
import { CameraOutlined, ReloadOutlined } from "@ant-design/icons";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

export const KIND_LABEL: Record<string, string> = { in: tr("เข้างาน"), break_start: tr("เริ่มพัก"), break_end: tr("จบพัก"), out: tr("ออกงาน") };
export const SOURCE_LABEL: Record<string, string> = { self: tr("ลงเอง"), proxy: tr("ลงแทน"), correction: tr("แก้เวลา") };
export const STATUS_COLOR: Record<string, string> = { present: "green", late: "orange", absent: "red", not_yet: "default", working: "blue", incomplete: "volcano", off: "default", holiday: "cyan", leave: "purple", leave_pending: "magenta" };
export const STATUS_LABEL: Record<string, string> = { off: tr("วันหยุด"), holiday: tr("วันหยุดบริษัท"), not_yet: tr("ยังไม่มา"), present: tr("มา"), late: tr("สาย"), absent: tr("ขาด"), working: tr("กำลังทำงาน"), incomplete: tr("ไม่ได้ลงออก"), leave: tr("ลา"), leave_pending: tr("ลา (รออนุมัติ)") };
export const hhmm = (d?: string | null) => (d ? new Date(d).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "-");

// รหัสเครื่อง: สุ่มครั้งแรกแล้วเก็บในเบราว์เซอร์นี้ (ล้างข้อมูลเว็บ = ต้องขอผูกเครื่องใหม่)
export function deviceKey(): string {
  const K = "hr.deviceKey";
  let k = localStorage.getItem(K);
  if (!k) {
    const a = new Uint8Array(24);
    crypto.getRandomValues(a);
    k = Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(K, k);
  }
  return k;
}
export const deviceLabel = () => {
  const ua = navigator.userAgent;
  const m = /\(([^)]+)\)/.exec(ua);
  return (m ? m[1] : ua).slice(0, 180);
};

export type Pos = { lat: number; lng: number; accuracy: number; at: number };
// ตำแหน่งปัจจุบัน (ขอความแม่นยำสูง, ไม่ใช้ค่าเก่าเกิน 10 วิ)
export function getPosition(): Promise<Pos> {
  return new Promise((ok, fail) => {
    if (!navigator.geolocation) return fail(new Error(tr("เบราว์เซอร์นี้ไม่รองรับตำแหน่ง")));
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy), at: Date.now() }),
      (e) => fail(new Error(e.code === 1 ? tr("ไม่ได้อนุญาตให้ใช้ตำแหน่ง — เปิดสิทธิ์ตำแหน่งของเบราว์เซอร์") : tr("หาตำแหน่งไม่ได้ — เปิด GPS แล้วลองใหม่"))),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  });
}

export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = 6371000, rad = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * r * Math.asin(Math.min(1, Math.sqrt(h))));
}

// กล้องหน้า: แสดงภาพสด แล้ว capture() คืน data URL jpeg ย่อ (กว้าง ≤ 480px)
export type FaceCameraRef = { capture: () => string | null };
export const FaceCamera = forwardRef<FaceCameraRef, { height?: number }>(function FaceCamera({ height = 260 }, ref) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [err, setErr] = useState("");
  const [on, setOn] = useState(false);
  const start = useCallback(async () => {
    setErr("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(tr("เบราว์เซอร์นี้ไม่รองรับกล้อง (ต้องเปิดผ่าน https)"));
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } }, audio: false });
      if (video.current) {
        video.current.srcObject = stream.current;
        await video.current.play().catch(() => undefined);
      }
      setOn(true);
    } catch (e: any) {
      setErr(e?.name === "NotAllowedError" ? tr("ไม่ได้อนุญาตให้ใช้กล้อง — เปิดสิทธิ์กล้องของเบราว์เซอร์") : e?.message || tr("เปิดกล้องไม่ได้"));
      setOn(false);
    }
  }, []);
  useEffect(() => {
    start();
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, [start]);
  useImperativeHandle(ref, () => ({
    capture: () => {
      const v = video.current;
      if (!v || !on || !v.videoWidth) return null;
      const w = Math.min(480, v.videoWidth), h = Math.round((v.videoHeight * w) / v.videoWidth);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")!.drawImage(v, 0, 0, w, h);
      return c.toDataURL("image/jpeg", 0.7);
    },
  }), [on]);
  return (
    <div style={{ textAlign: "center" }}>
      <video ref={video} playsInline muted style={{ width: "100%", maxWidth: 360, height, objectFit: "cover", background: "#111", borderRadius: 12, transform: "scaleX(-1)", display: on ? "inline-block" : "none" }} />
      {!on && (
        <Space direction="vertical" style={{ padding: 24 }}>
          <CameraOutlined style={{ fontSize: 32 }} />
          {err && <Typography.Text type="danger">{err}</Typography.Text>}
          <Button icon={<ReloadOutlined />} onClick={start}>{tr("เปิดกล้อง")}</Button>
        </Space>
      )}
    </div>
  );
});
