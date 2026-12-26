"use client";
// บิลขายหน้าร้าน + กะ — ดูบิล พิมพ์ซ้ำ แก้ไขบิล (สิทธิ์ sale.edit: เลขเดิม + ประวัติ + ใบลดหนี้/เพิ่มหนี้) ยกเลิกบิล (สิทธิ์ sale.void: คืนสต๊อก + ออกใบยกเลิก), รับคืนบางรายการ (สิทธิ์ sale.return: ใบลดหนี้ + คืนเงิน) · พนักงานขายเห็นเฉพาะบิลของตัวเอง
import { openDeliveryNote } from "@/app/lib/pif/pos-delivery";
import { BillEditModal, PaymentFixList, PaymentFixModal, RevisionList } from "@/app/lib/pif/pos-edit";
import { tr } from "@/app/lib/pif/i18n";
import { PrinterOutlined } from "@ant-design/icons";
import { Button, DatePicker, Descriptions, Drawer, Input, Modal, Segmented, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { RightOutlined } from "@ant-design/icons";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { MultiTaxInvoiceModal, TaxInvoiceList } from "@/app/lib/pif/pos-tax";
import { activeReturns, hasReturnable, openReturnPrint, ReturnList, ReturnModal } from "@/app/lib/pif/pos-return";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { baht, SaleStatusTag, VAT_MODE } from "@/app/lib/pif/pos";
import { openRow, tableEmpty } from "@/app/lib/pif/table-ui";
import { UI } from "@/config/theme";

export default function PosSalesPage() {
  const api = usePif();
  const { can } = usePerms("sales");
  const [tab, setTab] = useState("sales");
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf("day"), dayjs().endOf("day")]);
  const [status, setStatus] = useState<string>("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useLoad<{ total: number; rows: any[] }>(
    () => (api.ready ? api.sales.get("/sales", { params: { from: range[0].toISOString(), to: range[1].toISOString(), status: status === "all" ? undefined : status, q: q || undefined, take: 50, skip: (page - 1) * 50 } }) : null),
    [api, range, status, q, page]
  );
  const shifts = useLoad<any[]>(() => (api.ready && tab === "shifts" ? api.sales.get("/shifts", { params: { take: 100 } }) : null), [api, tab]);
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup") : null), [api]);
  const tName = (id: string) => setup.data?.terminals.find((t: any) => t.id === id)?.code || "";
  const [open, setOpen] = useState<any>(null);
  const [shiftOpen, setShiftOpen] = useState<any>(null);
  const [multiTi, setMultiTi] = useState(false);
  const [retOpen, setRetOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [fixOpen, setFixOpen] = useState(false);
  const [editMode, setEditMode] = useState<"edit" | "discount">("edit");

  // เปิดบิล: แถวที่กดแสดงกำลังโหลด (กันกดซ้ำ/ไม่รู้ว่ากดติด)
  const [opening, setOpening] = useState<string | null>(null);
  const show = async (id: string) => {
    if (opening) return;
    setOpening(id);
    try { setOpen(await run(api.sales.get(`/sales/${id}`))); } finally { setOpening(null); }
  };
  const voidSale = (s: any) => {
    let reason = "";
    Modal.confirm({
      title: tr("ยกเลิกบิล {0}", s.docNo),
      content: (
        <div>
          <Typography.Paragraph>{tr("คืนสต๊อกทุกรายการเข้าล็อตเดิม และออกเลขที่ใบยกเลิก — บิลเดิมยังอยู่ (ดูย้อนหลังได้)")}</Typography.Paragraph>
          <Input.TextArea autoFocus placeholder={tr("เหตุผล (ต้องกรอก)")} onChange={(e) => (reason = e.target.value)} />
        </div>
      ),
      okText: tr("ยกเลิกบิล"),
      okButtonProps: { danger: true },
      onOk: async () => {
        const r = await run(api.sales.post(`/sales/${s.id}/void`, { reason }), tr("ยกเลิกบิลแล้ว"));
        if (!r) throw new Error("x");
        setOpen(r);
        list.reload();
      },
    });
  };

  return (
    <div>
      <PageCard title={tr("บิลขายหน้าร้าน / กะ")} extra={<Space><Button onClick={() => setMultiTi(true)}>{tr("ใบกำกับภาษีรวมหลายบิล")}</Button><Link href="/page/pos"><Button>{tr("กลับหน้าขาย")}</Button></Link></Space>}>
        <Tabs activeKey={tab} onChange={setTab} items={[{ key: "sales", label: tr("บิลขาย") }, { key: "shifts", label: tr("กะ") }]} />
        {tab === "sales" && (
          <>
            <Space wrap style={{ marginBottom: 8 }}>
              <DatePicker.RangePicker value={range} onChange={(v) => v && v[0] && v[1] && (setPage(1), setRange([v[0].startOf("day"), v[1].endOf("day")]))} format="DD/MM/YYYY" />
              <Segmented value={status} onChange={(v) => { setPage(1); setStatus(v as string); }} options={[{ value: "all", label: tr("ทั้งหมด") }, { value: "paid", label: tr("ชำระแล้ว") }, { value: "voided", label: tr("ยกเลิก") }]} />
              <Input.Search allowClear placeholder={tr("เลขที่ / รหัสหรือชื่อลูกค้า / พนักงาน")} onSearch={(v) => { setPage(1); setQ(v.trim()); }} style={{ width: 260 }} />
            </Space>
            <Typography.Paragraph type="secondary" style={{ margin: "0 0 8px" }}>
              {/* ยอดรวมคิดจากบิลในหน้านี้เท่านั้น (ทีละ 50) — เกิน 1 หน้าต้องบอก ไม่งั้นเข้าใจผิดว่าเป็นยอดทั้งช่วง · ยอดทั้งช่วงดูที่รายงานขาย */}
              {(list.data?.total ?? 0) > 50
                ? tr("{0} บิล · ยอดชำระแล้วเฉพาะหน้านี้ {1} บาท (ยอดทั้งช่วงดูที่รายงานขาย)", list.data?.total ?? 0, baht((list.data?.rows || []).filter((s) => s.status === "paid").reduce((a, s) => a + Number(s.total), 0)))
                : tr("{0} บิล · ยอดชำระแล้ว {1} บาท", list.data?.total ?? 0, baht((list.data?.rows || []).filter((s) => s.status === "paid").reduce((a, s) => a + Number(s.total), 0)))}
            </Typography.Paragraph>
            <Table scroll={{ x: "max-content" }}
              size="small" rowKey="id" loading={list.loading} dataSource={list.data?.rows || []}
              pagination={{ current: page, pageSize: 50, total: list.data?.total || 0, onChange: setPage, showSizeChanger: false }}
              locale={tableEmpty(list, q || status !== "all" ? tr("ไม่พบบิลตามเงื่อนไขนี้ — ลองล้างคำค้นหรือเปลี่ยนสถานะ") : tr("ไม่มีบิลในช่วงวันที่นี้"))}
              rowClassName={() => "row-clickable"}
              onRow={(s) => openRow(() => show(s.id))}
              columns={[
                { title: tr("เลขที่"), dataIndex: "docNo", render: (v, s: any) => <><b>{v}</b>{opening === s.id && <Typography.Text type="secondary" style={{ marginLeft: 6, fontSize: 12 }}>{tr("กำลังเปิด…")}</Typography.Text>}{s.docKind === "delivery" && <Tag color="blue" style={{ marginLeft: 4 }}>{tr("ใบส่งสินค้า")}</Tag>}{s.voidDocNo && <div style={{ fontSize: 12, color: UI.danger }}>{s.voidDocNo}</div>}</> },
                { title: tr("เวลา"), dataIndex: "paidAt", render: dateTime },
                { title: tr("เครื่อง"), dataIndex: "terminalId", render: tName },
                { title: tr("รหัสลูกค้า"), dataIndex: "customerCode", width: 110, render: (v) => (v ? <b>{v}</b> : <Typography.Text type="secondary">-</Typography.Text>) },
                { title: tr("ลูกค้า"), dataIndex: "customerName", render: (v) => v || tr("ลูกค้าทั่วไป") },
                { title: tr("ชำระ"), dataIndex: "payments", render: (ps: any[], r: any) => (r.paymentNet ? <>{r.paymentNet.map((p: any) => <Tag key={p.method}>{p.name} {baht(p.amount)}</Tag>)}<Tag color="orange">{tr("แก้การชำระ")}</Tag></> : ps.map((p) => <Tag key={p.id}>{p.methodName} {baht(p.amount)}</Tag>)) },
                { title: tr("ยอด"), dataIndex: "total", align: "right", render: (v) => <b>{baht(v)}</b> },
                { title: tr("พนักงาน"), dataIndex: "seller" },
                { title: tr("สถานะ"), dataIndex: "status", render: (v, s: any) => <><SaleStatusTag s={v} />{s.returns?.length > 0 && <Tag color="orange">{tr("คืน {0} บาท", baht(s.returns.reduce((a: number, r: any) => a + Number(r.total), 0)))}</Tag>}</> },
                { key: "go", width: 32, render: () => <RightOutlined style={{ color: UI.textSecondary }} aria-hidden /> },
              ]}
            />
          </>
        )}
        {tab === "shifts" && (
          <Table scroll={{ x: "max-content" }}
            size="small" rowKey="id" loading={shifts.loading} dataSource={shifts.data || []}
            locale={tableEmpty(shifts, tr("ยังไม่มีกะ — เปิดกะได้ที่หน้าขาย"))}
            rowClassName={() => "row-clickable"}
            onRow={(s) => openRow(async () => setShiftOpen(await run(api.sales.get(`/shifts/${s.id}`))))}
            columns={[
              { title: tr("เครื่อง"), dataIndex: "terminalId", render: tName },
              { title: tr("เปิด"), render: (_, s: any) => `${dateTime(s.openedAt)} · ${s.openedBy}` },
              { title: tr("ปิด"), render: (_, s: any) => (s.closedAt ? `${dateTime(s.closedAt)} · ${s.closedBy}` : <Tag color="green">{tr("เปิดอยู่")}</Tag>) },
              { title: tr("เงินตั้งต้น"), dataIndex: "openingCash", align: "right", render: baht },
              { title: tr("ส่วนต่าง"), dataIndex: "diffTotal", align: "right", render: (v) => (v == null ? "-" : <b style={{ color: Number(v) < 0 ? UI.danger : Number(v) > 0 ? UI.warning : undefined }}>{baht(v)}</b>) },
              { title: tr("หมายเหตุ"), dataIndex: "note" },
              { key: "go", width: 32, render: () => <RightOutlined style={{ color: UI.textSecondary }} aria-hidden /> },
            ]}
          />
        )}
      </PageCard>
      <MultiTaxInvoiceModal api={api} open={multiTi} onClose={() => setMultiTi(false)} />

      <Drawer open={!!open} onClose={() => setOpen(null)} width="min(720px, 100vw)" title={open ? <>{open.docNo} {open.revision > 0 && <Tag color="purple">{tr("แก้ไขครั้งที่ {0}", open.revision)}</Tag>}</> : ""} extra={open && (
        <Space wrap style={{ justifyContent: "flex-end" }}>
          {open.status === "paid" && can("sale.edit") && !activeReturns(open).length && <Button onClick={() => { setEditMode("edit"); setEditOpen(true); }}>{tr("แก้ไขบิล")}</Button>}
          {open.status === "paid" && can("sale.edit") && !activeReturns(open).length && <Button onClick={() => { setEditMode("discount"); setEditOpen(true); }}>{tr("ลดราคา (CN)")}</Button>}
          {open.status === "paid" && can("sale.edit") && <Button onClick={() => setFixOpen(true)}>{tr("แก้การชำระ")}</Button>}
          {open.docKind === "delivery"
            ? <Button icon={<PrinterOutlined />} onClick={() => openDeliveryNote(open.id)}>{tr("พิมพ์ใบส่งสินค้า")}</Button>
            : <>
              <Button icon={<PrinterOutlined />} onClick={() => window.open(`/print/pos-receipt/${open.id}`, "_blank", "width=420,height=700")}>{tr("พิมพ์ซ้ำ")}</Button>
              <Button icon={<PrinterOutlined />} onClick={() => openDeliveryNote(open.id)}>{tr("พิมพ์ใบส่งสินค้า")}</Button>
            </>}
          {open.status === "paid" && can("sale.return") && hasReturnable(open) && <Button onClick={() => setRetOpen(true)}>{tr("รับคืนสินค้า")}</Button>}
          {open.status === "paid" && can("sale.void") && !activeReturns(open).length && <Button danger onClick={() => voidSale(open)}>{tr("ยกเลิกบิล")}</Button>}
        </Space>
      )}>
        {open && (
          <>
            <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
              <Descriptions.Item label={tr("สถานะ")}><SaleStatusTag s={open.status} /></Descriptions.Item>
              <Descriptions.Item label={tr("เวลา")}>{dateTime(open.paidAt)}</Descriptions.Item>
              <Descriptions.Item label={tr("เครื่อง")}>{open.terminal?.code} {open.terminal?.name}</Descriptions.Item>
              <Descriptions.Item label={tr("พนักงาน")}>{open.seller}{open.createdBy !== open.seller ? ` (${tr("บันทึกโดย")} ${open.createdBy})` : ""}</Descriptions.Item>
              <Descriptions.Item label={tr("ลูกค้า")}>{open.customerCode ? <b style={{ marginInlineEnd: 6 }}>{open.customerCode}</b> : null}{open.customerName || tr("ลูกค้าทั่วไป")}</Descriptions.Item>
              <Descriptions.Item label={tr("ระดับราคา / VAT")}>{open.priceLevel} · {VAT_MODE[open.vatMode]}</Descriptions.Item>
              {open.status === "voided" && <Descriptions.Item label={tr("ยกเลิก")} span={2}><Typography.Text type="danger">{open.voidDocNo} · {dateTime(open.voidedAt)} · {open.voidedBy} — {open.voidReason}</Typography.Text></Descriptions.Item>}
            </Descriptions>
            <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} style={{ marginTop: 12 }} dataSource={open.lines}
              columns={[
                { title: tr("สินค้า"), render: (_, l: any) => <>{l.name} <Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.productCode}</Typography.Text>{l.belowCost && <Tag color="orange" style={{ marginLeft: 4 }}>{tr("ต่ำกว่าทุน")}</Tag>}{l.priceSource === "MANUAL" && <Tag color="gold">{tr("แก้ราคา")}</Tag>}{l.lineType === "free_gift" && <Tag color="magenta">{tr("แถม")}{l.freeReason ? `: ${l.freeReason}` : ""}</Tag>}</> },
                { title: tr("จำนวน"), render: (_, l: any) => `${Number(l.qty)} ${l.unitName}` },
                { title: tr("ราคา"), dataIndex: "unitPrice", align: "right", render: baht },
                { title: tr("ลด/หน่วย"), dataIndex: "discountPerUnit", align: "right", render: (v) => (Number(v) ? baht(v) : "") },
                { title: tr("รวม"), dataIndex: "lineTotal", align: "right", render: baht },
              ]}
            />
            <Descriptions size="small" column={1} bordered style={{ marginTop: 12, maxWidth: 360, marginLeft: "auto" }}>
              {Number(open.billDiscount) > 0 && <Descriptions.Item label={tr("ส่วนลดท้ายบิล")}>-{baht(open.billDiscount)}</Descriptions.Item>}
              {Number(open.promoDiscount) > 0 && <Descriptions.Item label={tr("ส่วนลดจากโปร")}>-{baht(open.promoDiscount)}</Descriptions.Item>}
              {(open.promotions || []).length > 0 && <Descriptions.Item label={tr("โปรที่ได้")}>{open.promotions.map((p: any) => `${p.promoNo} ${p.name} × ${p.sets}`).join(", ")}</Descriptions.Item>}
              {Number(open.pointsDiscount) > 0 && <Descriptions.Item label={tr("ส่วนลดจากแต้ม ({0} แต้ม)", Number(open.pointsRedeemed).toLocaleString())}>-{baht(open.pointsDiscount)}</Descriptions.Item>}
              {Number(open.pointsEarned) > 0 && <Descriptions.Item label={tr("แต้มที่ได้")}>+{Number(open.pointsEarned).toLocaleString()}</Descriptions.Item>}
              <Descriptions.Item label={tr("มูลค่าก่อน VAT")}>{baht(open.beforeVat)}</Descriptions.Item>
              <Descriptions.Item label={tr("VAT")}>{baht(open.vatAmount)}</Descriptions.Item>
              <Descriptions.Item label={tr("ยอดสุทธิ")}><b>{baht(open.total)}</b></Descriptions.Item>
              {open.paymentNet
                ? open.paymentNet.map((p: any) => <Descriptions.Item key={p.method} label={`${p.name} ${tr("(หลังแก้)")}`}>{baht(p.amount)}</Descriptions.Item>)
                : open.payments.map((p: any) => <Descriptions.Item key={p.id} label={p.methodName}>{baht(p.amount)}{p.ref ? ` (${p.ref})` : ""}</Descriptions.Item>)}
              {Number(open.rounding) !== 0 && <Descriptions.Item label={tr("ปัดเศษเงินสด")}>{baht(open.rounding)}</Descriptions.Item>}
              <Descriptions.Item label={tr("รับมา / ทอน")}>{baht(open.received)} / {baht(open.change)}</Descriptions.Item>
            </Descriptions>
            {open.revision > 0 && <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>{tr("แก้ไขล่าสุด {0} โดย {1}", dateTime(open.editedAt), open.editedBy)}</Typography.Paragraph>}
            <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("ประวัติการแก้ไขบิล")}</Typography.Title>
            <RevisionList api={api} sale={open} />
            <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("ประวัติแก้ประเภทการชำระ")}</Typography.Title>
            <PaymentFixList api={api} sale={open} />
            <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("ใบกำกับภาษีเต็มรูป")}</Typography.Title>
            <TaxInvoiceList api={api} sale={open} canVoid={can("sale.void")} onChanged={async () => setOpen(await run(api.sales.get(`/sales/${open.id}`)))} />
            <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("รับคืนสินค้า / ใบลดหนี้")}</Typography.Title>
            <ReturnList sale={open} api={api} canVoid={can("sale.void")} onChanged={async () => { setOpen(await run(api.sales.get(`/sales/${open.id}`))); list.reload(); }} />
          </>
        )}
      </Drawer>
      {open && <PaymentFixModal api={api} sale={open} setup={setup.data} open={fixOpen} onClose={() => setFixOpen(false)}
        onDone={async () => { setFixOpen(false); setOpen({ ...(await run<any>(api.sales.get(`/sales/${open.id}`))), _fx: Date.now() }); list.reload(); }} />}
      {open && <BillEditModal api={api} sale={open} setup={setup.data} open={editOpen} mode={editMode} onClose={() => setEditOpen(false)}
        onDone={async () => { setEditOpen(false); setOpen(await run(api.sales.get(`/sales/${open.id}`))); list.reload(); }} />}
      {open && <ReturnModal api={api} sale={open} setup={setup.data} open={retOpen} onClose={() => setRetOpen(false)}
        onDone={async (r) => { setRetOpen(false); openReturnPrint(r.id); setOpen(await run(api.sales.get(`/sales/${open.id}`))); list.reload(); }} />}

      <Drawer open={!!shiftOpen} onClose={() => setShiftOpen(null)} width="min(520px, 100vw)" title={tr("สรุปกะ")}
        extra={shiftOpen && <Button icon={<PrinterOutlined />} onClick={() => window.open(`/print/pos-shift/${shiftOpen.shift.id}`, "_blank", "width=420,height=700")}>{tr("พิมพ์รายงานกะ")}</Button>}>
        {shiftOpen && (
          <Descriptions size="small" column={1} bordered>
            <Descriptions.Item label={tr("เครื่อง")}>{tName(shiftOpen.shift.terminalId)}</Descriptions.Item>
            <Descriptions.Item label={tr("เปิด")}>{dateTime(shiftOpen.shift.openedAt)} · {shiftOpen.shift.openedBy}</Descriptions.Item>
            <Descriptions.Item label={tr("ปิด")}>{shiftOpen.shift.closedAt ? `${dateTime(shiftOpen.shift.closedAt)} · ${shiftOpen.shift.closedBy}` : "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("บิล")}>{shiftOpen.bills} ({tr("ยกเลิก {0}", shiftOpen.voided)})</Descriptions.Item>
            <Descriptions.Item label={tr("ยอดขาย / VAT")}>{baht(shiftOpen.total)} / {baht(shiftOpen.vat)}</Descriptions.Item>
            {shiftOpen.edits?.count > 0 && <Descriptions.Item label={tr("แก้ไขบิล (ส่วนต่าง)")}>{tr("{0} ครั้ง · รับเพิ่ม {1} · คืนเงิน {2}", shiftOpen.edits.count, baht(shiftOpen.edits.collect), baht(shiftOpen.edits.refund))}</Descriptions.Item>}
            {shiftOpen.returns?.count > 0 && <Descriptions.Item label={tr("รับคืน / คืนเงิน")}>{tr("{0} ใบ · {1} บาท (VAT {2})", shiftOpen.returns.count, baht(shiftOpen.returns.total), baht(shiftOpen.returns.vat))}</Descriptions.Item>}
            {Object.entries(shiftOpen.byMethod).map(([k, v]: any) => (
              <Descriptions.Item key={k} label={v.name}>{baht(v.amount)} ({tr("{0} รายการ", v.count)}){v.refund ? ` · ${tr("หักคืนเงิน {0}", baht(v.refund))}` : ""}{shiftOpen.shift.counted?.[k] !== undefined && k !== "CASH" ? ` · ${tr("นับได้")} ${baht(shiftOpen.shift.counted[k])}` : ""}</Descriptions.Item>
            ))}
            <Descriptions.Item label={tr("เงินสดที่ควรมี")}>{baht(shiftOpen.cash.expected)} ({tr("ตั้งต้น {0} + ขาย {1} + เข้า {2} − ออก {3}", baht(shiftOpen.cash.opening), baht(shiftOpen.cash.sales), baht(shiftOpen.cash.in), baht(shiftOpen.cash.out))}{shiftOpen.cash.refund ? ` − ${tr("คืนเงิน {0}", baht(shiftOpen.cash.refund))}` : ""})</Descriptions.Item>
            {shiftOpen.shift.counted && <Descriptions.Item label={tr("เงินสดนับได้")}>{baht(shiftOpen.shift.counted.CASH)}</Descriptions.Item>}
            {shiftOpen.shift.diffTotal != null && <Descriptions.Item label={tr("ส่วนต่างรวม")}><b>{baht(shiftOpen.shift.diffTotal)}</b></Descriptions.Item>}
            {shiftOpen.shift.cash?.map((c: any) => <Descriptions.Item key={c.id} label={c.kind === "in" ? tr("เงินเข้า") : tr("เงินออก")}>{baht(c.amount)} · {c.reason} · {c.by}</Descriptions.Item>)}
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
