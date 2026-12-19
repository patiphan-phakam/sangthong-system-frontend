"use client";
// ลูกหนี้ต่อร้าน (ช่วงที่ 1): ยอดค้าง / เกินกำหนด / ใบลดหนี้ยกมา / รอยืนยัน → กดร้านดูบิลทุกใบ + ประวัติรับเงิน + รับเงิน
// API: GET /ar/summary, GET /ar/customers/:code (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { DollarOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Checkbox, Drawer, Input, Space, Statistic, Table, Tabs, Tag, Typography } from "antd";
import { useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { AR_METHOD, confirmerLabel, AR_SOURCE, INVOICE_STATUS, RECEIPT_STATUS, ReceiptModal, ReceiveModal } from "@/app/lib/pif/ar-ui";

const red = (v: number) => (v > 0 ? "#cf1322" : undefined);

export default function ArCustomersPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [overdue, setOverdue] = useState(false);
  const list = useLoad<any>(() => (api.ready ? api.finance.get("/ar/summary", { params: { q: query || undefined, overdue: overdue ? 1 : undefined } }) : null), [api, query, overdue]);
  const [code, setCode] = useState<string>();
  const [all, setAll] = useState(false);
  const one = useLoad<any>(() => (api.ready && code ? api.finance.get(`/ar/customers/${encodeURIComponent(code)}`, { params: { all: all ? 1 : undefined } }) : null), [api, code, all]);
  const [receive, setReceive] = useState(false);
  const [receiptId, setReceiptId] = useState<string>();
  const t = list.data?.totals;
  const c = one.data;
  const reloadAll = () => { list.reload(); one.reload(); };

  return (
    <div>
      <PageCard title={tr("ลูกหนี้ (ยอดค้างต่อร้าน)")} extra={<Typography.Text type="secondary">{tr("ณ {0}", day(list.data?.asOf))}</Typography.Text>}>
        <Space wrap size={24}>
          <Statistic title={tr("ร้านที่มียอดค้าง")} value={t?.customers ?? 0} />
          <Statistic title={tr("ยอดค้าง")} value={money(t?.balance ?? 0)} />
          <Statistic title={tr("เกินกำหนด")} value={money(t?.overdue ?? 0)} valueStyle={{ color: red(t?.overdue) }} />
          <Statistic title={tr("ใบลดหนี้ยังไม่หัก")} value={money(t?.credit ?? 0)} />
          <Statistic title={tr("รอยืนยันเงินเข้า")} value={money(t?.pending ?? 0)} />
        </Space>
        <Space wrap style={{ marginTop: 12 }}>
          <Input.Search allowClear placeholder={tr("ชื่อร้าน / รหัส / รหัส MemberSoft / เลขที่บิล")} value={q} onChange={(e) => setQ(e.target.value)} onSearch={(v) => setQuery(v.trim())} enterButton={<SearchOutlined />} style={{ width: 380 }} />
          <Checkbox checked={overdue} onChange={(e) => setOverdue(e.target.checked)}>{tr("เฉพาะร้านที่เกินกำหนด (รายชื่อโทรตาม)")}</Checkbox>
        </Space>
      </PageCard>
      <PageCard title=" ">
        <Table
          rowKey="customerCode" loading={list.loading} dataSource={list.data?.rows || []} pagination={{ pageSize: 50 }}
          onRow={(r: any) => ({ onClick: () => { setCode(r.customerCode); setAll(false); }, style: { cursor: "pointer" } })}
          columns={[
            { title: tr("ร้าน"), render: (_, r: any) => <><b>{r.customerName}</b><br /><Typography.Text type="secondary">{r.customerCode}{r.legacyCode && r.legacyCode !== r.customerCode ? ` · MS ${r.legacyCode}` : ""}{!r.customerId ? ` · ${tr("ยังไม่พบในข้อมูลหลัก")}` : ""}</Typography.Text></> },
            { title: tr("ผู้ดูแลร้าน"), dataIndex: "salesRep", render: (v) => v || "-" },
            { title: tr("บิลค้าง"), dataIndex: "bills", align: "right" },
            { title: tr("ยอดค้าง"), dataIndex: "balance", align: "right", render: money, sorter: (a: any, b: any) => a.balance - b.balance },
            { title: tr("เกินกำหนด"), dataIndex: "overdue", align: "right", render: (v, r: any) => <span style={{ color: red(v) }}>{money(v)}{r.overdueBills ? ` (${r.overdueBills})` : ""}</span>, sorter: (a: any, b: any) => a.overdue - b.overdue },
            { title: tr("นานสุด (วัน)"), dataIndex: "maxDaysOver", align: "right", render: (v) => (v ? <span style={{ color: "#cf1322" }}>{v}</span> : "-"), sorter: (a: any, b: any) => a.maxDaysOver - b.maxDaysOver },
            { title: tr("ครบกำหนดเก่าสุด"), dataIndex: "oldestDue", render: day },
            { title: tr("CN ยังไม่หัก"), dataIndex: "credit", align: "right", render: (v) => (v ? money(v) : "-") },
            { title: tr("รอยืนยัน"), dataIndex: "pending", align: "right", render: (v, r: any) => (v ? <Tag color="gold">{money(v)} ({r.pendingCount})</Tag> : "-") },
          ]}
        />
      </PageCard>

      <Drawer
        width={1000} open={!!code} onClose={() => setCode(undefined)} destroyOnClose
        title={c ? `${c.customer.customerName} · ${c.customer.customerCode}` : code}
        extra={can("ar.receipt.create") && c && <Button type="primary" icon={<DollarOutlined />} disabled={!c.totals.balance} onClick={() => setReceive(true)}>{tr("รับเงิน")}</Button>}
      >
        {c && (
          <>
            <Space wrap size={24}>
              <Statistic title={tr("ยอดค้าง")} value={money(c.totals.balance)} />
              <Statistic title={tr("เกินกำหนด")} value={money(c.totals.overdue)} valueStyle={{ color: red(c.totals.overdue) }} />
              <Statistic title={tr("ใบลดหนี้ยังไม่หัก")} value={money(c.totals.credit)} />
              <Statistic title={tr("รอยืนยัน")} value={money(c.totals.pending)} />
              {c.customer.credit && <Statistic title={tr("เครดิต (ข้อมูลหลัก)")} value={`${c.customer.credit.creditDays ?? 0} ${tr("วัน")}`} suffix={c.customer.credit.billingCycle === "monthly" ? tr("· วางบิลรายเดือน") : ""} />}
              {c.customer.credit?.creditLimit != null && <Statistic title={tr("วงเงิน")} value={money(c.customer.credit.creditLimit)} />}
            </Space>
            <Tabs
              style={{ marginTop: 12 }}
              items={[
                {
                  key: "inv", label: tr("บิล ({0})", c.invoices.length),
                  children: (
                    <>
                      <Checkbox checked={all} onChange={(e) => setAll(e.target.checked)} style={{ marginBottom: 8 }}>{tr("รวมบิลที่ชำระครบ/ยกเลิก")}</Checkbox>
                      <Table
                        size="small" rowKey="id" dataSource={c.invoices} pagination={{ pageSize: 30 }}
                        columns={[
                          { title: tr("เลขที่"), dataIndex: "docNo", render: (v, r: any) => <>{v}{r.kind === "credit" && <Tag color="blue" style={{ marginLeft: 6 }}>CN</Tag>}</> },
                          { title: tr("ที่มา"), dataIndex: "source", render: (v) => AR_SOURCE[v] || v },
                          { title: tr("วันที่บิล"), dataIndex: "billDate", render: day },
                          { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: (v, r: any) => <span style={{ color: red(r.daysOver) }}>{day(v)}{r.daysOver ? ` (+${r.daysOver})` : ""}</span> },
                          { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
                          { title: tr("ชำระแล้ว"), dataIndex: "paid", align: "right", render: money },
                          { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: (v) => <b>{money(v)}</b> },
                          { title: tr("สถานะ"), dataIndex: "status", render: (v, r: any) => (r.kind === "credit" && v === "open" ? <Tag color="blue">{tr("ยังไม่หัก")}</Tag> : <Tag color={INVOICE_STATUS[v]?.color}>{INVOICE_STATUS[v]?.label || v}</Tag>) },
                          { title: tr("หมายเหตุ"), render: (_, r: any) => <Typography.Text type="secondary">{[r.note, r.voidReason].filter(Boolean).join(" · ")}</Typography.Text> },
                        ]}
                      />
                    </>
                  ),
                },
                {
                  key: "rc", label: tr("การรับเงิน ({0})", c.receipts.length),
                  children: (
                    <Table
                      size="small" rowKey="id" dataSource={c.receipts} pagination={{ pageSize: 20 }}
                      onRow={(r: any) => ({ onClick: () => setReceiptId(r.id), style: { cursor: "pointer" } })}
                      columns={[
                        { title: tr("เลขที่"), render: (_, r: any) => r.no || r.draftNo },
                        { title: tr("รับเมื่อ"), dataIndex: "receivedAt", render: dateTime },
                        { title: tr("ช่องทาง"), dataIndex: "method", render: (v) => AR_METHOD[v] },
                        { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
                        { title: tr("ตัดบิล"), render: (_, r: any) => r.allocations.filter((a: any) => Number(a.amount) > 0).map((a: any) => a.invoice?.docNo).join(", ") || "-" },
                        { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={RECEIPT_STATUS[v]?.color}>{RECEIPT_STATUS[v]?.label}</Tag> },
                        { title: tr("บันทึก / ยืนยัน"), render: (_, r: any) => `${r.recordedBy}${r.confirmedBy ? ` / ${confirmerLabel(r.confirmedBy)}` : ""}` },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </>
        )}
      </Drawer>
      <ReceiveModal open={receive} customerCode={c?.customer.customerCode} customerName={c?.customer.customerName} invoices={c?.invoices || []} onClose={() => setReceive(false)} onDone={() => { setReceive(false); reloadAll(); }} />
      <ReceiptModal id={receiptId} onClose={() => setReceiptId(undefined)} onChange={reloadAll} />
    </div>
  );
}
