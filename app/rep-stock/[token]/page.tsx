"use client";
// ผู้แทนเช็คสถานะสต๊อก + ยอดขายเฉลี่ยต่อเดือนของสินค้าตัวเอง (ไม่ต้อง login, ลิงก์อายุสั้น) + เสนอโปร/กิมมิก
import { Alert, Card, Empty, Result, Spin, Table, Tag, Tooltip, Typography } from "antd";
import axios from "axios";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { dateTime } from "@/app/lib/pif/labels";
import { useProductNames } from "@/app/lib/pif/pickers";
import { RepProposalCard } from "@/app/lib/pif/rep-proposals";

import { RepReturnsCard } from "@/app/lib/pif/rep-returns";

const api = axios.create({ baseURL: "/svc/purchasing/public" });
const STATUS: Record<string, [string, string, string]> = {
  out: ["หมด", "red", "ไม่มีสินค้าพร้อมขายในคลังร้านแล้ว"],
  low: ["ใกล้หมด", "orange", "ถึงจุดที่ร้านควรสั่งเพิ่มแล้ว"],
  ok: ["พอขาย", "green", "สต๊อกเหลือพอสำหรับการขายปกติ"],
  no_sales: ["มีของ ไม่มียอดขาย", "default", "มีสินค้าในคลังแต่ 6 เดือนที่ผ่านมาไม่มียอดขาย"],
  unknown: ["ยังไม่ทราบ", "default", "ระบบคลังตอบไม่ได้ชั่วคราว ลองรีเฟรชอีกครั้ง"],
};
const TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const mlabel = (m: string) => `${TH[Number(m.slice(5, 7)) - 1]} ${String(Number(m.slice(0, 4)) + 543).slice(2)}`;
const qty = (v: number) => Number(v || 0).toLocaleString("th-TH", { maximumFractionDigits: 2 });

function Countdown({ expiresAt, now }: { expiresAt: string | null; now: string }) {
  const [left, setLeft] = useState(() => (expiresAt ? new Date(expiresAt).getTime() - new Date(now).getTime() : Infinity));
  useEffect(() => {
    if (!expiresAt) return;
    const base = Date.now();
    const t0 = new Date(expiresAt).getTime() - new Date(now).getTime();
    const id = setInterval(() => setLeft(t0 - (Date.now() - base)), 30000);
    return () => clearInterval(id);
  }, [expiresAt, now]);
  if (!expiresAt) return null;
  const mins = Math.max(0, Math.floor(left / 60000));
  return <Alert type={mins < 30 ? "warning" : "info"} showIcon message={mins <= 0 ? "ลิงก์นี้หมดอายุแล้ว — ขอลิงก์ใหม่จากร้าน" : `ลิงก์นี้ใช้ได้อีก ${Math.floor(mins / 60) > 0 ? `${Math.floor(mins / 60)} ชม. ` : ""}${mins % 60} นาที (หมดอายุ ${dateTime(expiresAt)})`} />;
}

export default function RepStockPage() {
  const { token } = useParams() as { token: string };
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string>();
  const load = useCallback(() => {
    api.get(`/rep-stock/${token}`).then((r) => setData(r.data)).catch((e) => setError(e?.response?.data?.message || "เกิดข้อผิดพลาด"));
  }, [token]);
  useEffect(load, [load]);
  const proIds: string[] = (data?.rows || []).map((r: any) => r.proId);
  const names = useProductNames(proIds);

  if (error) return <Result status="warning" title={error} />;
  if (!data) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  return (
    <div style={{ background: "#f0f2f5", minHeight: "100vh", colorScheme: "light" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
        <Card style={{ marginBottom: 12 }}>
          <Typography.Title level={4} style={{ margin: 0 }}>สต๊อกและยอดขายสินค้าของคุณที่ {data.shop}</Typography.Title>
          <Typography.Text type="secondary">{data.rep.name} · {data.supplier.name} · แผนก {data.department}</Typography.Text>
          <div style={{ marginTop: 8 }}><Countdown expiresAt={data.expiresAt} now={data.now} /></div>
        </Card>
        <RepReturnsCard token={token} />
        <Card title={`สินค้าในแผนกของคุณ (${data.rows.length})`} style={{ marginBottom: 12 }}>
          {!data.rows.length ? (
            <Empty description="ร้านยังไม่ได้ผูกสินค้ากับแผนกนี้" />
          ) : (
            <Table
              rowKey="proId"
              size="small"
              dataSource={data.rows}
              pagination={{ pageSize: 25 }}
              columns={[
                { title: "สินค้า", render: (_, r: any) => <><div>{names[r.proId] || r.proId}</div><Typography.Text type="secondary">{r.proId}</Typography.Text></> },
                { title: "สถานะสต๊อก", render: (_, r: any) => <Tooltip title={STATUS[r.status]?.[2]}><Tag color={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0]}</Tag></Tooltip> },
                { title: "ขายเฉลี่ย/เดือน", align: "right", render: (_, r: any) => <><b>{qty(r.avgMonthlyUnits)}</b> {r.unitName}{r.trend === "up" ? " ▲" : r.trend === "down" ? " ▼" : ""}</> },
                {
                  title: "6 เดือนล่าสุด",
                  render: (_, r: any) => (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, color: "#555" }}>
                      {r.months.map((m: any) => <span key={m.month}>{mlabel(m.month)}: {qty(m.units)}</span>)}
                    </div>
                  ),
                },
                { title: "ร้านสั่งไว้", render: (_, r: any) => (r.hasOpenPo ? <Tag color="blue">มี PO ค้างรับ</Tag> : "-") },
              ]}
            />
          )}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>ยอดขายเฉลี่ยคิดจาก 6 เดือนเต็มล่าสุด · หน่วยตามหน่วยสั่งซื้อของร้าน</Typography.Text>
        </Card>
        <RepProposalCard token={token} proIds={proIds} names={names} initial={data.proposals} />
      </div>
    </div>
  );
}
