"use client";
// เมนูข้าง (ใช้ทั้งแถบซ้ายบนจอใหญ่และลิ้นชักบนมือถือ)
// - กางได้ทีละกลุ่ม: เปิดกลุ่มใหม่ = กลุ่มเดิมหุบ (เมนูไม่ยาวขึ้นเรื่อยๆ) · เปลี่ยนหน้า = กางกลุ่มของหน้านั้น
// - หัวกลุ่มที่กดค้างอยู่ที่เดิมระหว่างกลุ่มอื่นหุบ (ไม่เด้งหนีจากเมาส์/นิ้ว)
// - รายการของหน้าปัจจุบันเลื่อนมาให้เห็นในแถบเมนูเสมอ
// - ช่องค้นหาเมนูด้านบน: พิมพ์แล้วขึ้นรายการทันที (เฉพาะหน้าที่มีสิทธิ์) · ↑↓ เลือก Enter เปิด Esc ล้าง · กด / หรือ Ctrl+K เพื่อไปที่ช่องค้นหา
import React, { useEffect, useRef, useState } from "react";
import { Empty, Input, Menu, Typography } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { menuKeysFor, menuSearch, menuSider } from "@/config/menu";
import { tr } from "@/app/lib/pif/i18n";

const ANIM_MS = 400; // ยาวกว่า animation กาง/หุบของ antd (~0.3s)

// กล่องที่เลื่อนได้จริงตัวแรกเหนือ element (แถบซ้าย = .ant-layout-sider, มือถือ = body ของลิ้นชัก)
function scrollerOf(el: HTMLElement | null): HTMLElement | null {
  let n = el?.parentElement || null;
  while (n && n !== document.body) {
    const oy = getComputedStyle(n).overflowY;
    if (oy === "auto" || oy === "scroll") return n;
    n = n.parentElement;
  }
  return null;
}

// ตรึงตำแหน่ง element บนจอไว้ระหว่าง animation โดยเลื่อนกล่องเมนูชดเชย
function pin(el: HTMLElement) {
  const box = scrollerOf(el);
  if (!box) return;
  const top0 = el.getBoundingClientRect().top;
  const end = performance.now() + ANIM_MS;
  const step = () => {
    const d = el.getBoundingClientRect().top - top0;
    if (Math.abs(d) >= 1) box.scrollTop += d;
    if (performance.now() < end) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function SideMenu({
  user,
  pathname,
  collapsed,
  onNavigate,
}: {
  user: any;
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const keys = menuKeysFor(pathname);
  const group = keys.open[0];
  const [open, setOpen] = useState<string[]>(keys.open);
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const search = useRef<any>(null);
  const hits = q.trim() ? menuSearch(user, q) : null;

  // ปุ่มลัดไปที่ช่องค้นหา: "/" (เมื่อไม่ได้พิมพ์อยู่ในช่องอื่น) หรือ Ctrl/⌘+K — เฉพาะเมนูที่เห็นอยู่บนจอ
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      const want = ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing);
      if (!want || !root.current || root.current.offsetParent === null) return;
      e.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (key: string) => {
    setQ("");
    onNavigate?.();
    router.push(`/page/${key}`);
  };

  useEffect(() => {
    if (group) setOpen([group]);
  }, [group]);

  // หลังเปลี่ยนหน้า: ให้รายการที่ไฮไลต์อยู่ในกรอบเมนู (เลื่อนเฉพาะกล่องเมนู ไม่เลื่อนหน้า)
  const selected = keys.selected[0];
  useEffect(() => {
    const t = setTimeout(() => {
      const item = root.current?.querySelector<HTMLElement>(".ant-menu-item-selected");
      const box = scrollerOf(item || null);
      if (!item || !box) return;
      const r = item.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (r.top < b.top) box.scrollTop -= b.top - r.top + 8;
      else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 8;
    }, ANIM_MS);
    return () => clearTimeout(t);
  }, [selected]);

  return (
    <div
      ref={root}
      onClickCapture={(e) => {
        const title = (e.target as HTMLElement).closest<HTMLElement>(".ant-menu-submenu-title");
        if (title) pin(title);
      }}
    >
      {!collapsed && (
        <div style={{ padding: "0 12px 8px", position: "sticky", top: 0, zIndex: 2, background: "#fff" }}>
          <Input
            ref={search}
            allowClear
            size="middle"
            prefix={<SearchOutlined style={{ color: "#8c8c8c" }} />}
            placeholder={tr("ค้นหาเมนู")}
            value={q}
            onChange={(e) => { setQ(e.target.value); setCursor(0); }}
            onKeyDown={(e) => {
              if (!hits) return;
              if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, hits.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
              else if (e.key === "Enter" && hits[cursor]) { e.preventDefault(); go(hits[cursor].key); }
              else if (e.key === "Escape") { e.preventDefault(); setQ(""); }
            }}
          />
        </div>
      )}
      {hits && !collapsed ? (
        hits.length ? (
          <Menu
            mode="inline"
            selectedKeys={hits[cursor] ? [hits[cursor].key] : []}
            style={{ borderRight: 0 }}
            onClick={() => { setQ(""); onNavigate?.(); }}
            items={hits.map((h) => ({
              key: h.key,
              icon: h.icon,
              style: { height: "auto", lineHeight: 1.35, paddingTop: 6, paddingBottom: 6 },
              label: (
                <Link href={`/page/${h.key}`} title={h.label} style={{ display: "block", whiteSpace: "normal" }}>
                  <div>{h.label}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 11 }}>{h.section ? `${h.group} › ${h.section}` : h.group}</Typography.Text>
                </Link>
              ),
            }))}
          />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ไม่พบเมนู")} />
        )
      ) : (
      <Menu
        mode="inline"
        selectedKeys={keys.selected}
        openKeys={collapsed ? undefined : open}
        onOpenChange={(next) => {
          const added = next.find((k) => !open.includes(k));
          setOpen(added ? [added] : next.filter((k) => open.includes(k)));
        }}
        onClick={() => onNavigate?.()}
        style={{ borderRight: 0 }}
        items={menuSider(user)}
      />
      )}
    </div>
  );
}
