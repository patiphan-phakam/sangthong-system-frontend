"use client";
// รับเงินลูกหนี้: คิวรอยืนยัน (พี่เจี๊ยบ — คนละคนกับคนบันทึก) · ประวัติ · ตรวจเงินรายวัน (ช่องทาง × คนบันทึก)
// ตัดชำระลูกหนี้ (SRC-0115 ข้อ 9): ค้นร้าน → ยอดค้าง + บิลค้าง ติ๊กเลือก/ชำระเต็มจำนวน/เทียบยอดที่ลูกค้าจ่าย (หน้าต่างรับเงินเดียวกับหน้าลูกหนี้)
// API: GET /ar/summary?q=, GET /ar/customers/:code, POST /ar/receipts, GET /ar/receipts, GET /ar/daily, POST /ar/receipts/:id/confirm|reject|cancel|void (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { DollarOutlined, PaperClipOutlined } from "@ant-design/icons";
import { AutoComplete, Button, DatePicker, Input, Segmented, Select, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { openRow, tableEmpty } from "@/app/lib/pif/table-ui";
import { AR_METHOD, RECEIPT_STATUS, ReceiptModal, ReceiveModal } from "@/app/lib/pif/ar-ui";

export default function ArReceiptsPage() {
  const api = usePif();
  const [status, setStatus] = useState("recorded");
  const [method, setMethod] = useState<string>();
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().subtract(30, "day"), dayjs()]);
  const list = useLoad<any[]>(
    () => (api.ready ? api.finance.get("/ar/receipts", { params: { status: status === "all" ? undefined : status, method, ...(status === "recorded" ? {} : { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") }) } }) : null),
    [api, status, method, range]
  );
  const [date, setDate] = useState(dayjs());
  const daily = useLoad<any>(() => (api.ready ? api.finance.get("/ar/daily", { params: { date: date.format("YYYY-MM-DD") } }) : null), [api, date]);
  const [openId, setOpenId] = useState<string>();
  const rows = list.data || [];
  const reload = () => { list.reload(); daily.reload(); };
  // ตัดชำระ: ค้นร้านที่มียอดค้าง แล้วเปิดหน้าต่างรับเงินของร้านนั้น
  const { can } = usePerms("finance");
  const [custOpts, setCustOpts] = useState<any[]>([]);
  const [custText, setCustText] = useState("");
  const [payCode, setPayCode] = useState<string>();
  const payCust = useLoad<any>(() => (api.ready && payCode ? api.finance.get(`/ar/customers/${encodeURIComponent(payCode)}`) : null), [api, payCode]);
  const searchCust = async (q: string) => {
    setCustText(q);
    if (q.trim().length < 1) return setCustOpts([]);
    const r = await api.finance.get("/ar/summary", { params: { q: q.trim() } }).catch(() => null);
    setCustOpts((r?.data?.rows || []).slice(0, 15).map((c: any) => ({
      value: c.customerCode, c,
      label: <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span><b>{c.customerCode}</b> {c.customerName}</span><span style={{ fontVariantNumeric: "tabular-nums" }}>{money(c.balance)}{c.overdue > 0 ? <Typography.Text type="danger"> · {tr("เกิน")} {money(c.overdue)}</Typography.Text> : null}</span></div>,
    })));
  };

  return (
    <div>
      <PageCard title={tr("รับเงินลูกหนี้")} extra={can("ar.receipt.create") && (
        <AutoComplete style={{ width: 380 }} options={custOpts} value={custText} onSearch={searchCust} onSelect={(v: string) => { setPayCode(v); setCustText(""); setCustOpts([]); }} filterOption={false}>
          <Input prefix={<DollarOutlined />} allowClear placeholder={tr("ตัดชำระ — ค้นร้าน (ชื่อ / รหัส / เลขที่บิล)")} />
        </AutoComplete>
      )}>
        <Tabs
          items={[
            {
              key: "list", label: tr("รายการรับเงิน"),
              children: (
                <>
                  <Space wrap style={{ marginBottom: 12 }}>
                    <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "recorded", label: tr("รอยืนยัน") }, { value: "confirmed", label: tr("ยืนยันแล้ว") }, { value: "rejected,cancelled,void", label: tr("ไม่ผ่าน / ยกเลิก") }, { value: "all", label: tr("ทั้งหมด") }]} />
                    <Select allowClear placeholder={tr("ทุกช่องทาง")} value={method} onChange={setMethod} style={{ width: 180 }} options={Object.entries(AR_METHOD).map(([value, label]) => ({ value, label }))} />
                    {status !== "recorded" && <DatePicker.RangePicker value={range} format="DD/MM/YYYY" allowClear={false} onChange={(v) => v?.[0] && v[1] && setRange([v[0], v[1]])} />}
                    <Typography.Text>{tr("{0} รายการ · รวม", rows.length)} <b>{money(rows.reduce((s, r) => s + Number(r.amount), 0))}</b></Typography.Text>
                  </Space>
                  <Table
                    rowKey="id" loading={list.loading} dataSource={rows} pagination={{ pageSize: 50 }} scroll={{ x: "max-content" }} locale={tableEmpty(list, tr("ไม่มีรายการรับเงินในเงื่อนไขนี้"))}
                    rowClassName={() => "row-clickable"} onRow={(r: any) => openRow(() => setOpenId(r.id))}
                    columns={[
                      { title: tr("เลขที่"), render: (_, r: any) => <>{r.no || r.draftNo}{r.no && <><br /><Typography.Text type="secondary">{r.draftNo}</Typography.Text></>}</> },
                      { title: tr("ร้าน"), render: (_, r: any) => <>{r.customerName}<br /><Typography.Text type="secondary">{r.customerCode}</Typography.Text></> },
                      { title: tr("ช่องทาง"), dataIndex: "method", render: (v) => AR_METHOD[v] },
                      { title: tr("ยอด"), dataIndex: "amount", align: "right", render: (v) => <b>{money(v)}</b> },
                      { title: tr("รับเมื่อ"), dataIndex: "receivedAt", render: dateTime },
                      { title: tr("อ้างอิง"), dataIndex: "ref" },
                      { title: tr("ตัดบิล"), render: (_, r: any) => (r.plan || []).length + " " + tr("ใบ") },
                      { title: tr("หลักฐาน"), dataIndex: "attachments", render: (v: number, r: any) => <Button size="small" icon={<PaperClipOutlined />} danger={!v && ["transfer", "cheque"].includes(r.method)} type={v ? "default" : "dashed"}>{v ? tr("{0} ไฟล์", v) : tr("ยังไม่แนบ")}</Button> },
                      { title: tr("บันทึกโดย"), dataIndex: "recordedBy" },
                      { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={RECEIPT_STATUS[v]?.color}>{RECEIPT_STATUS[v]?.label}</Tag> },
                    ]}
                  />
                </>
              ),
            },
            {
              key: "daily", label: tr("ตรวจเงินรายวัน"),
              children: (
                <>
                  <Space style={{ marginBottom: 12 }}>
                    <DatePicker value={date} format="DD/MM/YYYY" allowClear={false} onChange={(v) => v && setDate(v)} />
                    <Typography.Text>{tr("ยืนยันแล้ว")} <b>{money(daily.data?.totals.confirmed ?? 0)}</b> · {tr("รอยืนยัน")} <b>{money(daily.data?.totals.recorded ?? 0)}</b> · {tr("ไม่ผ่าน")} <b>{money(daily.data?.totals.rejected ?? 0)}</b></Typography.Text>
                  </Space>
                  <Table
                    size="small" rowKey={(r: any) => `${r.method}|${r.recordedBy}`} loading={daily.loading} dataSource={daily.data?.rows || []} pagination={false} scroll={{ x: "max-content" }} locale={tableEmpty(daily, tr("ไม่มีรายการรับเงินของวันที่เลือก"))}
                    columns={[
                      { title: tr("ช่องทาง"), dataIndex: "method", render: (v) => AR_METHOD[v] },
                      { title: tr("คนบันทึก (คนขับ/หน้าร้าน)"), dataIndex: "recordedBy" },
                      { title: tr("รายการ"), dataIndex: "count", align: "right" },
                      { title: tr("รอยืนยัน"), dataIndex: "recorded", align: "right", render: money },
                      { title: tr("ยืนยันแล้ว"), dataIndex: "confirmed", align: "right", render: money },
                      { title: tr("ไม่ผ่าน"), dataIndex: "rejected", align: "right", render: money },
                    ]}
                  />
                </>
              ),
            },
          ]}
        />
      </PageCard>
      <ReceiptModal id={openId} onClose={() => setOpenId(undefined)} onChange={reload} />
      <ReceiveModal open={!!payCode && !!payCust.data} customerCode={payCust.data?.customer.customerCode} customerName={payCust.data?.customer.customerName} invoices={payCust.data?.invoices || []}
        onClose={() => setPayCode(undefined)} onDone={() => { setPayCode(undefined); reload(); }} />
    </div>
  );
}
