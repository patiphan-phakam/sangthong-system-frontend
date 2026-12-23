"use client";
// เมนูข้าง (ใช้ทั้งแถบซ้ายบนจอใหญ่และลิ้นชักบนมือถือ)
// - กางได้ทีละกลุ่ม: เปิดกลุ่มใหม่ = กลุ่มเดิมหุบ (เมนูไม่ยาวขึ้นเรื่อยๆ) · เปลี่ยนหน้า = กางกลุ่มของหน้านั้น
// - หัวกลุ่มที่กดค้างอยู่ที่เดิมระหว่างกลุ่มอื่นหุบ (ไม่เด้งหนีจากเมาส์/นิ้ว)
// - รายการของหน้าปัจจุบันเลื่อนมาให้เห็นในแถบเมนูเสมอ
import React, { useEffect, useRef, useState } from "react";
import { Menu } from "antd";
import { menuKeysFor, menuSider } from "@/config/menu";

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
    </div>
  );
}
