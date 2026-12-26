"use client";
// รายละเอียดเรื่องคืน (§30) + รับเข้า/ตรวจ (5.2) + อนุมัติ + ลูกค้าเลือก + สร้าง CN — ทั้งหมดในหน้าเดียว
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Checkbox, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Radio, Select, Space, Spin, Table, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductPicker, SupplierSelect, useProductNames, useProductUnits, useSuppliers } from "@/app/lib/pif/pickers";
import { CNC_STATUS, COMP, COMP_STATUS, LINE_STATUS, PhotoUpload, Photos, ROUTE, SETTLE, SR_STATUS, tag } from "@/app/lib/pif/returns-ui";

function Evidence({ cusId, proId, billId }: { cusId: string; proId: string; billId?: string }) {
  const api = usePif();
  const h = useLoad<any[]>(() => (api.ready ? api.returns.get(`/customers/${encodeURIComponent(cusId)}/purchases`, { params: { proId, months: 24 } }) : null), [api, cusId, proId]);
  if (h.loading) return <Spin size="small" />;
  if (!h.data?.length) return <Alert type="warning" showIcon message={tr("ไม่พบประวัติซื้อสินค้านี้ของลูกค้ารายนี้ใน 24 เดือน — น่าจะไม่ใช่ของเรา")} />;
  return (
    <Table scroll={{ x: "max-content" }} rowKey={(r: any) => r.billId + r.proId} size="small" pagination={false} dataSource={h.data}
      rowClassName={(r: any) => (r.billId === billId ? "ant-table-row-selected" : "")}
      columns={[
        { title: tr("บิล"), render: (_, r: any) => <>{r.billId}{r.billId === billId ? <Tag color="blue">{tr("บิลที่อ้าง")}</Tag> : null}</> },
        { title: tr("วันที่"), dataIndex: "billDate", render: day },
        { title: tr("ซื้อ (หน่วยย่อย)"), dataIndex: "qtyBase", align: "right", render: qty },
        { title: tr("คืนแล้ว"), dataIndex: "returnedBase", align: "right", render: qty },
        { title: tr("ราคา/หน่วยย่อย"), dataIndex: "priceBase", align: "right", render: money },
      ]} />
  );
}

function FillItems({ line, onDone }: { line: any; onDone: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const proId = Form.useWatch("proId", form);
  const units = useProductUnits(proId);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const u = units.find((x) => x.unitName === v.unitName) || { unitNum: 1 };
    if (await run(api.returns.post(`/rts/${line.rtId}/lines/${line.id}/items`, { ...v, unitNum: u.unitNum }), tr("ระบุรายการแล้ว"))) onDone();
  };
  return (
    <Form form={form} layout="inline" onFinish={save}>
      <Form.Item name="proId" rules={[{ required: true, message: tr("สินค้า") }]} style={{ width: 280 }}><ProductPicker /></Form.Item>
      <Form.Item name="unitName" rules={[{ required: true, message: tr("หน่วย") }]}><Select style={{ width: 120 }} options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} /></Form.Item>
      <Form.Item name="qty" rules={[{ required: true, message: tr("จำนวน") }]}><InputNumber min={0.001} placeholder={tr("จำนวน")} /></Form.Item>
      <Button htmlType="submit" type="primary" size="small">{tr("บันทึก")}</Button>
    </Form>
  );
}

// เทียบล็อตกับที่ขายในบิลเดิม — ไม่ตรง/ไม่มีข้อมูล รับคืนได้เมื่อพี่แจ็คอนุมัติเท่านั้น (ระบบตรวจซ้ำตอนบันทึก)
function LotCheckAlert({ rtid, lineId, form }: { rtid: string; lineId: string; form: any }) {
  const api = usePif();
  const lotNo = Form.useWatch("lotNo", form);
  const [debounced, setDebounced] = useState(lotNo);
  useEffect(() => { const t = setTimeout(() => setDebounced(lotNo), 500); return () => clearTimeout(t); }, [lotNo]);
  const { data } = useLoad<any>(() => (api.ready && debounced ? api.returns.get(`/rts/${rtid}/lines/${lineId}/lot-check`, { params: { lotNo: debounced } }) : null), [api, rtid, lineId, debounced]);
  if (!debounced || !data?.enabled) return null;
  if (data.check === "match") return <Alert style={{ marginBottom: 8 }} type="success" showIcon message={tr("ล็อตตรงกับที่ขายในบิลเดิม")} />;
  return (
    <Alert
      style={{ marginBottom: 8 }}
      type="error"
      showIcon
      message={data.check === "mismatch" ? tr("ล็อตไม่ตรงกับที่ขาย (ล็อตที่ขาย: {0})", data.soldLots.join(", ")) : tr("ไม่มีข้อมูลล็อตที่ขายของบิลนี้")}
      description={tr("ปฏิเสธรับคืน: เลือกเส้นทาง “คืนของให้ลูกค้า” — จะรับคืนต้องให้พี่แจ็คเป็นผู้บันทึกผลตรวจ")}
    />
  );
}

export default function RtPage() {
  const { rtid } = useParams() as { rtid: string };
  const api = usePif();
  const { can } = usePerms("returns");
  const { list: sups } = useSuppliers();
  const rt = useLoad<any>(() => (api.ready ? api.returns.get(`/rts/${rtid}`) : null), [api, rtid]);
  const reasons = useLoad<any[]>(() => (api.ready ? api.returns.get("/reasons") : null), [api]);
  const locs = useLoad<any[]>(() => (api.ready ? api.inventory.get("/locations") : null), [api]);
  const d = rt.data;
  const names = useProductNames((d?.lines || []).map((l: any) => l.proId).filter(Boolean));
  const [inspecting, setInspecting] = useState<any>(null);
  const [form] = Form.useForm();
  const route = Form.useWatch("route", form);
  const ours = Form.useWatch("ours", form);
  const [cnLines, setCnLines] = useState<string[]>([]);
  const [cnOpen, setCnOpen] = useState(false);
  const [cnForm] = Form.useForm();

  if (!d) return <Spin spinning size="large"><div style={{ height: 300 }} /></Spin>;
  const R = (code: string) => reasons.data?.find((r) => r.code === code);
  const reload = rt.reload;
  const act = (path: string, ok: string, body?: any) => run(api.returns.post(path, body), ok).then((r) => r && reload());
  const ask = (title: string, fn: (reason: string) => any) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />, okText: tr("ยืนยัน"), cancelText: tr("ยกเลิก"),
      onOk: async () => { if (!reason.trim()) throw new Error(tr("ใส่เหตุผล")); await fn(reason.trim()); } });
  };
  const openInspect = (l: any) => {
    setInspecting(l);
    form.resetFields();
    form.setFieldsValue({ countedQty: Number(l.qtyBase) / l.unitNum, ours: true, condition: "sellable", lotNo: l.lotNo || undefined, expDate: l.expDate ? dayjs(l.expDate) : undefined, route: R(l.reason)?.defaultRoute, comp: R(l.reason)?.defaultComp });
  };
  const saveInspect = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r = await run(api.returns.post(`/rts/${rtid}/lines/${inspecting.id}/inspect`, { ...v, expDate: v.expDate ? dayjs(v.expDate).format("YYYY-MM-DD") : undefined }), tr("บันทึกผลตรวจแล้ว"));
    if (r) { setInspecting(null); reload(); }
  };
  const cnable = (l: any) => ["cn", "cn_pct", "wait"].includes(l.comp) && l.compStatus === "pending" && l.ours !== false && Number(l.countedBase) > 0;
  const createCn = async () => {
    const v = await cnForm.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.returns.post("/credits", { topic: "return", rtId: rtid, lineIds: cnLines, vatDoc: v.vatDoc, settle: v.settle, note: v.note, lines: cnLines.map((id) => ({ rtLineId: id, promoDeduct: v.promo?.[id] || 0, priceBase: v.price?.[id] })) }), tr("สร้าง CN แล้ว — รอผู้ตรวจ CN"))) {
      setCnOpen(false); setCnLines([]); reload();
    }
  };

  return (
    <div>
      <PageCard
        title={<Space><Link href="/page/returns/inspect"><ArrowLeftOutlined /></Link>{d.no}{d.closedAt ? <Tag color="green">{tr("ปิดแล้ว")}</Tag> : <Tag color="blue">{tr("กำลังดำเนินการ")}</Tag>}</Space>}
        extra={
          <Space wrap>
            {!d.arrivedAt && can("rt.arrive") && <Button type="primary" onClick={() => act(`/rts/${rtid}/arrive`, tr("บันทึกถึงคลังแล้ว"))}>{tr("ของถึงคลังแล้ว")}</Button>}
            {can("credit.create") && <Button disabled={!cnLines.length} onClick={() => { cnForm.resetFields(); cnForm.setFieldsValue({ settle: "next_bill", vatDoc: false }); setCnOpen(true); }}>{tr("สร้าง CN จากบรรทัดที่เลือก (")}{cnLines.length})</Button>}
          </Space>
        }
      >
        <Descriptions size="small" column={{ xs: 1, md: 3 }}>
          <Descriptions.Item label={tr("ลูกค้า")}>{d.cusName} ({d.cusId})</Descriptions.Item>
          <Descriptions.Item label={tr("รับเมื่อ")}>{dateTime(d.receivedAt)} · {d.channel === "driver" ? tr("คนขับ") : tr("หน้าร้าน")} {d.receivedBy}</Descriptions.Item>
          <Descriptions.Item label={tr("สาย/รถ")}>{d.routeName || "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("ผู้คืน")}>{d.returnerName || "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("ถึงคลัง")}>{dateTime(d.arrivedAt)}</Descriptions.Item>
          <Descriptions.Item label={tr("หมายเหตุ")}>{d.note || "-"}</Descriptions.Item>
        </Descriptions>
      </PageCard>

      <PageCard title={tr("รายการ")}>
        <Table rowKey="id" size="small" pagination={false} dataSource={d.lines} scroll={{ x: 1100 }}
          rowSelection={{ selectedRowKeys: cnLines, onChange: (k) => setCnLines(k as string[]), getCheckboxProps: (l: any) => ({ disabled: !cnable(l) }) }}
          expandable={{ expandedRowRender: (l: any) => (
            <Space direction="vertical" style={{ width: "100%" }}>
              <Photos ids={l.photoIds} />
              {l.status === "need_items" && can("rt.identify") && <FillItems line={l} onDone={reload} />}
              {l.proId && <Evidence cusId={d.cusId} proId={l.proId} billId={l.billId} />}
              {l.countNote && <Typography.Text>{tr("นับจริง:")}{" "}{l.countNote}</Typography.Text>}
              {l.routeNote && <Typography.Text>{tr("เหตุผลเส้นทาง:")}{" "}{l.routeNote}</Typography.Text>}
            </Space>
          ) }}
          columns={[
            { title: "#", dataIndex: "lineNo", width: 40 },
            { title: tr("สินค้า"), width: 260, render: (_, l: any) => (l.proId ? <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}{l.billId ? tr(" · บิล {0}", l.billId) : ""}</div></> : <Typography.Text type="warning">{tr("ยังไม่ระบุ")}</Typography.Text>) },
            { title: tr("สาเหตุ"), render: (_, l: any) => <>{trMsg(R(l.reason)?.label || l.reason)}{l.outOfPolicy && <Tag color="red">{tr("นอกเงื่อนไข")}</Tag>}{l.reasonNote && <div style={{ fontSize: 12, color: "#888" }}>{l.reasonNote}</div>}</> },
            { title: tr("จำนวน"), align: "right", render: (_, l: any) => <>{qty(Number(l.qtyBase) / l.unitNum)} {l.unitName}{l.countedBase !== null && Number(l.countedBase) !== Number(l.qtyBase) && <div style={{ color: "#cf1322" }}>{tr("นับได้")}{" "}{qty(Number(l.countedBase) / l.unitNum)}</div>}</> },
            { title: tr("ล็อต / หมดอายุ"), render: (_, l: any) => `${l.lotNo || "-"} · ${day(l.expDate)}` },
            { title: tr("เส้นทาง"), render: (_, l: any) => (l.route ? <>{ROUTE[l.route]}{l.ours === false && <Tag>{tr("ไม่ใช่ของเรา")}</Tag>}</> : "-") },
            { title: tr("สถานะ"), render: (_, l: any) => tag(LINE_STATUS, l.status) },
            { title: tr("ชดเชยลูกค้า"), render: (_, l: any) => (l.comp ? <>{COMP[l.comp]}<div>{tag(COMP_STATUS, l.compStatus)}</div></> : "-") },
            {
              title: "",
              fixed: "right",
              width: 170,
              render: (_, l: any) => (
                <Space direction="vertical" size={4}>
                  {l.status === "arrived" && can("rt.inspect") && <Button size="small" type="primary" onClick={() => openInspect(l)}>{tr("ตรวจ")}</Button>}
                  {["pending_restock", "pending_writeoff"].includes(l.status) && can("rt.decide") && (
                    <Space size={4}>
                      <Button size="small" type="primary" onClick={() => act(`/rts/${rtid}/lines/${l.id}/decide`, tr("อนุมัติแล้ว"), { approve: true })}>{tr("อนุมัติ")}</Button>
                      <Button size="small" danger onClick={() => ask(tr("ไม่อนุมัติ — ให้ตรวจใหม่"), (reason) => act(`/rts/${rtid}/lines/${l.id}/decide`, tr("บันทึกแล้ว"), { approve: false, reason }))}>{tr("ไม่อนุมัติ")}</Button>
                    </Space>
                  )}
                  {l.status === "wait_customer_choice" && can("rt.choice") && (
                    <Space size={4}>
                      <Button size="small" onClick={() => act(`/rts/${rtid}/lines/${l.id}/choice`, tr("บันทึกแล้ว"), { choice: "return" })}>{tr("ลูกค้าเอาคืน")}</Button>
                      <Button size="small" danger onClick={() => act(`/rts/${rtid}/lines/${l.id}/choice`, tr("บันทึกแล้ว"), { choice: "destroy" })}>{tr("ให้ทำลาย")}</Button>
                    </Space>
                  )}
                  {l.comp === "replace" && l.compStatus === "pending" && !["arrived", "received", "need_items"].includes(l.status) && can("rt.replace") && (
                    <Button size="small" onClick={() => act(`/rts/${rtid}/lines/${l.id}/replace`, tr("สร้างงานส่งของใหม่แล้ว"))}>{tr("ส่งของใหม่")}</Button>
                  )}
                </Space>
              ),
            },
          ]} />
        <Typography.Text type="secondary">{tr("ติ๊กบรรทัดที่ชดเชยด้วย CN แล้วกด \"สร้าง CN\" · กด + ดูรูป ประวัติซื้อ และหลักฐาน")}</Typography.Text>
      </PageCard>

      {(d.credits.length > 0 || d.srLines.length > 0 || d.fulfillments.length > 0) && (
        <PageCard title={tr("เอกสารที่เกี่ยวข้อง")}>
          <Space direction="vertical" style={{ width: "100%" }}>
            {d.credits.map((c: any) => <div key={c.id}>CN {c.no || c.draftNo} · {money(c.amount)}{" "}{tr("บาท ·")}{" "}{SETTLE[c.settle]} {tag(CNC_STATUS, c.status)}</div>)}
            {Array.from(new Map(d.srLines.map((s: any) => [s.srId, s.sr])).values()).map((s: any) => <div key={s.id}><Link href={`/page/returns/supplier?sr=${s.id}`}>{s.no}</Link> · {s.supplierName}{s.ackNo ? tr(" · เลขรับเรื่อง {0}", s.ackNo) : ""} {tag(SR_STATUS, s.status)}</div>)}
            {d.fulfillments.map((f: any) => <div key={f.id}>{tr("งานส่ง")}{f.kind === "return_goods" ? tr("คืนของ") : tr("ของใหม่")} · {f.status === "delivered" ? tr("ส่งแล้ว {0} ผู้รับ {1}", dateTime(f.deliveredAt), f.receiverName) : tr("รอส่ง")} {f.signatureId && <Photos ids={[f.signatureId]} size={40} />}</div>)}
          </Space>
        </PageCard>
      )}

      <PageCard title={`Timeline (${d.timeline.length})`}>
        <Timeline items={d.timeline.map((e: any) => ({ children: (
          <>
            <b>{e.action}</b> · {e.actor} · <Typography.Text type="secondary">{dateTime(e.at)}</Typography.Text>
            {e.detail?.reason && <div>{tr("เหตุผล:")}{" "}{e.detail.reason}</div>}
            {e.detail?.text && <div>{e.detail.text}</div>}
            {(e.fileIds as string[])?.length > 0 && <Photos ids={e.fileIds as string[]} size={40} />}
          </>
        ) }))} />
      </PageCard>

      <Modal title={tr("ตรวจบรรทัด {0} · {1}", inspecting?.lineNo || "", names[inspecting?.proId] || inspecting?.proId || "")} open={!!inspecting} width={760} okText={tr("บันทึกผลตรวจ")} cancelText={tr("ยกเลิก")} onOk={saveInspect} onCancel={() => setInspecting(null)} destroyOnClose>
        {inspecting && (
          <Form form={form} layout="vertical" onValuesChange={(ch) => {
            // ไม่ใช่ของเรา → ชดเชยได้แค่คืนของ/ไม่ชดเชย (เว้นพี่แจ็ค) — ตั้งค่าให้เลย
            if (ch.ours === false && !can("rt.decide")) form.setFieldsValue({ comp: "return_goods", route: "customer" });
            if (ch.ours === true) form.setFieldsValue({ route: R(inspecting.reason)?.defaultRoute, comp: R(inspecting.reason)?.defaultComp });
          }}>
            {inspecting.outOfPolicy && <Alert style={{ marginBottom: 8 }} type="warning" showIcon message={tr("นอกเงื่อนไข: {0} — ชดเชยลูกค้าต้องพี่แจ็คตัดสิน", inspecting.reasonNote || "")} />}
            <Space wrap>
              <Form.Item name="countedQty" label={tr("นับจริง ({0})", inspecting.unitName || tr("หน่วย"))} rules={[{ required: true }]}><InputNumber min={0} /></Form.Item>
              <Form.Item name="countNote" label={tr("ถ้าไม่ตรงกับที่คนขับบันทึก ใส่เหตุผล")}><Input style={{ width: 300 }} /></Form.Item>
            </Space>
            <Space wrap>
              <Form.Item name="ours" label={tr("ของเรา? (ประวัติซื้อ/ล็อตตรง)")}><Radio.Group optionType="button" options={[{ value: true, label: tr("ของเรา") }, { value: false, label: tr("ไม่ใช่ของเรา") }]} /></Form.Item>
              <Form.Item name="condition" label={tr("สภาพ")}><Radio.Group optionType="button" options={[{ value: "sellable", label: tr("ขายได้") }, { value: "unsellable", label: tr("ขายไม่ได้") }]} /></Form.Item>
            </Space>
            <Space wrap>
              <Form.Item name="lotNo" label={tr("ล็อต (บังคับ)")} rules={[{ required: true, message: tr("ใส่ล็อต") }]}><Input style={{ width: 160 }} /></Form.Item>
              <Form.Item name="expDate" label={tr("วันหมดอายุ")}><DatePicker format="DD/MM/YYYY" /></Form.Item>
            </Space>
            <LotCheckAlert rtid={String(rtid)} lineId={inspecting.id} form={form} />
            <Form.Item name="route" label={tr("เส้นทาง (ระบบเสนอ: {0})", ROUTE[R(inspecting.reason)?.defaultRoute] || "-")} rules={[{ required: true }]}>
              <Radio.Group options={Object.entries(ROUTE).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            {route === "supplier" && <Form.Item name="supplierId" label={tr("ส่งคืนผู้ขาย")} rules={[{ required: true, message: tr("เลือกผู้ขาย") }]}><SupplierSelect activeOnly={false} /></Form.Item>}
            {route === "restock" && <Form.Item name="locationCode" label={tr("จุดวางที่จะกลับเข้าสต๊อก")} rules={[{ required: true, message: tr("เลือกจุดวาง") }]}><Select showSearch options={(locs.data || []).filter((x) => x.code !== "UNASSIGNED" && x.code !== "RETURNS").map((x) => ({ value: x.code, label: x.code }))} /></Form.Item>}
            {route && route !== R(inspecting.reason)?.defaultRoute && <Form.Item name="routeNote" label={tr("เปลี่ยนจากที่ระบบเสนอ — เหตุผล")} rules={[{ required: true, message: tr("ใส่เหตุผล") }]}><Input /></Form.Item>}
            <Form.Item name="comp" label={tr("ชดเชยลูกค้า")} rules={[{ required: true }]}><Select options={Object.entries(COMP).filter(([k]) => ours !== false || can("rt.decide") || ["return_goods", "none"].includes(k)).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
            <Form.Item name="photoIds" label={tr("รูปตอนตรวจ (ถ้ามี)")}><PhotoUpload /></Form.Item>
            {(route === "restock" || route === "writeoff") && !can("rt.decide") && <Alert type="info" showIcon message={tr("กลับสต๊อกขาย / ตัดทิ้ง ต้องพี่แจ็คอนุมัติ")} />}
          </Form>
        )}
      </Modal>

      <Modal title={tr("สร้าง CN ลูกค้า (รอผู้ตรวจ CN)")} open={cnOpen} width={760} okText={tr("สร้าง CN")} cancelText={tr("ยกเลิก")} onOk={createCn} onCancel={() => setCnOpen(false)} destroyOnClose>
        <Form form={cnForm} layout="vertical">
          <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={d.lines.filter((l: any) => cnLines.includes(l.id))} columns={[
            { title: tr("สินค้า"), render: (_, l: any) => <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}</div></> },
            { title: tr("จำนวน (หน่วยย่อย)"), render: (_, l: any) => qty(l.countedBase) },
            { title: tr("ราคาที่ซื้อ/หน่วยย่อย"), render: (_, l: any) => (l.priceBase !== null ? money(l.priceBase) : <Form.Item name={["price", l.id]} rules={[{ required: true, message: tr("ใส่ราคา") }]} style={{ margin: 0 }}><InputNumber min={0} /></Form.Item>) },
            { title: tr("หักของแถม (ราคาทุน)"), render: (_, l: any) => <Form.Item name={["promo", l.id]} style={{ margin: 0 }}><InputNumber min={0} /></Form.Item> },
            { title: tr("ชดเชย"), render: (_, l: any) => COMP[l.comp] },
          ]} />
          <Space wrap style={{ marginTop: 12 }}>
            <Form.Item name="settle" label={tr("ลูกค้าได้รับโดย")}><Select style={{ width: 240 }} options={Object.entries(SETTLE).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
            <Form.Item name="vatDoc" label=" " valuePropName="checked"><Checkbox>{tr("ออกเป็นใบลดหนี้ภาษี (บิล VAT เท่านั้น)")}</Checkbox></Form.Item>
          </Space>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input /></Form.Item>
          <Alert type="info" showIcon message={tr("CN หัก % (ของหมดอายุ), ยอดเกินเพดาน หรือนอกเงื่อนไข — ระบบส่งพี่แจ็คอนุมัติหลังผู้ตรวจ CN อัตโนมัติ")} />
        </Form>
      </Modal>
    </div>
  );
}
