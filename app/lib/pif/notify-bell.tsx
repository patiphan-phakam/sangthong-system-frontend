"use client";
// กระดิ่งแจ้งเตือนกลาง (service notify — /svc/notify): จำนวนที่ยังไม่อ่าน · รายการ ยังไม่อ่าน/ทั้งหมด · กดแล้วไปหน้าที่เกี่ยวข้อง (นับว่าอ่าน)
// เรื่องมาจากทุก service (PO/รับของรออนุมัติ, CN, แจ้งเตือนราคา, เจ้าหนี้ครบกำหนด, รถ ฯลฯ) เห็นเฉพาะที่มีสิทธิ์ทำ — เรื่องที่ทำเสร็จแล้วหายเอง
// ไม่ยิง API วนทุกนาที (VAL-0010 N-07): เปิดสายสดเส้นเดียวต่อแท็บ (GET /notifications/stream, Server-Sent Events) ให้ server ส่งตัวเลขมาเฉพาะตอนเปลี่ยน
// รายการโหลดเฉพาะตอนเปิดกระดิ่ง/อยู่หน้าแจ้งเตือน และโหลดใหม่เมื่อสายสดบอกว่ามีเปลี่ยน
import { tr } from "@/app/lib/pif/i18n";
import { BellOutlined, CheckOutlined } from "@ant-design/icons";
import { Badge, Button, Empty, List, Popover, Segmented, Space, Spin, Tag, Tooltip } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { usePif } from "./api";

export interface NotifyItem { id: string; service: string; kind: string; level: string; title: string; detail: string; link: string; read: boolean; notifiedAt: string }

export const NOTIFY_LEVEL: Record<string, { label: string; color: string }> = {
  overdue: { label: tr("เลยกำหนด"), color: "red" },
  due: { label: tr("รอดำเนินการ"), color: "volcano" },
  soon: { label: tr("ใกล้ถึง"), color: "gold" },
};
export const NOTIFY_SERVICE: Record<string, string> = { purchasing: tr("จัดซื้อ"), finance: tr("การเงิน"), returns: tr("คืนสินค้า"), master: tr("ข้อมูลหลัก"), fleet: tr("ระบบรถ"), inventory: tr("คลัง"), sales: tr("หน้าร้าน"), hr: tr("HR") };

export function ago(s: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(s).getTime()) / 60000));
  if (m < 1) return tr("เมื่อสักครู่");
  if (m < 60) return tr("{0} นาทีที่แล้ว", m);
  if (m < 1440) return tr("{0} ชม.ที่แล้ว", Math.floor(m / 60));
  return tr("{0} วันที่แล้ว", Math.floor(m / 1440));
}

// ---------- สายสด: 1 เส้นต่อแท็บ ใช้ร่วมกันทั้งกระดิ่งและหน้าแจ้งเตือน ----------
export interface NotifyCount { unread: number; total: number; latest: number }
const stream = {
  count: undefined as NotifyCount | undefined,
  token: undefined as string | undefined,
  ctrl: undefined as AbortController | undefined,
  retry: undefined as ReturnType<typeof setTimeout> | undefined,
  wait: 10_000,
  subs: new Set<(c: NotifyCount) => void>(),
};

function streamStart(token: string) {
  if (stream.token === token && stream.ctrl) return;
  streamStop();
  stream.token = token;
  const ctrl = (stream.ctrl = new AbortController());
  const again = () => {
    if (ctrl.signal.aborted) return;
    stream.ctrl = undefined;
    stream.retry = setTimeout(() => stream.token && streamStart(stream.token), stream.wait);
    stream.wait = Math.min(stream.wait * 2, 120_000); // หลุดบ่อย = รอนานขึ้น (สูงสุด 2 นาที)
  };
  (async () => {
    const r = await fetch("/svc/notify/notifications/stream", { headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, signal: ctrl.signal, cache: "no-store" });
    if (!r.ok || !r.body) throw new Error(String(r.status));
    stream.wait = 10_000;
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const lines = block.split("\n");
        if (!lines.includes("event: count")) continue;
        const data = lines.find((l) => l.startsWith("data: "));
        if (!data) continue;
        try {
          stream.count = JSON.parse(data.slice(6));
          stream.subs.forEach((f) => f(stream.count!));
        } catch { /* ข้าม */ }
      }
    }
  })().then(again, again);
}

function streamStop() {
  stream.ctrl?.abort();
  stream.ctrl = undefined;
  if (stream.retry) clearTimeout(stream.retry);
  stream.retry = undefined;
}

// ตัวเลขยังไม่อ่าน/ทั้งหมด — เปิดสายสดเมื่อมี token (ต่อใหม่เองเมื่อ token เปลี่ยน/สายหลุด)
export function useNotifyCount(): NotifyCount | undefined {
  const { data: session } = useSession();
  const token = (session?.user as any)?.accessToken as string | undefined;
  const [count, setCount] = useState(stream.count);
  useEffect(() => {
    stream.subs.add(setCount);
    if (token) streamStart(token);
    return () => { stream.subs.delete(setCount); };
  }, [token]);
  return count;
}

// รายการ (ใช้ร่วมกันระหว่างกระดิ่งกับหน้ารวมแจ้งเตือน) — โหลดเมื่อ active และเมื่อสายสดบอกว่ามีเปลี่ยน เท่านั้น
export function useNotifications(filter: "unread" | "all", active: boolean) {
  const api = usePif();
  const count = useNotifyCount();
  const [data, setData] = useState<{ unread: number; total: number; items: NotifyItem[]; lastPollAt?: string; sources?: Record<string, any> }>();
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!api.ready) return;
    setLoading(true);
    try {
      const r = await api.notify.get("/notifications", { params: { filter, limit: 100 } });
      setData(r.data);
    } catch {
      /* notify ยังไม่เปิด — ไม่แสดงอะไร */
    }
    setLoading(false);
  }, [api, filter]);
  const sig = count ? `${count.unread}|${count.total}|${count.latest}` : "";
  useEffect(() => {
    if (active) load();
  }, [load, active, sig]);
  const mark = async (id: string, read: boolean) => {
    setData((d) => d && { ...d, unread: d.unread + (read ? -1 : 1), items: d.items.map((x) => (x.id === id ? { ...x, read } : x)) });
    await api.notify.post(`/notifications/${id}/${read ? "read" : "unread"}`).catch(() => undefined);
  };
  const readAll = async () => {
    await api.notify.post("/notifications/read-all").catch(() => undefined);
  };
  return { data, count, loading, load, mark, readAll };
}

export function NotifyList({ items, onOpen, onMark, compact }: { items: NotifyItem[]; onOpen: (n: NotifyItem) => void; onMark: (n: NotifyItem, read: boolean) => void; compact?: boolean }) {
  if (!items.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ไม่มีแจ้งเตือน")} />;
  return (
    <List
      size="small"
      dataSource={items}
      renderItem={(n) => (
        <List.Item
          style={{ cursor: "pointer", background: n.read ? undefined : "#f0f7ff", paddingLeft: 8, paddingRight: 8 }}
          onClick={() => onOpen(n)}
          actions={[
            <Tooltip key="m" title={n.read ? tr("ทำเป็นยังไม่อ่าน") : tr("ทำเป็นอ่านแล้ว")}>
              <Button size="small" type="text" icon={n.read ? <span style={{ fontSize: 10 }}>●</span> : <CheckOutlined />} onClick={(e) => { e.stopPropagation(); onMark(n, !n.read); }} />
            </Tooltip>,
          ]}
        >
          <Space direction="vertical" size={0} style={{ width: "100%" }}>
            <Space size={4} wrap>
              {!n.read && <Badge status="processing" />}
              <Tag color={NOTIFY_LEVEL[n.level]?.color} style={{ marginInlineEnd: 0 }}>{NOTIFY_LEVEL[n.level]?.label || n.level}</Tag>
              <Tag style={{ marginInlineEnd: 0 }}>{NOTIFY_SERVICE[n.service] || n.service}</Tag>
              <span style={{ fontWeight: n.read ? 400 : 600 }}>{n.title}</span>
            </Space>
            {n.detail && <span style={{ color: "#666", fontSize: 12 }}>{compact && n.detail.length > 90 ? n.detail.slice(0, 90) + "…" : n.detail}</span>}
            <span style={{ color: "#999", fontSize: 11 }}>{ago(n.notifiedAt)}</span>
          </Space>
        </List.Item>
      )}
    />
  );
}

export function NotifyBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"unread" | "all">("unread");
  const { data, count, loading, mark, readAll } = useNotifications(filter, open);
  const openItem = (n: NotifyItem) => {
    if (!n.read) mark(n.id, true);
    setOpen(false);
    router.push(n.link);
  };
  const unread = count?.unread ?? 0;
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomRight"
      title={
        <Space style={{ width: "100%", justifyContent: "space-between" }}>
          <span>{tr("แจ้งเตือน")}</span>
          <Space size={4}>
            <Segmented size="small" value={filter} onChange={(v) => setFilter(v as any)} options={[{ value: "unread", label: tr("ยังไม่อ่าน {0}", unread) }, { value: "all", label: tr("ทั้งหมด {0}", count?.total ?? 0) }]} />
            <Button size="small" type="link" disabled={!unread} onClick={readAll}>{tr("อ่านทั้งหมด")}</Button>
          </Space>
        </Space>
      }
      content={
        <div style={{ width: 460, maxHeight: 460, overflow: "auto" }}>
          <Spin spinning={loading && !data}>
            <NotifyList compact items={(data?.items || []).slice(0, 30)} onOpen={openItem} onMark={(n, r) => mark(n.id, r)} />
          </Spin>
          <div style={{ textAlign: "center", paddingTop: 6 }}>
            <Link href="/page/notifications" onClick={() => setOpen(false)}>{tr("ดูแจ้งเตือนทั้งหมด")}</Link>
          </div>
        </div>
      }
    >
      <Badge count={unread} size="small" overflowCount={99} offset={[-2, 2]}>
        <Button type="text" shape="circle" aria-label={tr("แจ้งเตือน")} icon={<BellOutlined style={{ fontSize: 18, color: "white" }} />} />
      </Badge>
    </Popover>
  );
}
