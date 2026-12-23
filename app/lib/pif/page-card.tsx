"use client";
import { Card } from "antd";
import React from "react";

// หัวหน้าแบบเดียวกับหน้าเดิมของระบบ (ชื่อหน้า ซ้าย / ปุ่ม ขวา)
// มือถือ: ชื่อเล็กลง ปุ่มขึ้นบรรทัดใหม่ได้ ไม่เบียดชื่อ · title ว่าง = การ์ดไม่มีหัว (ไม่ต้องส่ง " ")
export function PageCard({ title, extra, children }: { title?: React.ReactNode; extra?: React.ReactNode; children?: React.ReactNode }) {
  const hasTitle = !!title && !(typeof title === "string" && !title.trim());
  return (
    <Card
      styles={{ body: { padding: 16 } }}
      style={{ marginBottom: 12 }}
      title={
        hasTitle || extra ? (
          <div className="flex flex-wrap justify-between items-center gap-x-3 gap-y-2 py-2">
            <h1 className="m-0 font-semibold text-lg md:text-2xl leading-snug whitespace-normal">{title}</h1>
            {extra && <div className="flex flex-wrap items-center gap-2">{extra}</div>}
          </div>
        ) : undefined
      }
    >
      {children}
    </Card>
  );
}
