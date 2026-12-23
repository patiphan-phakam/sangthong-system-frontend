"use client";
// ลูกหนี้ต่อร้าน: ยอดค้าง / เกินกำหนด / เครดิตคงเหลือ (CN, เงินล่วงหน้า) / รอยืนยัน → กดร้านดูบิลทุกใบ + ประวัติรับเงิน + รับเงิน
// ช่วงที่ 2: หักเครดิต · ขอคืนเงิน · ปัดเศษ/หนี้สูญ · แท็บเอกสารตัดหนี้ (AJ)
// API: GET /ar/summary?channel=pos|other, GET /ar/customers/:code (service finance) — channel pos = ขายเชื่อ/รับคืนหน้าร้าน
import { tr } from "@/app/lib/pif/i18n";
import { DollarOutlined, InteractionOutlined, RightOutlined, RollbackOutlined, ScissorOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Checkbox, Drawer, Input, Segmented, Space, Table, Tabs, Tag, Typography } from "antd";
import { useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { StatRow } from "@/app/lib/pif/stat-row";
import { openRow, tableEmpty } from "@/app/lib/pif/table-ui";
import { UI } from "@/config/theme";
import { AR_METHOD, confirmerLabel, AR_SOURCE, CreditApplyModal, INVOICE_STATUS, RECEIPT_STATUS, ReceiptModal, ReceiveModal, RefundModal, SETTLE_KIND, SETTLE_STATUS, SettlementModal, WriteoffModal } from "@/app/lib/pif/ar-ui";

const red = (v: number) => (v > 0 ? "#cf1322" : undefined);

export default function ArCustomersPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [overdue, setOverdue] = useState(false);
  const [channel, setChannel] = useState("");
  const list = useLoad<any>(() => (api.ready ? api.finance.get("/ar/summary", { params: { q: query || undefined, overdue: overdue ? 1 : undefined, channel: channel || undefined } }) : null), [api, query, overdue, channel]);
  const [code, setCode] = useState<string>();
  const [all, setAll] = useState(false);
  const one = useLoad<any>(() => (api.ready && code ? api.finance.get(`/ar/customers/${encodeURIComponent(code)}`, { params: { all: all ? 1 : undefined } }) : null), [api, code, all]);
  const [receive, setReceive] = useState(false);
  const [receiptId, setReceiptId] = useState<string>();
  const [modal, setModal] = useState<"apply" | "refund" | "writeoff">();
  const [settleId, setSettleId] = useState<string>();
  const t = list.data?.totals;
  const c = one.data;
  const reloadAll = () => { list.reload(); one.reload(); };

  return (
    <div>
      <PageCard title={tr("ลูกหนี้ (ยอดค้างต่อร้าน)")} extra={<Typography.Text type="secondary">{tr("ณ {0}", day(list.data?.asOf))}</Typography.Text>}>
        <StatRow
          loading={list.loading}
          items={[
            { title: tr("ยอดค้าง"), value: money(t?.balance ?? 0), major: true },
            { title: tr("เกินกำหนด"), value: money(t?.overdue ?? 0), major: true, tone: t?.overdue > 0 ? "danger" : undefined },
            { title: tr("ร้านที่มียอดค้าง"), value: t?.customers ?? 0 },
            { title: tr("เครดิตคงเหลือ (CN / ล่วงหน้า)"), value: money(t?.credit ?? 0) },
            { title: tr("รอยืนยันเงินเข้า"), value: money(t?.pending ?? 0), tone: t?.pending > 0 ? "warning" : undefined },
          ]}
        />
        <Space wrap style={{ marginTop: 12 }}>
          <Input.Search allowClear placeholder={tr("ชื่อร้าน / รหัส / รหัส MemberSoft / เลขที่บิล")} value={q} onChange={(e) => setQ(e.target.value)} onSearch={(v) => setQuery(v.trim())} enterButton={<SearchOutlined />} style={{ width: 380 }} />
          <Segmented value={channel} onChange={(v) => setChannel(String(v))} options={[{ value: "", label: tr("ทุกช่องทาง") }, { value: "pos", label: tr("หน้าร้าน") }, { value: "other", label: tr("ช่องทางอื่น") }]} />
          <Checkbox checked={overdue} onChange={(e) => setOverdue(e.target.checked)}>{tr("เฉพาะร้านที่เกินกำหนด (รายชื่อโทรตาม)")}</Checkbox>
        </Space>
      </PageCard>
      <PageCard>
        <Table
          rowKey="customerCode" loading={list.loading} dataSource={list.data?.rows || []} pagination={{ pageSize: 50 }} scroll={{ x: "max-content" }}
          rowClassName={() => "row-clickable"}
          locale={tableEmpty(list, overdue || query || channel ? tr("ไม่พบร้านตามเงื่อนไขนี้ — ลองล้างคำค้นหรือตัวกรอง") : tr("ไม่มีร้านที่มียอดค้าง"))}
          onRow={(r: any) => openRow(() => { setCode(r.customerCode); setAll(false); })}
          columns={[
            { title: tr("ร้าน"), render: (_, r: any) => <><b>{r.customerName}</b><br /><Typography.Text type="secondary">{r.customerCode}{r.legacyCode && r.legacyCode !== r.customerCode ? ` · MS ${r.legacyCode}` : ""}{!r.customerId ? ` · ${tr("ยังไม่พบในข้อมูลหลัก")}` : ""}</Typography.Text></> },
            { title: tr("ผู้ดูแลร้าน"), dataIndex: "salesRep", render: (v) => v || "-" },
            { title: tr("บิลค้าง"), dataIndex: "bills", align: "right" },
            { title: tr("ยอดค้าง"), dataIndex: "balance", align: "right", render: (v, r: any) => <><b>{money(v)}</b>{r.oldestDue && <div style={{ fontSize: 11, color: red(r.maxDaysOver) || "#8c8c8c" }}>{tr("ครบกำหนด {0}", day(r.oldestDue))}</div>}</>, sorter: (a: any, b: any) => a.balance - b.balance },
            { title: tr("เกินกำหนด"), dataIndex: "overdue", align: "right", render: (v, r: any) => <span style={{ color: red(v) }}>{money(v)}{r.overdueBills ? ` (${r.overdueBills})` : ""}</span>, sorter: (a: any, b: any) => a.overdue - b.overdue },
            { title: tr("นานสุด (วัน)"), dataIndex: "maxDaysOver", align: "right", render: (v) => (v ? <span style={{ color: "#cf1322" }}>{v}</span> : "-"), sorter: (a: any, b: any) => a.maxDaysOver - b.maxDaysOver },
            { title: tr("CN ยังไม่หัก"), dataIndex: "credit", align: "right", render: (v) => (v ? money(v) : "-") },
            { title: tr("รอยืนยัน"), dataIndex: "pending", align: "right", render: (v, r: any) => (v ? <Tag color="gold">{money(v)} ({r.pendingCount})</Tag> : "-") },
            { key: "open", width: 32, align: "center", render: () => <RightOutlined style={{ color: UI.textSecondary }} aria-hidden /> },
          ]}
        />
      </PageCard>

      <Drawer
        width="min(1000px, 100vw)" open={!!code} onClose={() => setCode(undefined)} destroyOnClose
        title={c ? `${c.customer.customerName} · ${c.customer.customerCode}` : code}
        extra={c && (
          <Space wrap>
            {can("ar.credit.apply") && <Button icon={<InteractionOutlined />} disabled={!(c.totals.credit > 0 && c.totals.balance > 0)} onClick={() => setModal("apply")}>{tr("หักเครดิต")}</Button>}
            {can("ar.refund.request") && <Button icon={<RollbackOutlined />} disabled={!(c.totals.credit > 0)} onClick={() => setModal("refund")}>{tr("ขอคืนเงิน")}</Button>}
            {can("ar.writeoff") && <Button icon={<ScissorOutlined />} disabled={!c.totals.balance} onClick={() => setModal("writeoff")}>{tr("ปัดเศษ / หนี้สูญ")}</Button>}
            {can("ar.receipt.create") && <Button type="primary" icon={<DollarOutlined />} onClick={() => setReceive(true)}>{tr("รับเงิน")}</Button>}
          </Space>
        )}
      >
        {c && (
          <>
            <StatRow
              items={[
                { title: tr("ยอดค้าง"), value: money(c.totals.balance), major: true },
                { title: tr("เกินกำหนด"), value: money(c.totals.overdue), major: true, tone: c.totals.overdue > 0 ? "danger" : undefined },
                { title: tr("เครดิตคงเหลือ (CN / ล่วงหน้า)"), value: money(c.totals.credit) },
                { title: tr("รอยืนยัน"), value: money(c.totals.pending), tone: c.totals.pending > 0 ? "warning" : undefined },
                ...(c.customer.credit ? [{ title: tr("เครดิต (ข้อมูลหลัก)"), value: `${c.customer.credit.creditDays ?? 0} ${tr("วัน")}`, hint: c.customer.credit.billingCycle === "monthly" ? tr("วางบิลรายเดือน") : undefined }] : []),
                ...(c.customer.credit?.creditLimit != null ? [{ title: tr("วงเงิน"), value: money(c.customer.credit.creditLimit) }] : []),
              ]}
            />
            <Tabs
              style={{ marginTop: 12 }}
              items={[
                {
                  key: "inv", label: tr("บิล ({0})", c.invoices.length),
                  children: (
                    <>
                      <Checkbox checked={all} onChange={(e) => setAll(e.target.checked)} style={{ marginBottom: 8 }}>{tr("รวมบิลที่ชำระครบ/ยกเลิก")}</Checkbox>
                      <Table scroll={{ x: "max-content" }}
                        size="small" rowKey="id" dataSource={c.invoices} pagination={{ pageSize: 30 }}
                        columns={[
                          { title: tr("เลขที่"), dataIndex: "docNo", render: (v, r: any) => <>{v}{r.kind === "credit" && <Tag color="blue" style={{ marginLeft: 6 }}>{r.source === "advance" ? tr("ล่วงหน้า") : "CN"}</Tag>}</> },
                          { title: tr("ที่มา"), dataIndex: "source", render: (v) => AR_SOURCE[v] || v },
                          { title: tr("วันที่บิล"), dataIndex: "billDate", render: day },
                          { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
                          { title: tr("ชำระแล้ว"), dataIndex: "paid", align: "right", render: money },
                          { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: (v, r: any) => <><b>{money(v)}</b>{r.kind === "bill" && r.dueDate && <div style={{ fontSize: 11, color: red(r.daysOver) || "#8c8c8c" }}>{tr("ครบกำหนด {0}", day(r.dueDate))}{r.daysOver ? ` (+${r.daysOver})` : ""}</div>}</> },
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
                    <Table scroll={{ x: "max-content" }}
                      size="small" rowKey="id" dataSource={c.receipts} pagination={{ pageSize: 20 }}
                      rowClassName={() => "row-clickable"}
                      onRow={(r: any) => openRow(() => setReceiptId(r.id))}
                      columns={[
                        { title: tr("เลขที่"), render: (_, r: any) => r.no || r.draftNo },
                        { title: tr("รับเมื่อ"), dataIndex: "receivedAt", render: dateTime },
                        { title: tr("ช่องทาง"), dataIndex: "method", render: (v) => AR_METHOD[v] },
                        { title: tr("ยอด"), dataIndex: "amount", align: "right", render: (v, r: any) => <>{money(v)}{Number(r.whtAmount) > 0 ? <Typography.Text type="secondary"> +{tr("หัก")} {money(r.whtAmount)}</Typography.Text> : null}</> },
                        { title: tr("ตัดบิล"), render: (_, r: any) => r.allocations.filter((a: any) => Number(a.amount) > 0).map((a: any) => a.invoice?.docNo).join(", ") || "-" },
                        { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={RECEIPT_STATUS[v]?.color}>{RECEIPT_STATUS[v]?.label}</Tag> },
                        { title: tr("บันทึก / ยืนยัน"), render: (_, r: any) => `${r.recordedBy}${r.confirmedBy ? ` / ${confirmerLabel(r.confirmedBy)}` : ""}` },
                      ]}
                    />
                  ),
                },
                {
                  key: "aj", label: tr("เอกสารตัดหนี้ ({0})", c.settlements?.length || 0),
                  children: (
                    <Table scroll={{ x: "max-content" }}
                      size="small" rowKey="id" dataSource={c.settlements || []} pagination={{ pageSize: 20 }}
                      rowClassName={() => "row-clickable"}
                      onRow={(r: any) => openRow(() => setSettleId(r.id))}
                      columns={[
                        { title: tr("เลขที่"), dataIndex: "no" },
                        { title: tr("ชนิด"), dataIndex: "kind", render: (v) => SETTLE_KIND[v] || v },
                        { title: tr("วันที่"), dataIndex: "requestedAt", render: dateTime },
                        { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
                        { title: tr("เหตุผล"), dataIndex: "reason", render: (v) => <Typography.Text type="secondary">{v || ""}</Typography.Text> },
                        { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={SETTLE_STATUS[v]?.color}>{SETTLE_STATUS[v]?.label}</Tag> },
                        { title: tr("ทำ / อนุมัติ"), render: (_, r: any) => `${r.requestedBy}${r.decidedBy && r.decidedBy !== r.requestedBy ? ` / ${r.decidedBy}` : ""}` },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </>
        )}
      </Drawer>
      <CreditApplyModal open={modal === "apply"} customerCode={c?.customer.customerCode} invoices={c?.invoices || []} onClose={() => setModal(undefined)} onDone={() => { setModal(undefined); reloadAll(); }} />
      <RefundModal open={modal === "refund"} customerCode={c?.customer.customerCode} invoices={c?.invoices || []} onClose={() => setModal(undefined)} onDone={() => { setModal(undefined); reloadAll(); }} />
      <WriteoffModal open={modal === "writeoff"} customerCode={c?.customer.customerCode} invoices={c?.invoices || []} onClose={() => setModal(undefined)} onDone={() => { setModal(undefined); reloadAll(); }} />
      <SettlementModal id={settleId} onClose={() => setSettleId(undefined)} onChange={reloadAll} />
      <ReceiveModal open={receive} customerCode={c?.customer.customerCode} customerName={c?.customer.customerName} invoices={c?.invoices || []} onClose={() => setReceive(false)} onDone={() => { setReceive(false); reloadAll(); }} />
      <ReceiptModal id={receiptId} onClose={() => setReceiptId(undefined)} onChange={reloadAll} />
    </div>
  );
}
