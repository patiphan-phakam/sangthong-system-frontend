"use client";
import { Card } from "antd";
import React from "react";

// หัวหน้าแบบเดียวกับหน้าเดิมของระบบ (ชื่อหน้า ซ้าย / ปุ่ม ขวา)
export function PageCard({ title, extra, children }: { title: React.ReactNode; extra?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Card
      styles={{ body: { padding: 15 } }}
      style={{ marginBottom: 12 }}
      title={
        <div className="flex justify-between items-center" style={{ padding: "10px 0" }}>
          <div className="font-bold text-2xl">{title}</div>
          <div className="flex items-center gap-2">{extra}</div>
        </div>
      }
    >
      {children}
    </Card>
  );
}
