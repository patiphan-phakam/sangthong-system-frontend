"use client";
// ของแถมที่แจกจริง (จากบิลขาย) + ใบเบิกของแถมคืนจากบริษัท (CL) + รับของ/เงินคืน — spec sales-promo ข้อ 5
// ข้อมูลของแถมมาจากระบบขาย (purchasing ดึงจาก sales) — ใบเบิก 1 ใบ / 1 บริษัท จากรายการที่ยังไม่เบิก
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined, PrinterOutlined } from "@ant-design/icons";
import { downloadCsv } from "@/app/lib/pif/cards";
import { Alert, Button, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, Modal, Segmented, Select, Space, Statistic, Table, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

const CLAIM_STATUS: Record<string, [string, string]> = { sent: [tr("ส่งแล้ว"), "blue"], partial: [tr("ได้คืนบางส่วน"), "orange"], done: [tr("ได้คืนครบ"), "green"], voided: [tr("ยกเลิก"), "default"] };
const KIND: Record<string, string> = { goods: tr("ขอคืนเป็นของ"), money: tr("ขอคืนเป็นเงิน") };
const fq = (v: number) => Number(v || 0).toLocaleString("th-TH", { maximumFractionDigits: 3 });

function Gifts({ onClaimed }: { onClaimed: (id: string) => void }) {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf("month"), dayjs()]);
  const [supplierId, setSupplierId] = useState<string>();
  const [claim, setClaim] = useState("unclaimed");
  const [scope, setScope] = useState("promo");
  const [sel, setSel] = useState<string[]>([]);
  const params = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD"), supplierId, claim, scope };
  const r = useLoad<any>(() => (api.ready ? api.purchasing.get("/promo-gifts", { params }) : null), [api, JSON.stringify(params)]);
  const rows: any[] = r.data?.rows || [];
  const exportCsv = () => {
    const sup = supplierId ? (rows.find((x: any) => x.supplierId === supplierId)?.supplierName || "supplier") : "all";
    downloadCsv(`free-gifts-${params.from}-${params.to}-${String(sup).split(" ")[0]}.csv`, [
      [tr("วันที่"), tr("บิล"), tr("รหัสลูกค้า"), tr("ร้าน / ลูกค้า"), tr("เลขที่โปร"), tr("โปร"), tr("โปรนับยอดจาก"), tr("รหัสสินค้า"), tr("ของแถม"), tr("จำนวน"), tr("หน่วย"), tr("ลูกค้าคืน (หน่วยย่อย)"), tr("บริษัท"), tr("คืนเป็น"), tr("มูลค่า"), tr("ใบเบิก")],
      ...rows.map((x: any) => [dayjs(x.paidAt).format("YYYY-MM-DD HH:mm"), x.docNo, x.customerCode || "", x.customerName || tr("ลูกค้าทั่วไป"), x.promoNo || "", x.promoName || (x.freeReason ? `${tr("นอกโปร")}: ${x.freeReason}` : tr("นอกโปร")), x.promoScope || "", x.productCode, x.name, x.qty, x.unitName, x.returnedBase || 0, x.supplierName || tr("ร้านออกเอง"), x.kind ? KIND[x.kind] : "", x.value, x.claim?.no || ""]),
    ]);
  };
  const picked = rows.filter((x) => sel.includes(x.saleLineId));
  const sups = Array.from(new Set(picked.map((x) => x.supplierId)));
  const create = () => {
    let note = "";
    Modal.confirm({
      title: tr("ออกใบเบิกของแถมคืน"), width: 520,
      content: <>
        <p>{tr("{0} · {1} รายการ · มูลค่า {2} บาท", picked[0]?.supplierName, picked.length, money(picked.reduce((t, x) => t + x.value, 0)))}</p>
        <Input.TextArea rows={2} placeholder={tr("หมายเหตุ (ถ้ามี)")} onChange={(e) => (note = e.target.value)} />
      </>,
      okText: tr("ออกใบ"), cancelText: tr("ยกเลิก"),
      onOk: async () => {
        const c: any = await run(api.purchasing.post("/promo-claims", { supplierId: sups[0], saleLineIds: sel, note: note || undefined }), tr("ออกใบเบิกแล้ว"));
        if (c) { setSel([]); r.reload(); onClaimed(c.id); }
      },
    });
  };
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker.RangePicker format="DD/MM/YYYY" value={range} onChange={(v) => v && setRange(v as any)} allowClear={false} />
        <Button onClick={() => setRange([dayjs().startOf("month"), dayjs()])}>{tr("เดือนนี้")}</Button>
        <Button onClick={() => setRange([dayjs().subtract(1, "month").startOf("month"), dayjs().subtract(1, "month").endOf("month")])}>{tr("เดือนที่แล้ว")}</Button>
        <SupplierSelect activeOnly={false} value={supplierId} onChange={(v: any) => setSupplierId(v)} allowClear style={{ width: 260 }} />
        <Segmented value={scope} onChange={(v) => { setScope(String(v)); setSel([]); }} options={[{ value: "promo", label: tr("ตามโปร") }, { value: "out", label: tr("แถมนอกโปร") }, { value: "all", label: tr("ทั้งหมด") }]} />
        {scope !== "out" && <Segmented value={claim} onChange={(v) => { setClaim(String(v)); setSel([]); }} options={[{ value: "unclaimed", label: tr("ยังไม่เบิก") }, { value: "claimed", label: tr("เบิกแล้ว") }, { value: "all", label: tr("ทั้งหมด") }]} />}
      </Space>
      {r.data?.truncated && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("รายการเยอะเกิน แสดงบางส่วน — แคบช่วงวันที่ลง")} />}
      <Space style={{ marginBottom: 8 }} wrap>
        <Statistic title={tr("รายการ")} value={r.data?.totals?.lines || 0} />
        <Statistic title={tr("มูลค่ารวม (บาท)")} value={r.data?.totals?.value || 0} precision={2} style={{ marginLeft: 24 }} />
        {scope !== "out" && <Statistic title={tr("ยังไม่เบิก (บาท)")} value={r.data?.totals?.unclaimed || 0} precision={2} style={{ marginLeft: 24 }} />}
        {/* ส่งผู้แทน (SRC-0123): ไฟล์ CSV เปิดด้วย Excel ได้ — ตามตัวกรองที่เลือก (กรองบริษัทก่อนส่ง) */}
        <Button icon={<DownloadOutlined />} style={{ marginLeft: 24 }} disabled={!rows.length} onClick={exportCsv}>{tr("ส่งออก Excel")}</Button>
      </Space>
      {can("promo.claim") && scope !== "out" && (
        <Space style={{ marginBottom: 8 }}>
          <Button type="primary" disabled={!sel.length || sups.length !== 1} onClick={create}>{tr("ออกใบเบิกคืน (CL) จาก {0} รายการที่เลือก", sel.length)}</Button>
          {sups.length > 1 && <Typography.Text type="danger">{tr("ใบหนึ่งเบิกได้บริษัทเดียว")}</Typography.Text>}
        </Space>
      )}
      <Table rowKey="saleLineId" size="small" loading={r.loading} dataSource={rows} scroll={{ x: 1100 }} pagination={{ pageSize: 50 }}
        rowSelection={can("promo.claim") && scope !== "out" ? { selectedRowKeys: sel, onChange: (k) => setSel(k as string[]), getCheckboxProps: (x: any) => ({ disabled: !!x.claim || !x.claimable || !(x.netBase > 0) }) } : undefined}
        columns={[
          { title: tr("วันที่"), dataIndex: "paidAt", render: dateTime, width: 140 },
          { title: tr("บิล"), dataIndex: "docNo" },
          { title: tr("ร้าน / ลูกค้า"), render: (_, x: any) => (x.customerName ? <>{x.customerCode && <b style={{ marginInlineEnd: 6 }}>{x.customerCode}</b>}{x.customerName}</> : <Typography.Text type="secondary">{tr("ลูกค้าทั่วไป")}</Typography.Text>) },
          { title: tr("โปร"), render: (_, x: any) => (x.promoNo ? <>{x.promoNo}<div style={{ fontSize: 12, color: "#888" }}>{x.promoName}</div></> : <Tag>{tr("นอกโปร")}{x.freeReason ? `: ${x.freeReason}` : ""}</Tag>) },
          { title: tr("โปรนับยอดจาก"), width: 200, render: (_, x: any) => x.promoScope || "-" },
          { title: tr("ของแถม"), render: (_, x: any) => <>{x.name}<div style={{ fontSize: 12, color: "#888" }}>{x.productCode}</div></> },
          { title: tr("จำนวน"), align: "right", render: (_, x: any) => <>{fq(x.qty)} {x.unitName}{x.returnedBase > 0 && <div style={{ fontSize: 12, color: "#c41d7f" }}>{tr("ลูกค้าคืน {0}", fq(x.returnedBase))}</div>}</> },
          { title: tr("บริษัท"), render: (_, x: any) => x.supplierName || <Typography.Text type="secondary">{tr("ร้านออกเอง")}</Typography.Text> },
          { title: tr("คืนเป็น"), render: (_, x: any) => (x.kind ? <>{KIND[x.kind]}{!x.claimable && <div><Tag>{tr("โปรไม่ได้ติ๊กเคลมได้")}</Tag></div>}</> : "-") },
          { title: tr("มูลค่า"), dataIndex: "value", align: "right", render: money },
          { title: tr("ใบเบิก"), render: (_, x: any) => (x.claim ? <a onClick={() => onClaimed(x.claim.id)}>{x.claim.no}</a> : "-") },
        ]} />
    </>
  );
}

function ClaimDrawer({ id, onClose, onChange }: { id: string; onClose: () => void; onChange: () => void }) {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const d = useLoad<any>(() => (api.ready ? api.purchasing.get(`/promo-claims/${id}`) : null), [api, id]);
  const c = d.data;
  const [goods, setGoods] = useState(false);
  const [moneyOpen, setMoneyOpen] = useState(false);
  const [fg] = Form.useForm();
  const [fm] = Form.useForm();
  const reload = () => { d.reload(); onChange(); };
  const openGoods = () => {
    fg.setFieldsValue({ lines: (c.progress.goods || []).filter((g: any) => g.outstanding > 0).map((g: any) => ({ proId: g.proId, name: g.name, qtyBase: g.outstanding, locationCode: "UNASSIGNED" })) });
    setGoods(true);
  };
  const saveGoods = async () => {
    const v = await fg.validateFields().catch(() => null);
    if (!v) return;
    const lines = v.lines.filter((l: any) => l.qtyBase > 0).map((l: any) => ({ ...l, name: undefined, expDate: l.expDate.format("YYYY-MM-DD") }));
    if (await run(api.purchasing.post(`/promo-claims/${id}/receive-goods`, { lines, note: v.note }), tr("รับของเข้าสต๊อกแล้ว"))) { setGoods(false); reload(); }
  };
  const saveMoney = async () => {
    const v = await fm.validateFields().catch(() => null);
    if (v && (await run(api.purchasing.post(`/promo-claims/${id}/receive-money`, v), tr("บันทึกรับเงินแล้ว")))) { setMoneyOpen(false); fm.resetFields(); reload(); }
  };
  const voidIt = () => {
    let reason = "";
    Modal.confirm({ title: tr("ยกเลิกใบเบิก — รายการกลับไปเป็น \"ยังไม่เบิก\""), content: <Input.TextArea rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />, okText: tr("ยืนยัน"), cancelText: tr("ยกเลิก"),
      onOk: async () => { if (!reason.trim()) throw new Error(); if (await run(api.purchasing.post(`/promo-claims/${id}/void`, { reason }), tr("ยกเลิกแล้ว"))) reload(); } });
  };
  const p = c?.progress;
  return (
    <Drawer open width="min(980px, 100vw)" onClose={onClose} title={c ? <Space>{c.no}<Tag color={CLAIM_STATUS[c.status]?.[1]}>{CLAIM_STATUS[c.status]?.[0]}</Tag></Space> : "…"}
      extra={c && (
        <Space wrap>
          <Button icon={<PrinterOutlined />} href={`/print/promo-claim/${c.id}`} target="_blank">{tr("พิมพ์ / PDF")}</Button>
          {c.status !== "voided" && can("promo.claim_receive") && p.goods.some((g: any) => g.outstanding > 0) && <Button type="primary" onClick={openGoods}>{tr("รับของเคลมคืน (ไม่มี PO)")}</Button>}
          {c.status !== "voided" && can("promo.claim") && p.money > 0 && <Button onClick={() => setMoneyOpen(true)}>{tr("รับเงินคืน")}</Button>}
          {c.status === "sent" && !c.receipts.length && can("promo.claim") && <Button danger onClick={voidIt}>{tr("ยกเลิกใบ")}</Button>}
        </Space>
      )}>
      {c && (
        <>
          {c.status === "voided" && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={tr("ยกเลิกโดย {0} · {1}", c.voidedBy, c.voidReason)} />}
          <Descriptions size="small" column={2} bordered style={{ marginBottom: 12 }}>
            <Descriptions.Item label={tr("บริษัท")}>{c.supplier.code} {c.supplier.name}</Descriptions.Item>
            <Descriptions.Item label={tr("ออกโดย")}>{c.createdBy} · {dateTime(c.createdAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("ขอคืนเป็นของ (มูลค่าทุน)")}>{money(c.goodsValue)}</Descriptions.Item>
            <Descriptions.Item label={tr("ขอคืนเป็นเงิน")}>{money(p.money)} · {tr("ได้แล้ว")} {money(p.moneyReceived)}</Descriptions.Item>
            {c.note && <Descriptions.Item label={tr("หมายเหตุ")} span={2}>{c.note}</Descriptions.Item>}
          </Descriptions>
          {p.goods.length > 0 && (
            <>
              <Typography.Title level={5}>{tr("สรุปของที่ขอคืน (หน่วยเล็กสุด)")}</Typography.Title>
              <Table scroll={{ x: "max-content" }} rowKey="proId" size="small" pagination={false} dataSource={p.goods} style={{ marginBottom: 12 }} columns={[
                { title: tr("สินค้า"), render: (_, g: any) => <>{g.name}<div style={{ fontSize: 12, color: "#888" }}>{g.productCode}</div></> },
                { title: tr("ขอคืน"), dataIndex: "claimed", align: "right", render: fq },
                { title: tr("รับแล้ว"), dataIndex: "received", align: "right", render: fq },
                { title: tr("ค้าง"), dataIndex: "outstanding", align: "right", render: (v) => (v > 0 ? <b>{fq(v)}</b> : "0") },
                { title: tr("มูลค่า"), dataIndex: "value", align: "right", render: money },
              ]} />
            </>
          )}
          <Typography.Title level={5}>{tr("รายละเอียดทุกบิล")}</Typography.Title>
          <Table scroll={{ x: "max-content" }} rowKey="id" size="small" dataSource={c.lines} pagination={{ pageSize: 20 }} columns={[
            { title: tr("วันที่"), dataIndex: "paidAt", render: dateTime },
            { title: tr("บิล"), dataIndex: "saleDocNo" },
            { title: tr("ร้าน"), dataIndex: "customerName", render: (v) => v || tr("ลูกค้าทั่วไป") },
            { title: tr("โปร"), dataIndex: "promoNo" },
            { title: tr("ของแถม"), dataIndex: "name" },
            { title: tr("จำนวน (หน่วยเล็กสุด)"), dataIndex: "qtyBase", align: "right", render: fq },
            { title: tr("คืนเป็น"), dataIndex: "kind", render: (k) => KIND[k] },
            { title: tr("มูลค่า"), dataIndex: "value", align: "right", render: money },
          ]} />
          {c.receipts.length > 0 && (
            <>
              <Typography.Title level={5}>{tr("การรับคืน")}</Typography.Title>
              <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={c.receipts} columns={[
                { title: tr("เลขที่"), dataIndex: "no" },
                { title: tr("วันที่"), dataIndex: "at", render: dateTime },
                { title: tr("รับ"), render: (_, r: any) => (r.kind === "money" ? tr("เงิน {0} บาท", money(r.amount)) : r.lines.map((l: any, i: number) => <div key={i}>{p.goods.find((g: any) => g.proId === l.proId)?.name || l.proId} {fq(l.qtyBase)} · {tr("ล็อต")} {l.lotNo} · {tr("หมดอายุ")} {day(l.expDate)}</div>)) },
                { title: tr("หมายเหตุ"), dataIndex: "note" },
                { title: tr("โดย"), dataIndex: "by" },
              ]} />
            </>
          )}
          <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("ประวัติ")}</Typography.Title>
          <Timeline items={c.history.map((h: any) => ({ children: <><b>{h.action}</b> · {h.actor} · <Typography.Text type="secondary">{dateTime(h.at)}</Typography.Text>{h.detail?.reason && <div>{tr("เหตุผล:")} {h.detail.reason}</div>}</> }))} />
        </>
      )}
      <Modal open={goods} title={tr("รับของเคลมคืนจากโปร (ไม่มี PO) — ไม่คิดราคา ไม่ตั้งหนี้ เข้าสต๊อก")} width={900} okText={tr("รับเข้า")} cancelText={tr("ยกเลิก")} onOk={saveGoods} onCancel={() => setGoods(false)} destroyOnClose>
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("รับได้ไม่เกินที่ค้าง — ของที่เกินให้รับเป็นของไม่มี PO ที่หน้ารับสินค้า · จำนวนเป็นหน่วยเล็กสุด")} />
        <Form form={fg} layout="vertical">
          <Form.List name="lines">
            {(fields) => fields.map((f) => (
              <Space key={f.key} wrap align="start">
                <Form.Item name={[f.name, "proId"]} hidden><Input /></Form.Item>
                <Form.Item label={tr("สินค้า")} style={{ width: 220 }}><Typography.Text>{fg.getFieldValue(["lines", f.name, "name"])}</Typography.Text></Form.Item>
                <Form.Item name={[f.name, "qtyBase"]} label={tr("จำนวน")} rules={[{ required: true }]}><InputNumber min={0} /></Form.Item>
                <Form.Item name={[f.name, "lotNo"]} label={tr("ล็อต")} rules={[{ required: true, message: tr("ใส่ล็อต") }]}><Input style={{ width: 120 }} /></Form.Item>
                <Form.Item name={[f.name, "expDate"]} label={tr("วันหมดอายุ")} rules={[{ required: true, message: tr("เลือกวัน") }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
                <Form.Item name={[f.name, "locationCode"]} label={tr("จุดวาง")} rules={[{ required: true }]}><Input style={{ width: 130 }} /></Form.Item>
              </Space>
            ))}
          </Form.List>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input /></Form.Item>
        </Form>
      </Modal>
      <Modal open={moneyOpen} title={tr("รับเงินคืน")} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveMoney} onCancel={() => setMoneyOpen(false)}>
        <Form form={fm} layout="vertical">
          <Form.Item name="amount" label={tr("จำนวนเงิน (บาท)")} rules={[{ required: true }]}><InputNumber min={0.01} style={{ width: 200 }} /></Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุ (เช่น โอน / หักหนี้)")} rules={[{ required: true, message: tr("ใส่หมายเหตุ") }]}><Input /></Form.Item>
        </Form>
      </Modal>
    </Drawer>
  );
}

export default function PromoClaimsPage() {
  const api = usePif();
  const [tab, setTab] = useState("gifts");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<string>();
  const list = useLoad<any[]>(() => (api.ready && tab === "claims" ? api.purchasing.get("/promo-claims", { params: { status: status || undefined } }) : null), [api, tab, status]);
  const { byId } = useSuppliers();
  void byId;
  const total = useMemo(() => (list.data || []).reduce((t, c) => t + Number(c.goodsValue) + Number(c.moneyValue), 0), [list.data]);
  return (
    <div>
      <PageCard title={tr("ของแถมที่แจก / ใบเบิกคืน (CL)")}>
        <Segmented value={tab} onChange={(v) => setTab(String(v))} style={{ marginBottom: 12 }} options={[{ value: "gifts", label: tr("รายงานของแถมที่แจก") }, { value: "claims", label: tr("ใบเบิกของแถมคืน") }]} />
        {tab === "gifts" ? <Gifts onClaimed={(id) => setOpen(id)} /> : (
          <>
            <Space style={{ marginBottom: 12 }} wrap>
              <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "", label: tr("ทั้งหมด") }, ...Object.entries(CLAIM_STATUS).map(([value, [label]]) => ({ value, label }))]} />
              <Typography.Text type="secondary">{tr("มูลค่ารวม {0} บาท", money(total))}</Typography.Text>
            </Space>
            <Table scroll={{ x: "max-content" }} rowKey="id" loading={list.loading} dataSource={list.data || []} columns={[
              { title: tr("เลขที่"), dataIndex: "no", render: (v, c: any) => <a onClick={() => setOpen(c.id)}>{v}</a> },
              { title: tr("วันที่"), dataIndex: "createdAt", render: day },
              { title: tr("บริษัท"), render: (_, c: any) => `${c.supplier.code} ${c.supplier.name}` },
              { title: tr("รายการ"), render: (_, c: any) => c._count.lines, align: "right" },
              { title: tr("ขอคืนเป็นของ"), dataIndex: "goodsValue", align: "right", render: money },
              { title: tr("ขอคืนเป็นเงิน"), dataIndex: "moneyValue", align: "right", render: money },
              { title: tr("สถานะ"), dataIndex: "status", render: (s) => <Tag color={CLAIM_STATUS[s]?.[1]}>{CLAIM_STATUS[s]?.[0]}</Tag> },
            ]} />
          </>
        )}
      </PageCard>
      {open && <ClaimDrawer id={open} onClose={() => setOpen(undefined)} onChange={() => list.reload()} />}
    </div>
  );
}
