"use client";
// ตัวช่วยตารางตามแนวกลาง (docs/ui-guidelines.md)
import { Empty } from "antd";
import React from "react";
import { LoadError } from "@/app/lib/pif/load-state";

// แถวที่คลิกเปิดรายละเอียด — เมาส์ + คีย์บอร์ด (Tab มาที่แถว แล้ว Enter / Space)
// ใช้: <Table onRow={(r) => openRow(() => setCode(r.code))} rowClassName={() => "row-clickable"} />
export const openRow = (open: () => void) => ({
  onClick: open,
  tabIndex: 0,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return; // ไม่แย่ง Enter จากปุ่ม/ช่องในแถว
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  },
});

// ข้อความตอนตารางว่าง: โหลดไม่สำเร็จ → บอกสาเหตุ + ลองใหม่ (ไม่แสดงเหมือน "ไม่มีข้อมูล")
export const tableEmpty = (load: { error?: string; reload: () => void }, empty: React.ReactNode) => ({
  emptyText: load.error ? <LoadError error={load.error} onRetry={load.reload} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} />,
});
