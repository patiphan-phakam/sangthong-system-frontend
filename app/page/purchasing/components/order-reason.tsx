"use client";
// เหตุผลที่สั่งต่างจากจำนวนแนะนำ (สั่งเกินต้องใส่เสมอ) + ย้อนดูรอบก่อนที่สั่งเกิน
import { tr } from "@/app/lib/pif/i18n";
import { AutoComplete, Tag, Typography } from "antd";
import Link from "next/link";
import { day, qty } from "@/app/lib/pif/labels";

// เก็บค่าเป็นภาษาไทยเสมอ (เป็นข้อมูล) แสดงตามภาษาหน้าจอ
const REASONS = [tr("คาดว่าของจะขาดในอนาคต"), tr("ราคาจะขึ้น"), tr("สั่งให้ถึงดีล/โปร"), tr("เตรียมช่วงขายดี"), tr("ลูกค้าสั่งล่วงหน้า"), tr("สินค้าใหม่")];
const REASON_LABELS = [tr("คาดว่าของจะขาดในอนาคต"), tr("ราคาจะขึ้น"), tr("สั่งให้ถึงดีล/โปร"), tr("เตรียมช่วงขายดี"), tr("ลูกค้าสั่งล่วงหน้า"), tr("สินค้าใหม่")];

export function ReasonInput({ value, onChange, over, suggested }: { value?: string; onChange?: (v: string) => void; over: boolean; suggested: number }) {
  return (
    <AutoComplete
      size="small"
      style={{ width: "100%", minWidth: 180 }}
      value={value}
      onChange={(v) => onChange?.((v || "").slice(0, 300))}
      status={value?.trim() ? undefined : "warning"}
      placeholder={over ? tr("สั่งเกินแนะนำ ({0}) — เหตุผล", qty(suggested)) : tr("ต่างจากแนะนำ ({0}) — เหตุผล", qty(suggested))}
      options={REASONS.map((r, i) => ({ value: r, label: REASON_LABELS[i] }))}
    />
  );
}

// รอบก่อนที่สั่งเกิน: วันที่ · สั่งเท่าไรจากที่แนะนำ · เหตุผล · ใบไหน (row.lastOver จาก GET /reorder)
export function LastOver({ over }: { over: any }) {
  if (!over) return null;
  return (
    <div style={{ fontSize: 12, lineHeight: 1.5, textAlign: "left", background: "#f9f0ff", borderRadius: 4, padding: "2px 6px", marginTop: 4 }}>
      <span style={{ color: "#531dab" }}>{tr("รอบก่อนสั่งเกิน: {0} จากแนะนำ {1} {2}", qty(over.qty), qty(over.suggested), over.unitName)}</span>
      <div><b>{over.reason}</b></div>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{day(over.at)} · <Link href={`/page/purchasing/pos/${over.poId}`}>{over.poNo}</Link> · {over.by}</Typography.Text>
    </div>
  );
}

// ป้ายบนบรรทัด PO: สั่งเกิน/น้อยกว่าแนะนำ + เหตุผล (l = บรรทัดจาก API)
export function OrderReasonNote({ line: l }: { line: any }) {
  if (!l.orderReason) return null;
  const s = l.suggestedBase === null || l.suggestedBase === undefined ? null : Number(l.suggestedBase) / l.unitNum;
  const q = Number(l.qtyBase) / l.unitNum;
  return (
    <div style={{ fontSize: 12 }}>
      {s !== null && <Tag color={q > s ? "purple" : "default"}>{q > s ? tr("สั่งเกินแนะนำ {0} → {1}", qty(s), qty(q)) : tr("ต่างจากแนะนำ {0} → {1}", qty(s), qty(q))}</Tag>}
      {l.orderReason}{l.coverAfter !== null && l.coverAfter !== undefined && <Typography.Text type="secondary" style={{ fontSize: 12 }}> · {tr("สั่งแล้วใช้ได้ {0} เดือน", Number(l.coverAfter))}</Typography.Text>}
    </div>
  );
}
