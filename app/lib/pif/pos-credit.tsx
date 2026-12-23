"use client";
// ขายเชื่อหน้าร้าน (ช่องทาง "ลงบัญชี") — ตรวจเครดิตกับลูกหนี้ก่อนรับชำระ + ขออนุมัติเมื่อร้านค้างเกินกำหนด/เกินวงเงิน/ถูกพัก
// API: POST /svc/sales/sales/credit-check {customerId, amount} · POST /svc/sales/sales/credit-request {customerId, amount, note}
import { Alert, Button, Descriptions, Input, Space, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { errorText } from "@/app/lib/pif/api";
import { tr } from "@/app/lib/pif/i18n";
import { baht } from "@/app/lib/pif/pos";

export interface CreditState { ok: boolean; loading: boolean }

export function CreditPanel({ api, customer, amount, onState }: { api: any; customer?: { id: string; name: string } | null; amount: number; onState: (s: CreditState) => void }) {
  const [st, setSt] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<any>(null);
  const [n, setN] = useState(0); // ตรวจอีกครั้ง

  useEffect(() => {
    if (!customer?.id || !(amount > 0)) { setSt(null); setErr(null); onState({ ok: false, loading: false }); return; }
    let live = true;
    setLoading(true);
    onState({ ok: false, loading: true });
    const t = setTimeout(() => {
      api.sales.post("/sales/credit-check", { customerId: customer.id, amount })
        .then((r: any) => { if (!live) return; setSt(r.data); setErr(null); onState({ ok: !!r.data.ok, loading: false }); })
        .catch((e: any) => { if (!live) return; setSt(null); setErr(errorText(e)); onState({ ok: false, loading: false }); })
        .finally(() => live && setLoading(false));
    }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [api, customer?.id, amount, n]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!(amount > 0)) return null;
  if (!customer?.id) return <Alert type="error" showIcon style={{ margin: "6px 0" }} message={tr("ขายเชื่อต้องเลือกลูกค้าที่มีเครดิตก่อน")} />;
  if (err) return <Alert type="error" showIcon style={{ margin: "6px 0" }} message={err} action={<Button size="small" onClick={() => setN((x) => x + 1)}>{tr("ลองใหม่")}</Button>} />;
  if (!st) return <Alert type="info" style={{ margin: "6px 0" }} message={tr("กำลังตรวจเครดิต…")} />;

  const request = async () => {
    try {
      const r = await api.sales.post("/sales/credit-request", { customerId: customer.id, amount, note: note || null });
      setSent(r.data);
    } catch (e) {
      setErr(errorText(e));
    }
  };
  const ap = st.approval;
  const pending = sent || st.pending;
  return (
    <div style={{ margin: "6px 0" }}>
      <Descriptions size="small" column={2} bordered>
        <Descriptions.Item label={tr("ยอดค้าง")}>{baht(st.balance)}</Descriptions.Item>
        <Descriptions.Item label={tr("วงเงิน")}>{st.credit?.creditLimit == null ? tr("ไม่จำกัด") : baht(st.credit.creditLimit)}</Descriptions.Item>
        <Descriptions.Item label={tr("บิลนี้ลงบัญชี")}>{baht(amount)}</Descriptions.Item>
        <Descriptions.Item label={tr("เครดิต")}>{st.credit?.creditDays ? tr("{0} วัน", st.credit.creditDays) : "-"}</Descriptions.Item>
      </Descriptions>
      {!st.eligible ? (
        <Alert type="error" showIcon style={{ marginTop: 6 }} message={tr("ร้านนี้ไม่มีเครดิต — ขายเชื่อไม่ได้ (เปิดเครดิตที่ข้อมูลลูกค้า)")} />
      ) : st.ok ? (
        <Alert type="success" showIcon style={{ marginTop: 6 }} message={ap ? tr("ผู้อนุมัติให้ขายเชื่อแล้ว ({0})", ap.kind === "until" ? tr("ถึง {0}", ap.untilDate) : tr("ครั้งเดียว ≤ {0}", baht(ap.amount))) : tr("ขายเชื่อได้")}
          description={ap && st.problems.length ? st.problems.map((p: any) => p.text).join(" · ") : undefined} />
      ) : (
        <Alert type="warning" showIcon style={{ marginTop: 6 }} message={tr("ต้องได้รับอนุมัติก่อนขายเชื่อ")}
          description={
            <div>
              <Space direction="vertical" size={2}>{st.problems.filter((p: any) => p.approvable).map((p: any) => <span key={p.code}><Tag color="orange">{tr(PROBLEM[p.code] || p.code)}</Tag>{p.text}</span>)}</Space>
              {pending ? (
                <div style={{ marginTop: 6 }}>
                  <Typography.Text>{tr("ส่งคำขอแล้ว ({0} บาท) — รอผู้อนุมัติ", baht(pending.amount))}</Typography.Text>{" "}
                  <Button size="small" loading={loading} onClick={() => setN((x) => x + 1)}>{tr("ตรวจอีกครั้ง")}</Button>
                </div>
              ) : (
                <Space.Compact style={{ marginTop: 6, width: "100%" }}>
                  <Input size="small" placeholder={tr("หมายเหตุถึงผู้อนุมัติ (ไม่บังคับ)")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
                  <Button size="small" type="primary" onClick={request}>{tr("ขออนุมัติ")}</Button>
                </Space.Compact>
              )}
            </div>
          }
        />
      )}
    </div>
  );
}

const PROBLEM: Record<string, string> = { on_hold: tr("ถูกพัก"), overdue: tr("ค้างเกินกำหนด"), over_limit: tr("เกินวงเงิน"), no_credit: tr("ไม่มีเครดิต") };
