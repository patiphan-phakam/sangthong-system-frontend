"use client";
// ส่งคืนบริษัท ติดตามผล และ policy ผู้ขาย (spec returns-cn 5.4–5.5, 3)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Badge, Button, Card, Checkbox, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Select, Space, Switch, Table, Tabs, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { COMP, LINE_STATUS, PhotoUpload, Photos, SR_STATUS, SUP_COMP, tag } from "@/app/lib/pif/returns-ui";

function SrDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const api = usePif();
  const { can } = usePerms("returns");
  const sr = useLoad<any>(() => (api.ready ? api.returns.get(`/srs/${id}`) : null), [api, id]);
  const d = sr.data;
  const names = useProductNames((d?.lines || []).map((l: any) => l.proId));
  const [modal, setModal] = useState<"send" | "ack" | "contact" | "result" | "goods" | "credit" | null>(null);
  const [form] = Form.useForm();
  const reload = () => { sr.reload(); onChanged(); };
  const post = async (path: string, body: any, ok: string) => { if (await run(api.returns.post(`/srs/${id}/${path}`, body), ok)) { setModal(null); reload(); } };
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    if (modal === "send") return post("send", v, tr("บันทึกส่งบริษัทแล้ว"));
    if (modal === "ack") return post("ack", v, tr("บันทึกรับเรื่องแล้ว"));
    if (modal === "contact") return post("contact", v, tr("บันทึกการติดต่อแล้ว"));
    if (modal === "result") return post("result", { lines: d.lines.filter((l: any) => !l.decided && v.r?.[l.id]).map((l: any) => ({ id: l.id, ...v.r[l.id] })) }, tr("บันทึกผลแล้ว"));
    if (modal === "goods") return post("goods", { lines: d.lines.filter((l: any) => v.g?.[l.id]?.qty).map((l: any) => ({ id: l.id, ...v.g[l.id], expDate: v.g[l.id].expDate ? dayjs(v.g[l.id].expDate).format("YYYY-MM-DD") : undefined })) }, tr("รับของชดเชยแล้ว"));
    if (modal === "credit") return post("credit", { ...v, cnDate: v.cnDate ? dayjs(v.cnDate).format("YYYY-MM-DD") : undefined }, tr("บันทึก CN บริษัทแล้ว — ส่งการเงิน"));
  };
  const ask = (title: string, path: string, needReason = true) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={2} placeholder={needReason ? tr("เหตุผล (บังคับ)") : tr("เหตุผล (ถ้ามี)")} onChange={(e) => (reason = e.target.value)} />, okText: tr("ยืนยัน"), cancelText: tr("ยกเลิก"),
      onOk: async () => { if (needReason && !reason.trim()) throw new Error(); await post(path, { reason }, tr("บันทึกแล้ว")); } });
  };
  const open = (m: typeof modal) => {
    form.resetFields();
    // ค่าเริ่มต้น: อนุมัติเต็มจำนวนเป็น CN / รับของชดเชยเท่าที่ยังค้าง — แก้เฉพาะที่ต่าง
    if (m === "result") form.setFieldsValue({ r: Object.fromEntries(d.lines.filter((l: any) => !l.decided).map((l: any) => [l.id, { approvedQty: Number(l.qtyBase) / (l.unitNum || 1), rejectedQty: 0, compType: "cn" }])) });
    if (m === "goods") form.setFieldsValue({ g: Object.fromEntries(d.lines.filter((l: any) => l.decided && ["same", "other"].includes(l.compType)).map((l: any) => [l.id, { qty: Math.max(0, Number(l.approvedBase) - Number(l.compReceivedBase)) / (l.unitNum || 1) }])) });
    if (m === "credit") {
      const ls = d.lines.filter((l: any) => l.decided && ["cn", "deduct_bill", "deduct_next"].includes(l.compType) && !l.cnNo);
      const sum = ls.reduce((t: number, l: any) => t + Number(l.approvedValue || 0), 0);
      form.setFieldsValue({ lineIds: ls.map((l: any) => l.id), amount: sum > 0 ? sum : undefined, cnDate: dayjs() });
    }
    setModal(m);
  };
    const uq = (l: any, v: any) => `${qty(Number(v) / (l.unitNum || 1))} ${l.unitName || ""}`;
  return (
    <Drawer title={d ? <Space>{d.no}{tag(SR_STATUS, d.status)}{d.overdue && <Tag color="red">{tr("เกิน SLA")}</Tag>}</Space> : "…"} width="min(1000px, 100vw)" open onClose={onClose}
      extra={d && (
        <Space wrap>
          {d.status === "draft" && can("sr.send") && <Button type="primary" onClick={() => open("send")}>{tr("ส่งให้ผู้แทน")}</Button>}
          {d.status === "draft" && can("sr.cancel") && <Button danger onClick={() => ask(tr("ยกเลิกใบส่งคืน"), "cancel")}>{tr("ยกเลิก")}</Button>}
          {d.status === "sent" && can("sr.followup") && <Button type="primary" onClick={() => open("ack")}>{tr("บริษัทรับเรื่อง")}</Button>}
          {["sent", "ack", "partial"].includes(d.status) && can("sr.result") && <Button onClick={() => open("result")}>{tr("บันทึกผล")}</Button>}
          {d.lines.some((l: any) => l.decided && ["same", "other"].includes(l.compType) && Number(l.compReceivedBase) < Number(l.approvedBase)) && can("sr.goods") && <Button onClick={() => open("goods")}>{tr("รับของชดเชย")}</Button>}
          {d.lines.some((l: any) => l.decided && ["cn", "deduct_bill", "deduct_next"].includes(l.compType) && !l.cnNo) && can("sr.credit") && <Button onClick={() => open("credit")}>{tr("รับ CN บริษัท")}</Button>}
          {d.status !== "draft" && can("sr.followup") && <Button onClick={() => open("contact")}>{tr("บันทึกติดต่อผู้แทน")}</Button>}
          {!["draft", "closed", "cancelled"].includes(d.status) && can(d.status === "compensated" ? "sr.close" : "sr.close_short") && <Button onClick={() => ask(d.status === "compensated" ? tr("ปิดใบส่งคืน") : tr("ปิดโดยรับชดเชยไม่ครบ"), "close", d.status !== "compensated")}>{tr("ปิดใบ")}</Button>}
        </Space>
      )}>
      {d && (
        <>
          <Descriptions size="small" column={2}>
            <Descriptions.Item label={tr("ผู้ขาย")}>{d.supplierName}</Descriptions.Item>
            <Descriptions.Item label={tr("ส่งเมื่อ")}>{d.sentAt ? tr("{0} · ผู้แทน {1}", dateTime(d.sentAt), d.receiverName) : "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("เลขรับเรื่อง")}>{d.ackNo || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("Policy ที่ใช้")}>{d.policy ? tr("v{0} · SLA {1} วัน · {2} · ชดเชย {3}%", d.policy.version, d.policy.slaDays, d.policy.mode === "all" ? tr("รับทุกกรณี") : tr("ตรวจละเอียด"), d.policy.ratePct) : tr("ยังไม่ได้ตั้ง policy")}</Descriptions.Item>
          </Descriptions>
          <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={d.lines} style={{ margin: "12px 0" }} columns={[
            { title: tr("สินค้า"), render: (_, l: any) => <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}><Link href={`/page/returns/rt/${l.rtId}`}>{l.rtNo}</Link> · {l.cusName}</div></> },
            { title: tr("ล็อต · หมดอายุ"), render: (_, l: any) => `${l.lotNo || "-"} · ${day(l.expDate)}` },
            { title: tr("ส่ง"), align: "right", render: (_, l: any) => `${qty(Number(l.qtyBase) / (l.unitNum || 1))} ${l.unitName || ""}` },
            { title: tr("ผล"), render: (_, l: any) => (l.decided ? <>{tr("อนุมัติ")}{" "}{uq(l, l.approvedBase)} {l.compType && `(${SUP_COMP[l.compType]})`}{Number(l.rejectedBase) > 0 && <div style={{ color: "#cf1322" }}>{tr("ไม่อนุมัติ")}{" "}{uq(l, l.rejectedBase)} — {l.rejectReason}</div>}</> : <Typography.Text type="secondary">{tr("รอผล")}</Typography.Text>) },
            { title: tr("รับชดเชย"), render: (_, l: any) => (l.cnNo ? `CN ${l.cnNo}` : ["same", "other"].includes(l.compType) ? `${uq(l, l.compReceivedBase)} / ${uq(l, l.approvedBase)}` : "-") },
            { title: tr("บรรทัดลูกค้า"), render: (_, l: any) => tag(LINE_STATUS, l.lineStatus) },
          ]} />
          <Timeline items={d.timeline.map((e: any) => ({ children: <><b>{e.action}</b> · {e.actor} · <Typography.Text type="secondary">{dateTime(e.at)}</Typography.Text>{e.detail?.text && <div>{e.detail.text}</div>}{(e.fileIds as string[])?.length > 0 && <Photos ids={e.fileIds as string[]} size={40} />}</> }))} />
        </>
      )}
      <Modal open={!!modal} title={{ send: tr("ส่งให้ผู้แทน"), ack: tr("บริษัทรับเรื่อง"), contact: tr("บันทึกการติดต่อผู้แทน"), result: tr("ผลจากบริษัท"), goods: tr("รับของชดเชย (เข้าคลัง ไม่ตั้งหนี้)"), credit: tr("รับ CN จากบริษัท") }[modal || "send"]} width={modal === "result" || modal === "goods" ? 900 : 560} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={submit} onCancel={() => setModal(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          {modal === "send" && (<><Form.Item name="receiverName" label={tr("ผู้แทนที่รับของ")} rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="photoIds" label={tr("รูปสินค้า / เอกสารรับคืนของผู้แทน")}><PhotoUpload /></Form.Item></>)}
          {modal === "ack" && <Form.Item name="ackNo" label={tr("เลขที่รับเรื่องของบริษัท")} rules={[{ required: true }]}><Input /></Form.Item>}
          {modal === "contact" && (<><Form.Item name="channel" label={tr("ช่องทาง")} initialValue={tr("โทร")}><Select options={[tr("โทร"), "LINE", tr("อีเมล"), tr("พบผู้แทน")].map((x) => ({ value: x, label: tr(x) }))} /></Form.Item><Form.Item name="text" label={tr("ข้อความ")} rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item><Form.Item name="photoIds" label={tr("รูป")}><PhotoUpload /></Form.Item></>)}
          {modal === "result" && d && (
            <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={d.lines.filter((l: any) => !l.decided)} columns={[
              { title: tr("สินค้า (ส่ง)"), render: (_, l: any) => `${names[l.proId] || l.proId} (${qty(Number(l.qtyBase) / (l.unitNum || 1))} ${l.unitName || ""})` },
              { title: tr("อนุมัติ"), render: (_, l: any) => <Form.Item name={["r", l.id, "approvedQty"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 80 }} /></Form.Item> },
              { title: tr("ไม่อนุมัติ"), render: (_, l: any) => <Form.Item name={["r", l.id, "rejectedQty"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 80 }} /></Form.Item> },
              { title: tr("มูลค่าอนุมัติ"), render: (_, l: any) => <Form.Item name={["r", l.id, "approvedValue"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 100 }} /></Form.Item> },
              { title: tr("ชดเชยเป็น"), render: (_, l: any) => <Form.Item name={["r", l.id, "compType"]} style={{ margin: 0 }}><Select style={{ width: 130 }} options={Object.entries(SUP_COMP).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item> },
              { title: tr("เหตุผลไม่อนุมัติ"), render: (_, l: any) => <Form.Item name={["r", l.id, "rejectReason"]} style={{ margin: 0 }}><Input /></Form.Item> },
            ]} />
          )}
          {modal === "goods" && d && (
            <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={d.lines.filter((l: any) => l.decided && ["same", "other"].includes(l.compType) && Number(l.compReceivedBase) < Number(l.approvedBase))} columns={[
              { title: tr("สินค้า (ค้างรับ)"), render: (_, l: any) => `${names[l.proId] || l.proId} (${uq(l, Number(l.approvedBase) - Number(l.compReceivedBase))})` },
              { title: tr("รับครั้งนี้"), render: (_, l: any) => <Form.Item name={["g", l.id, "qty"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 80 }} /></Form.Item> },
              { title: tr("ล็อต"), render: (_, l: any) => <Form.Item name={["g", l.id, "lotNo"]} style={{ margin: 0 }}><Input style={{ width: 110 }} /></Form.Item> },
              { title: tr("หมดอายุ"), render: (_, l: any) => <Form.Item name={["g", l.id, "expDate"]} style={{ margin: 0 }}><DatePicker format="DD/MM/YYYY" /></Form.Item> },
              { title: tr("จุดวาง"), render: (_, l: any) => <Form.Item name={["g", l.id, "locationCode"]} style={{ margin: 0 }}><Input style={{ width: 100 }} /></Form.Item> },
            ]} />
          )}
          {modal === "credit" && d && (
            <>
              <Form.Item name="lineIds" label={tr("บรรทัดที่ CN นี้ครอบคลุม")} rules={[{ required: true }]}>
                <Checkbox.Group options={d.lines.filter((l: any) => l.decided && ["cn", "deduct_bill", "deduct_next"].includes(l.compType) && !l.cnNo).map((l: any) => ({ value: l.id, label: tr("{0} · อนุมัติ {1}{2}", names[l.proId] || l.proId, uq(l, l.approvedBase), Number(l.approvedValue) > 0 ? tr(" · {0} บาท", money(l.approvedValue)) : "") }))} />
              </Form.Item>
              <Space wrap>
                <Form.Item name="cnNo" label={tr("เลขที่ CN ของบริษัท")} rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item name="cnDate" label={tr("วันที่")}><DatePicker format="DD/MM/YYYY" /></Form.Item>
                <Form.Item name="amount" label={tr("มูลค่า")} rules={[{ required: true }]}><InputNumber min={0.01} /></Form.Item>
                <Form.Item name="vat" label="VAT"><InputNumber min={0} /></Form.Item>
              </Space>
              <Form.Item name="photoIds" label={tr("รูป CN")}><PhotoUpload /></Form.Item>
              <Alert type="info" showIcon message={tr("CN นี้ไปที่การเงิน (หน้า CN บริษัท) เพื่อเลือกใบแจ้งหนี้ที่จะหัก")} />
            </>
          )}
        </Form>
      </Modal>
    </Drawer>
  );
}

function Policies() {
  const api = usePif();
  const { can } = usePerms("returns");
  const { byId } = useSuppliers();
  const list = useLoad<any[]>(() => (api.ready ? api.returns.get("/policies") : null), [api]);
  const [open, setOpen] = useState(false);
  const [hist, setHist] = useState<any[] | null>(null);
  const [form] = Form.useForm();
  const edit = (p?: any) => {
    form.resetFields();
    form.setFieldsValue(p ? { ...p, ratePct: Number(p.ratePct) } : { beforeExpiryMonths: 6, afterExpiryMonths: 0, ratePct: 100, compTypes: ["cn"], mode: "strict", slaDays: 14, lotMatch: true });
    setOpen(true);
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (v && (await run(api.returns.post("/policies", v), tr("บันทึก policy (version ใหม่) แล้ว")))) { setOpen(false); list.reload(); }
  };
  return (
    <>
      {can("policy.manage") && <Button type="primary" style={{ marginBottom: 12 }} onClick={() => edit()}>{tr("ตั้ง policy ผู้ขาย")}</Button>}
      <Table scroll={{ x: "max-content" }} rowKey="id" size="small" dataSource={list.data || []} pagination={false} columns={[
        { title: tr("ผู้ขาย"), render: (_, p: any) => byId[p.supplierId]?.name || p.supplierId },
        { title: "version", dataIndex: "version" },
        { title: tr("รับคืน"), render: (_, p: any) => tr("ก่อนหมดอายุ {0} ด. / หลัง {1} ด.{2}{3}", p.beforeExpiryMonths, p.afterExpiryMonths, p.openedOk ? tr(" · รับของเปิดแล้ว") : "", p.lotMatch ? tr(" · ล็อตตรง") : "") },
        { title: tr("โหมด"), dataIndex: "mode", render: (m) => (m === "all" ? <Tag color="green">{tr("รับทุกกรณี")}</Tag> : tr("ตรวจละเอียด")) },
        { title: tr("ชดเชย"), render: (_, p: any) => `${Number(p.ratePct)}% · ${(p.compTypes as string[]).map((c) => SUP_COMP[c]).join(", ")}` },
        { title: "SLA", dataIndex: "slaDays", render: (x) => tr("{0} วัน", x) },
        { title: "", render: (_, p: any) => <Space>{can("policy.manage") && <a onClick={() => edit(p)}>{tr("แก้ (version ใหม่)")}</a>}<a onClick={async () => setHist((await run<any[]>(api.returns.get("/policies", { params: { supplierId: p.supplierId } }))) || [])}>{tr("ประวัติ")}</a></Space> },
      ]} />
      <Modal title={tr("Policy คืนสินค้าของผู้ขาย")} open={open} width={720} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="supplierId" label={tr("ผู้ขาย")} rules={[{ required: true }]}><SupplierSelect activeOnly={false} /></Form.Item>
          <Space wrap>
            <Form.Item name="repName" label={tr("ผู้แทนรับผิดชอบ")}><Input /></Form.Item>
            <Form.Item name="contact" label={tr("ช่องทางติดต่อ")}><Input /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="beforeExpiryMonths" label={tr("รับคืนก่อนหมดอายุ (เดือน)")}><InputNumber min={0} /></Form.Item>
            <Form.Item name="afterExpiryMonths" label={tr("หลังหมดอายุ (เดือน)")}><InputNumber min={0} /></Form.Item>
            <Form.Item name="ratePct" label={tr("อัตราชดเชย %")}><InputNumber min={0} max={100} /></Form.Item>
            <Form.Item name="slaDays" label={tr("SLA ติดตาม (วัน)")}><InputNumber min={1} /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="mode" label={tr("โหมดรับคืน")}><Select style={{ width: 200 }} options={[{ value: "strict", label: tr("ตรวจละเอียด") }, { value: "all", label: tr("รับทุกกรณี (CN ลูกค้าทันทีได้)") }]} /></Form.Item>
            <Form.Item name="openedOk" label={tr("รับของเปิดแล้ว")} valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="lotMatch" label={tr("ต้องล็อตตรง")} valuePropName="checked"><Switch /></Form.Item>
          </Space>
          <Form.Item name="compTypes" label={tr("รูปแบบชดเชยที่ยอมรับ")}><Checkbox.Group options={Object.entries(SUP_COMP).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Form.Item name="docs" label={tr("เอกสารที่ต้องใช้")}><Input /></Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} /></Form.Item>
          <Typography.Text type="secondary">{tr("บันทึก = ออก version ใหม่ ใบส่งคืนเก่ายังใช้ version เดิม")}</Typography.Text>
        </Form>
      </Modal>
      <Modal title={tr("ประวัติ policy")} open={!!hist} footer={null} onCancel={() => setHist(null)} width={720}>
        <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={hist || []} columns={[
          { title: "v", dataIndex: "version" },
          { title: tr("ใช้ตั้งแต่"), dataIndex: "validFrom", render: dateTime },
          { title: tr("ถึง"), dataIndex: "validTo", render: (x) => (x ? dateTime(x) : <Tag color="green">{tr("ใช้อยู่")}</Tag>) },
          { title: "SLA", dataIndex: "slaDays" },
          { title: tr("โดย"), dataIndex: "createdBy" },
        ]} />
      </Modal>
    </>
  );
}

export default function SupplierReturnsPage() {
  const api = usePif();
  const router = useRouter();
  const sp = useSearchParams();
  const { can } = usePerms("returns");
  const { byId } = useSuppliers();
  const queue = useLoad<any[]>(() => (api.ready ? api.returns.get("/supplier-queue") : null), [api]);
  const srs = useLoad<any[]>(() => (api.ready ? api.returns.get("/srs") : null), [api]);
  const names = useProductNames((queue.data || []).flatMap((g) => g.lines.map((l: any) => l.proId)));
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const openId = sp.get("sr");
  const reload = () => { queue.reload(); srs.reload(); };
  const create = async (supplierId: string) => {
    const r = await run<any>(api.returns.post("/srs", { supplierId, lineIds: sel[supplierId] || [] }), tr("สร้างใบส่งคืนแล้ว"));
    if (r) { setSel((s) => ({ ...s, [supplierId]: [] })); reload(); router.push(`/page/returns/supplier?sr=${r.id}`); }
  };
  const overdue = (srs.data || []).filter((s) => s.overdue).length;
  return (
    <div>
      <PageCard title={tr("ส่งคืนบริษัท")} />
      <Card>
        <Tabs items={[
          {
            key: "queue",
            label: tr("คิวรอส่งบริษัท ({0})", (queue.data || []).reduce((s, g) => s + g.lines.length, 0)),
            children: !queue.data?.length ? <Empty description={tr("ไม่มีของรอส่งบริษัท")} /> : (queue.data || []).map((g) => (
              <Card key={g.supplierId} size="small" style={{ marginBottom: 12 }} title={<Space>{byId[g.supplierId]?.name || g.supplierId}{g.policy ? <Tag>policy v{g.policy.version} · SLA {g.policy.slaDays}{" "}{tr("วัน")}</Tag> : <Tag color="orange">{tr("ยังไม่ตั้ง policy")}</Tag>}</Space>}
                extra={can("sr.create") && <Button type="primary" size="small" disabled={!sel[g.supplierId]?.length} onClick={() => create(g.supplierId)}>{tr("สร้างใบส่งคืน (")}{sel[g.supplierId]?.length || 0})</Button>}>
                <Table scroll={{ x: "max-content" }} rowKey="id" size="small" pagination={false} dataSource={g.lines}
                  rowSelection={{ selectedRowKeys: sel[g.supplierId] || [], onChange: (k) => setSel((s) => ({ ...s, [g.supplierId]: k as string[] })) }}
                  columns={[
                    { title: tr("สินค้า"), render: (_, l: any) => <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId}</div></> },
                    { title: tr("จำนวน"), align: "right", render: (_, l: any) => `${qty(Number(l.countedBase) / l.unitNum)} ${l.unitName || ""}` },
                    { title: tr("ล็อต · หมดอายุ"), render: (_, l: any) => `${l.lotNo} · ${day(l.expDate)}` },
                    { title: tr("หมดสิทธิ์คืน"), render: (_, l: any) => (l.deadline ? <span style={{ color: l.daysToDeadline < 30 ? "#cf1322" : undefined }}>{day(l.deadline)} ({l.daysToDeadline}{" "}{tr("วัน)")}</span> : "-") },
                    { title: tr("จาก"), render: (_, l: any) => <><Link href={`/page/returns/rt/${l.rtId}`}>{l.rtNo}</Link> · {l.cusName}</> },
                    { title: tr("ชดเชยลูกค้า"), render: (_, l: any) => COMP[l.comp] },
                  ]} />
              </Card>
            )),
          },
          {
            key: "srs",
            label: <Badge count={overdue} offset={[10, -2]}>{tr("ใบส่งคืน (")}{srs.data?.length ?? 0})</Badge>,
            children: (
              <Table scroll={{ x: "max-content" }} rowKey="id" loading={srs.loading} dataSource={srs.data || []} pagination={{ pageSize: 30 }} columns={[
                { title: tr("เลขที่"), dataIndex: "no", render: (no, s: any) => <a onClick={() => router.push(`/page/returns/supplier?sr=${s.id}`)}>{no}</a> },
                { title: tr("ผู้ขาย"), dataIndex: "supplierName" },
                { title: tr("บรรทัด"), render: (_, s: any) => s.lines.length },
                { title: tr("ส่งเมื่อ"), dataIndex: "sentAt", render: dateTime },
                { title: tr("เลขรับเรื่อง"), dataIndex: "ackNo" },
                { title: tr("สถานะ"), render: (_, s: any) => <>{tag(SR_STATUS, s.status)}{s.overdue && <Tag color="red">{tr("เกิน SLA")}</Tag>}</> },
              ]} />
            ),
          },
          { key: "policies", label: tr("Policy ผู้ขาย"), children: <Policies /> },
        ]} />
      </Card>
      {openId && <SrDrawer id={openId} onClose={() => router.push("/page/returns/supplier")} onChanged={reload} />}
    </div>
  );
}
