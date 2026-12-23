"use client";
// แถวตัวเลขสรุปหัวหน้า (ยอดค้าง / เกินกำหนด ฯลฯ) — ตัวหลักใหญ่ ตัวรองเล็ก ไม่ให้ทุกตัวเด่นเท่ากัน (ดู docs/ui-guidelines.md)
// tone "danger" = สีแดง (ใส่เฉพาะเมื่อค่ามีความหมายว่าค้าง/เกิน เช่น เกินกำหนด > 0)
import { UI } from "@/config/theme";
import React from "react";

export interface StatItem {
  title: React.ReactNode;
  value: React.ReactNode;
  major?: boolean;
  tone?: "danger" | "warning";
  hint?: React.ReactNode;
}

export function StatRow({ items, loading }: { items: StatItem[]; loading?: boolean }) {
  return (
    <div className="flex flex-wrap items-end gap-x-8 gap-y-3" aria-busy={loading}>
      {items.map((it, i) => (
        <div key={i} className="min-w-0">
          <div style={{ fontSize: 13, color: UI.textSecondary }}>{it.title}</div>
          <div
            className="tnum"
            style={{
              fontSize: it.major ? 26 : 18,
              fontWeight: it.major ? 600 : 400,
              lineHeight: 1.3,
              color: it.tone === "danger" ? UI.danger : it.tone === "warning" ? UI.warning : UI.text,
              opacity: loading ? 0.45 : 1,
            }}
          >
            {it.value}
          </div>
          {it.hint && <div style={{ fontSize: 12, color: UI.textSecondary }}>{it.hint}</div>}
        </div>
      ))}
    </div>
  );
}
