"use client";
// ข้อมูลประกอบการตัดสินใจสั่งซื้อ/อนุมัติ PO (ขอจากพี่แจ็คตอนทดสอบ UAT 2026-11-19)
// แท็บ: ยอดขาย/สต๊อก · สินค้าทุกตัวในแผนก · ดีล · โปรโมชั่นที่จัดอยู่ · ข้อตกลงกับบริษัท + เอกสารแนบ
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Form, Input, Modal, Popconfirm, Progress, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { AttachmentBox, AttachmentList, FilePicker, FileTags } from "@/app/lib/pif/attachments";
import { dealText } from "@/app/lib/pif/deal-form";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { MonthBars, monthLabel } from "@/app/lib/pif/month-bars";
import { useProductNames } from "@/app/lib/pif/pickers";

const PAY: Record<string, string> = { per_invoice: tr("จ่ายรายใบ"), monthly: tr("รวมจ่ายรายเดือน") };

export function DecisionPanel({ po, st, onAddLine }: { po: any; st: string; onAddLine?: (row: any) => Promise<void> }) {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const poProIds = Array.from(new Set((po.lines || []).map((l: any) => l.proId))) as string[];
  const reorder = useLoad<any>(() => (api.ready ? api.purchasing.get("/reorder", { params: po.departmentId || po.supplierId ? { supplierId: po.supplierId, ...(po.departmentId ? { departmentId: po.departmentId } : {}) } : { proIds: poProIds.join(",") } }) : null), [api, po.id, po.departmentId, po.supplierId]);
  const ctx = useLoad<any>(() => (api.ready ? api.purchasing.get(`/pos/${po.id}/context`) : null), [api, po.id]);
  // สินค้าในใบที่ยังไม่ผูกแผนก/ผู้ขาย จะไม่อยู่ในรายการแผนก — ดึงแยกเพื่อให้การ์ดยอดขายครบทุกบรรทัด
  const lineRows = useLoad<any>(() => (api.ready && poProIds.length ? api.purchasing.get("/reorder", { params: { proIds: poProIds.join(",") } }) : null), [api, poProIds.join(",")]);
  const allIds = Array.from(new Set([...poProIds, ...((reorder.data?.rows || []) as any[]).map((r) => r.proId), ...((ctx.data?.deals || []) as any[]).map((d) => d.proId)]));
  const names = useProductNames(allIds);
  const editable = ["draft", "pending_approval"].includes(st) && can("po.edit");
  const canAgree = can("agreement.edit");
  const canAttach = can("attachment.manage");

  const salesRows: any[] = lineRows.data?.rows || [];
  const thisOpen = !["draft", "pending_approval", "cancelled", "closed", "fully_received"].includes(st);
  const data = (po.lines as any[]).map((l) => {
    const r = salesRows.find((x) => x.proId === l.proId);
    const orderBase = Number(l.qtyBase) + Number(l.freeBase);
    const thisRemain = l.closed ? 0 : Math.max(0, orderBase - Number(l.receivedBase));
    const otherOnOrder = r ? Math.max(0, r.onOrder - (thisOpen ? thisRemain : 0)) : 0;
    const avg = r?.avgMonthly || 0;
    const coverAfter = avg > 0 ? Math.round((((r?.sellable || 0) + otherOnOrder + thisRemain) / avg) * 10) / 10 : null;
    return { l, r, orderBase, avg, coverAfter, otherOnOrder };
  });
  const noSales = !lineRows.loading && data.length > 0 && data.every((d) => !d.avg);
  const syncedAt = lineRows.data?.syncedAt;

  const salesTab = (
    <div>
      {noSales && (
        <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("ยังไม่เห็นยอดขายของสินค้าในใบนี้")} description={tr("ยอดขายซิงก์จาก core ล่าสุด: {0} — ถ้ายังไม่เคยซิงก์ ให้กด \"ดึงยอดขายใหม่\" ที่หน้าถึงจุดสั่งซื้อ", syncedAt ? dateTime(syncedAt) : tr("ยังไม่เคยซิงก์"))} />
      )}
      <Table scroll={{ x: "max-content" }}
        rowKey={(d: any) => d.l.id}
        size="small"
        pagination={false}
        loading={lineRows.loading}
        dataSource={data}
        columns={[
          { title: tr("สินค้า"), render: (_, d: any) => <><div>{names[d.l.proId] || "…"}</div><Typography.Text type="secondary">{d.l.proId}</Typography.Text></> },
          { title: tr("ขายเฉลี่ย/เดือน (6 เดือน)"), align: "right", render: (_, d: any) => (d.r ? <><b>{qty(d.avg / d.l.unitNum)}</b> {d.l.unitName}<div><Typography.Text type="secondary">{qty(d.avg)}{" "}{tr("หน่วยย่อย")}{d.r.trend === "up" ? " ▲" : d.r.trend === "down" ? " ▼" : ""}</Typography.Text></div></> : "-") },
          { title: tr("6 เดือนล่าสุด"), width: 220, render: (_, d: any) => (d.r ? <MonthBars height={64} data={(d.r.months6 || []).map((m: any) => ({ month: m.month, total: m.qtyBase / d.l.unitNum, tip: `${monthLabel(m.month)}: ${qty(m.qtyBase / d.l.unitNum)} ${d.l.unitName}` }))} /> : "-") },
          { title: tr("สต๊อกขายได้"), align: "right", render: (_, d: any) => (d.r ? <>{qty(d.r.sellable / d.l.unitNum)} {d.l.unitName}</> : "-") },
          { title: tr("ค้างรับจาก PO อื่น"), align: "right", render: (_, d: any) => (d.r ? <>{qty(d.otherOnOrder / d.l.unitNum)} {d.l.unitName}</> : "-") },
          { title: tr("พอขายอีก"), align: "right", render: (_, d: any) => (d.r?.daysLeft != null ? tr("{0} วัน", d.r.daysLeft) : "-") },
          { title: tr("สั่งใบนี้ (รวมแถม)"), align: "right", render: (_, d: any) => <>{qty(d.orderBase / d.l.unitNum)} {d.l.unitName}</> },
          { title: tr("ถ้ารับครบ จะพอขาย"), align: "right", render: (_, d: any) => (d.coverAfter === null ? "-" : <Tag color={d.coverAfter > 6 ? "red" : d.coverAfter > 3 ? "gold" : "green"}>{d.coverAfter}{" "}{tr("เดือน")}</Tag>) },
        ]}
      />
      <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("ยอดขายรายเดือนย้อนหลัง 6 เดือน (หน่วยสั่งซื้อของใบนี้ / ยอดเงิน)")}</Typography.Title>
      <Table
        rowKey={(d: any) => d.l.id}
        size="small"
        pagination={false}
        dataSource={data.filter((d) => d.r)}
        scroll={{ x: 800 }}
        columns={[
          { title: tr("สินค้า"), fixed: "left", width: 220, render: (_, d: any) => <>{names[d.l.proId] || d.l.proId}<div style={{ fontSize: 12, color: "#888" }}>{d.l.proId}</div></> },
          ...(data.find((d) => d.r)?.r.months6 || []).map((m: any, i: number) => ({
            title: monthLabel(m.month),
            align: "right" as const,
            render: (_: any, d: any) => { const x = d.r.months6[i]; return <><div>{qty(x.qtyBase / d.l.unitNum)} {d.l.unitName}</div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{money(x.amount)}{" "}{tr("บาท")}</Typography.Text></>; },
          })),
          { title: tr("รวม 6 เดือน"), align: "right", render: (_, d: any) => <b>{money(d.r.amount6)}{" "}{tr("บาท")}</b> },
        ]}
      />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ค่าเฉลี่ยคิดจาก 6 เดือนเต็มล่าสุด (ไม่นับเดือนปัจจุบัน) · พอขาย &gt; 6 เดือน (แดง) = สั่งเกินที่ควร · ยอดขายซิงก์ล่าสุด")}{" "}{syncedAt ? dateTime(syncedAt) : "-"}
      </Typography.Text>
    </div>
  );

  const deptRows: any[] = reorder.data?.rows || [];
  const deptTab = (
    <div>
      <Typography.Paragraph type="secondary">{tr("สินค้าทุกตัวที่ผูกกับ")}{po.departmentId ? tr("แผนกนี้") : tr("บริษัทนี้")}{" "}{tr("เรียงตามที่ควรสั่งก่อน")}{" "}{editable ? tr("· กด \"เพิ่มลงใบนี้\" เพื่อเพิ่มรายการ (ใช้จำนวนแนะนำและราคาซื้อล่าสุด)") : ""}</Typography.Paragraph>
      <Table scroll={{ x: "max-content" }}
        rowKey="proId"
        size="small"
        loading={reorder.loading}
        dataSource={deptRows}
        pagination={{ pageSize: 20 }}
        columns={[
          { title: tr("สินค้า"), render: (_, r: any) => <><div>{r.atRop && <Tag color="red">{tr("ถึงจุดสั่ง")}</Tag>}{names[r.proId] || r.proId}</div><Typography.Text type="secondary">{r.proId}</Typography.Text></> },
          { title: tr("ขาย/เดือน"), align: "right", render: (_, r: any) => qty(r.avgMonthly) },
          { title: tr("ขายได้ / ROP"), align: "right", render: (_, r: any) => <><b style={{ color: r.atRop ? "#cf1322" : undefined }}>{qty(r.sellable)}</b> / {qty(r.rop)}</> },
          { title: tr("ค้างรับ"), align: "right", render: (_, r: any) => (r.onOrder ? qty(r.onOrder) : "-") },
          { title: tr("แนะนำสั่ง"), align: "right", render: (_, r: any) => (r.suggestedUnits ? <>{qty(r.suggestedUnits)} {r.purchaseUnit?.name}</> : "-") },
          { title: tr("ราคาซื้อล่าสุด"), align: "right", render: (_, r: any) => (r.lastPrice ? <>{money(r.lastPrice.price)}/{r.lastPrice.unitName}<div style={{ fontSize: 12, color: "#888" }}>{day(r.lastPrice.at)}</div></> : "-") },
          { title: tr("ดีล"), render: (_, r: any) => (r.deals ? <Tag color="green">{r.deals}{" "}{tr("ดีล")}</Tag> : "-") },
          {
            title: "",
            render: (_, r: any) =>
              poProIds.includes(r.proId) ? <Tag>{tr("อยู่ในใบนี้")}</Tag> : editable && onAddLine && r.purchaseUnit ? <Button size="small" icon={<PlusOutlined />} onClick={() => onAddLine(r)}>{tr("เพิ่มลงใบนี้")}</Button> : null,
          },
        ]}
      />
    </div>
  );

  const deals: any[] = ctx.data?.deals || [];
  const usedDeals = new Set((po.lines as any[]).map((l) => l.dealSnapshot?.name && `${l.proId}|${l.dealSnapshot.name}`).filter(Boolean));
  const dealsTab = (
    <Table scroll={{ x: "max-content" }}
      rowKey="id"
      size="small"
      loading={ctx.loading}
      dataSource={deals}
      pagination={{ pageSize: 20 }}
      locale={{ emptyText: tr("ยังไม่มีดีลของสินค้าในใบ/แผนกนี้") }}
      columns={[
        { title: tr("สินค้า"), render: (_, d: any) => <><div>{names[d.proId] || d.proId}</div><Typography.Text type="secondary">{d.proId}</Typography.Text></> },
        { title: tr("ดีล"), render: (_, d: any) => <><Tag color="green">{d.def.name}</Tag>{usedDeals.has(`${d.proId}|${d.def.name}`) && <Tag color="gold">{tr("ใช้ในใบนี้")}</Tag>}<div>{dealText({ ...d.def, owner: d.proId }, names)}</div></> },
      ]}
    />
  );

  const promos: any[] = ctx.data?.promotions || [];
  const promoTab = (
    <Table scroll={{ x: "max-content" }}
      rowKey="id"
      size="small"
      loading={ctx.loading}
      dataSource={promos}
      pagination={false}
      locale={{ emptyText: tr("ไม่มีโปรโมชั่นที่กำลังจัดอยู่ของสินค้า/แผนกนี้") }}
      columns={[
        { title: tr("โปร"), render: (_, p: any) => <><b>{p.name}</b><div style={{ color: "#888" }}>{p.no}</div></> },
        { title: tr("ช่วง"), render: (_, p: any) => `${day(p.startDate)} – ${day(p.endDate)}` },
        { title: tr("เงื่อนไข"), render: (_, p: any) => `${p.countBy === "amount" ? tr("ยอดซื้อครบ") : tr("ซื้อครบ")} ${qty(p.minValue)}${p.countBy === "amount" ? tr(" บาท") : ""}${p.repeat ? tr(" (แถมซ้ำทุกครั้งที่ครบ)") : ""}` },
        { title: tr("ได้รับ"), render: (_, p: any) => (p.rewardType === "discount" ? tr("ลด {0} บาท", money(p.discountAmt)) : (p.freeItems || []).map((f: any) => `${names[f.proId] || f.proId} ${f.qty} ${f.unitName}`).join(", ") || "-") },
        { title: tr("หมายเหตุ"), dataIndex: "note" },
      ]}
    />
  );

  const [agrOpen, setAgrOpen] = useState<any>(null);
  const [agrForm] = Form.useForm();
  const [agrFiles, setAgrFiles] = useState<{ id: string; mime: string; name: string }[]>([]);
  const openAgr = (a?: any) => {
    agrForm.resetFields();
    if (a) agrForm.setFieldsValue({ title: a.title, detail: a.detail, range: a.startDate || a.endDate ? [a.startDate ? dayjs(a.startDate) : null, a.endDate ? dayjs(a.endDate) : null] : undefined });
    setAgrFiles([]);
    setAgrOpen(a || {});
  };
  const saveAgr = async () => {
    const v = await agrForm.validateFields().catch(() => null);
    if (!v) return;
    const body: any = { supplierId: po.supplierId, departmentId: po.departmentId || undefined, title: v.title, detail: v.detail, startDate: v.range?.[0] ? dayjs(v.range[0]).format("YYYY-MM-DD") : undefined, endDate: v.range?.[1] ? dayjs(v.range[1]).format("YYYY-MM-DD") : undefined };
    const r = agrOpen.id
      ? await run(api.purchasing.put(`/agreements/${agrOpen.id}`, body), tr("บันทึกข้อตกลงแล้ว"))
      : await run(api.purchasing.post("/agreements", { ...body, photos: agrFiles.map((f) => ({ fileId: f.id, kind: "other" })) }), tr("บันทึกข้อตกลงแล้ว"));
    if (r) { setAgrOpen(null); ctx.reload(); }
  };
  const sup = ctx.data?.supplier;
  const agrTab = (
    <div>
      {sup && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          message={tr("เงื่อนไขกับ {0}", sup.name)}
          description={tr("เครดิต {0} วัน · {1} · {2} · รับสินค้าอายุไม่ต่ำกว่า {3} เดือน", sup.creditDays, PAY[sup.payMode] || sup.payMode, sup.vat ? tr("มี VAT") : tr("ไม่มี VAT"), sup.minExpiryMonths)}
        />
      )}
      <Typography.Title level={5}>{tr("ข้อตกลงระหว่างแสงทองกับบริษัท")}{" "}{canAgree && <Button size="small" icon={<PlusOutlined />} style={{ marginLeft: 8 }} onClick={() => openAgr()}>{tr("เพิ่มข้อตกลง")}</Button>}</Typography.Title>
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        loading={ctx.loading}
        dataSource={ctx.data?.agreements || []}
        pagination={false}
        locale={{ emptyText: tr("ยังไม่ได้บันทึกข้อตกลงกับบริษัทนี้") }}
        columns={[
          { title: tr("ข้อตกลง"), render: (_, a: any) => <><b>{a.title}</b>{!a.departmentId ? <Tag style={{ marginLeft: 6 }}>{tr("ทั้งบริษัท")}</Tag> : <Tag style={{ marginLeft: 6 }} color="blue">{tr("เฉพาะแผนก")}</Tag>}{a.detail && <div style={{ whiteSpace: "pre-wrap" }}>{a.detail}</div>}{(a.startDate || a.endDate) && <div style={{ color: "#888" }}>{tr("ช่วง")}{" "}{day(a.startDate)} – {day(a.endDate)}</div>}</> },
          { title: tr("รูป/เอกสารข้อตกลง"), width: 260, render: (_, a: any) => <AttachmentBox entityType="supplier_agreement" entityId={a.id} items={a.attachments} kind="agreement" canEdit={canAttach} onChanged={ctx.reload} /> },
          { title: "", width: 140, render: (_, a: any) => canAgree ? <Space size={0}><Button type="link" size="small" onClick={() => openAgr(a)}>{tr("แก้")}</Button><Popconfirm title={tr("เลิกใช้ข้อตกลงนี้?")} okText={tr("เลิกใช้")} cancelText={tr("ไม่")} onConfirm={() => run(api.purchasing.post(`/agreements/${a.id}/active`, { active: false }), tr("เลิกใช้แล้ว")).then((x) => x && ctx.reload())}><Button type="link" size="small" danger>{tr("เลิกใช้")}</Button></Popconfirm></Space> : null },
        ]}
      />
      <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("เป้ายอดซื้อ / Rebate ที่ยังใช้อยู่")}</Typography.Title>
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        pagination={false}
        loading={ctx.loading}
        dataSource={ctx.data?.rebates || []}
        locale={{ emptyText: tr("ไม่มี rebate ที่ยังไม่สิ้นสุด") }}
        columns={[
          { title: tr("ช่วง"), render: (_, r: any) => `${day(r.fromDate)} – ${day(r.toDate)}` },
          { title: tr("เป้ายอดซื้อ"), align: "right", dataIndex: "target", render: money },
          { title: tr("% คืน"), align: "right", dataIndex: "pct" },
          { title: tr("ซื้อแล้ว"), align: "right", dataIndex: "bought", render: money },
          { title: tr("ความคืบหน้า"), width: 180, render: (_, r: any) => <Progress percent={Math.min(100, r.pctOfTarget)} format={() => `${r.pctOfTarget}%`} size="small" /> },
          { title: tr("รูป/เอกสาร"), render: (_, r: any) => <AttachmentList items={r.attachments} size={48} /> },
        ]}
      />
      <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("เอกสาร/รูปถ่ายแนบกับใบสั่งซื้อใบนี้ (เช่น ข้อตกลงที่คุยกับผู้แทน)")}</Typography.Title>
      <AttachmentBox entityType="po" entityId={po.id} items={ctx.data?.attachments} kind="agreement" canEdit={canAttach} onChanged={ctx.reload} />

      <Modal title={agrOpen?.id ? tr("แก้ข้อตกลง") : tr("เพิ่มข้อตกลงกับบริษัท")} open={!!agrOpen} onOk={saveAgr} onCancel={() => setAgrOpen(null)} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} destroyOnClose>
        <Form form={agrForm} layout="vertical">
          <Form.Item name="title" label={tr("หัวข้อข้อตกลง")} rules={[{ required: true, message: tr("ใส่หัวข้อ") }]}><Input maxLength={200} placeholder={tr("เช่น รับคืนสินค้าใกล้หมดอายุได้ 6 เดือน")} /></Form.Item>
          <Form.Item name="detail" label={tr("รายละเอียด")}><Input.TextArea rows={4} maxLength={4000} /></Form.Item>
          <Form.Item name="range" label={tr("ช่วงเวลา (ถ้ามี)")}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item>
          {!agrOpen?.id && (
            <Form.Item label={tr("รูปถ่าย / เอกสารข้อตกลง")}>
              <Space wrap><FilePicker onUploaded={(f) => setAgrFiles((x) => [...x, ...f])} /><FileTags files={agrFiles} /></Space>
            </Form.Item>
          )}
          <Typography.Text type="secondary">{po.departmentId ? tr("ข้อตกลงนี้จะผูกกับแผนกของใบสั่งซื้อนี้") : tr("ใบสั่งซื้อนี้ไม่ระบุแผนก ข้อตกลงจะใช้กับทั้งบริษัท")}</Typography.Text>
        </Form>
      </Modal>
    </div>
  );

  return (
    <Tabs
      items={[
        { key: "sales", label: tr("ยอดขาย / สต๊อก"), children: salesTab },
        { key: "dept", label: tr("สินค้าทุกตัวในแผนก ({0})", deptRows.length), children: deptTab },
        { key: "deals", label: tr("ดีลการสั่งซื้อ ({0})", deals.length), children: dealsTab },
        { key: "promos", label: tr("โปรโมชั่นที่จัดอยู่ ({0})", promos.length), children: promoTab },
        { key: "agreements", label: tr("ข้อตกลงกับบริษัท ({0})", ctx.data?.agreements?.length ?? 0), children: agrTab },
      ]}
    />
  );
}
