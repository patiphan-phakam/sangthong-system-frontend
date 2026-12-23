"use client";
// จอลูกค้า (หน้าต่างที่ 2 ลากไปจอที่หันหาลูกค้า) — รับข้อมูลจากหน้าขายเครื่องเดียวกันผ่าน BroadcastChannel ไม่เรียก API เอง
// ไม่แสดงข้อมูลสุขภาพ/ทุน/คำเตือนภายใน — แสดงแค่รายการ ยอด แต้ม เงินทอน และ QR พร้อมเพย์ตอนรับชำระ
import { tr } from "@/app/lib/pif/i18n";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { QRCode } from "antd";
import { baht } from "@/app/lib/pif/pos";
import { displayChannel } from "@/app/lib/pif/pos-pharmacy";

export default function PosDisplay() {
  const t = useSearchParams().get("t");
  const [s, setS] = useState<any>(null);
  useEffect(() => {
    document.title = tr("จอลูกค้า");
    const ch = new BroadcastChannel(displayChannel(t));
    ch.onmessage = (e) => setS(e.data);
    ch.postMessage({ hello: true });
    return () => ch.close();
  }, [t]);
  const big = { fontSize: 64, fontWeight: 600, color: "#007f73", fontVariantNumeric: "tabular-nums" } as const; // = UI.primaryDark (config/theme.ts)
  return (
    <div style={{ fontFamily: "sans-serif", height: "100vh", display: "flex", flexDirection: "column", background: "#f7f9fc" }}>
      <div style={{ padding: "16px 24px", background: "#3a9b8b", color: "#fff", fontSize: 24, fontWeight: 600 }}>{s?.shop || tr("ยินดีต้อนรับ")}</div>
      {s?.done ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <div style={{ fontSize: 32 }}>{tr("ขอบคุณที่ใช้บริการ")}</div>
          <div style={{ fontSize: 28 }}>{tr("ยอด {0} บาท", baht(s.done.total))}</div>
          <div style={{ fontSize: 28 }}>{tr("รับเงิน {0} บาท", baht(s.done.received))}</div>
          <div style={{ ...big, color: "#389e0d" }}>{tr("ทอน {0}", baht(s.done.change))}</div>
          {s.done.pointsEarned > 0 && <div style={{ fontSize: 24 }}>{tr("ได้แต้ม +{0}", s.done.pointsEarned)}</div>}
        </div>
      ) : s?.qr ? (
        // ตอนรับชำระด้วยพร้อมเพย์: QR ตามยอด
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <div style={{ fontSize: 28 }}>{tr("สแกนจ่ายพร้อมเพย์")}</div>
          <QRCode value={s.qr.payload} size={320} />
          <div style={big}>{baht(s.qr.amount)}</div>
        </div>
      ) : (
        <>
          <div style={{ flex: 1, overflow: "auto", padding: "12px 24px" }}>
            {s?.customer && <div style={{ fontSize: 20, marginBottom: 8 }}>{tr("ลูกค้า")}: {s.customer}{s.points != null ? ` · ${tr("แต้มสะสม {0}", s.points)}` : ""}</div>}
            <table style={{ width: "100%", fontSize: 22, borderCollapse: "collapse" }}>
              <tbody>
                {(s?.lines || []).map((l: any, i: number) => (
                  <tr key={i} style={{ borderBottom: "1px solid #e5e5e5" }}>
                    <td style={{ padding: "6px 0" }}>{l.name}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>{l.qty} {l.unit} × {baht(l.price)}</td>
                    <td style={{ textAlign: "right", width: 160 }}>{baht(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!s?.lines?.length && <div style={{ fontSize: 28, color: "#999", textAlign: "center", marginTop: 80 }}>{tr("ยินดีต้อนรับ")}</div>}
          </div>
          <div style={{ padding: "12px 24px", borderTop: "2px solid #ddd", background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 22 }}>{s?.discount > 0 && <span>{tr("ส่วนลด {0}", baht(s.discount))}</span>}</div>
            <div><span style={{ fontSize: 28, marginRight: 16 }}>{tr("ยอดรวม")}</span><span style={big}>{baht(s?.total || 0)}</span></div>
          </div>
        </>
      )}
    </div>
  );
}
