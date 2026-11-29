"use client";
// ส่งคืนบริษัท ติดตามผล และ policy ผู้ขาย (spec returns-cn 5.4–5.5, 3)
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
    if (modal === "send") return post("send", v, "บันทึกส่งบริษัทแล้ว");
    if (modal === "ack") return post("ack", v, "บันทึกรับเรื่องแล้ว");
    if (modal === "contact") return post("contact", v, "บันทึกการติดต่อแล้ว");
    if (modal === "result") return post("result", { lines: d.lines.filter((l: any) => !l.decided && v.r?.[l.id]).map((l: any) => ({ id: l.id, ...v.r[l.id] })) }, "บันทึกผลแล้ว");
    if (modal === "goods") return post("goods", { lines: d.lines.filter((l: any) => v.g?.[l.id]?.qty).map((l: any) => ({ id: l.id, ...v.g[l.id], expDate: v.g[l.id].expDate ? dayjs(v.g[l.id].expDate).format("YYYY-MM-DD") : undefined })) }, "รับของชดเชยแล้ว");
    if (modal === "credit") return post("credit", { ...v, cnDate: v.cnDate ? dayjs(v.cnDate).format("YYYY-MM-DD") : undefined }, "บันทึก CN บริษัทแล้ว — ส่งการเงิน");
  };
  const ask = (title: string, path: string, needReason = true) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={2} placeholder={needReason ? "เหตุผล (บังคับ)" : "เหตุผล (ถ้ามี)"} onChange={(e) => (reason = e.target.value)} />, okText: "ยืนยัน", cancelText: "ยกเลิก",
      onOk: async () => { if (needReason && !reason.trim()) throw new Error(); await post(path, { reason }, "บันทึกแล้ว"); } });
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
    <Drawer title={d ? <Space>{d.no}{tag(SR_STATUS, d.status)}{d.overdue && <Tag color="red">เกิน SLA</Tag>}</Space> : "…"} width="min(1000px, 100vw)" open onClose={onClose}
      extra={d && (
        <Space wrap>
          {d.status === "draft" && can("sr.send") && <Button type="primary" onClick={() => open("send")}>ส่งให้ผู้แทน</Button>}
          {d.status === "draft" && can("sr.cancel") && <Button danger onClick={() => ask("ยกเลิกใบส่งคืน", "cancel")}>ยกเลิก</Button>}
          {d.status === "sent" && can("sr.followup") && <Button type="primary" onClick={() => open("ack")}>บริษัทรับเรื่อง</Button>}
          {["sent", "ack", "partial"].includes(d.status) && can("sr.result") && <Button onClick={() => open("result")}>บันทึกผล</Button>}
          {d.lines.some((l: any) => l.decided && ["same", "other"].includes(l.compType) && Number(l.compReceivedBase) < Number(l.approvedBase)) && can("sr.goods") && <Button onClick={() => open("goods")}>รับของชดเชย</Button>}
          {d.lines.some((l: any) => l.decided && ["cn", "deduct_bill", "deduct_next"].includes(l.compType) && !l.cnNo) && can("sr.credit") && <Button onClick={() => open("credit")}>รับ CN บริษัท</Button>}
          {d.status !== "draft" && can("sr.followup") && <Button onClick={() => open("contact")}>บันทึกติดต่อผู้แทน</Button>}
          {!["draft", "closed", "cancelled"].includes(d.status) && can(d.status === "compensated" ? "sr.close" : "sr.close_short") && <Button onClick={() => ask(d.status === "compensated" ? "ปิดใบส่งคืน" : "ปิดโดยรับชดเชยไม่ครบ", "close", d.status !== "compensated")}>ปิดใบ</Button>}
        </Space>
      )}>
      {d && (
        <>
          <Descriptions size="small" column={2}>
            <Descriptions.Item label="ผู้ขาย">{d.supplierName}</Descriptions.Item>
            <Descriptions.Item label="ส่งเมื่อ">{d.sentAt ? `${dateTime(d.sentAt)} · ผู้แทน ${d.receiverName}` : "-"}</Descriptions.Item>
            <Descriptions.Item label="เลขรับเรื่อง">{d.ackNo || "-"}</Descriptions.Item>
            <Descriptions.Item label="Policy ที่ใช้">{d.policy ? `v${d.policy.version} · SLA ${d.policy.slaDays} วัน · ${d.policy.mode === "all" ? "รับทุกกรณี" : "ตรวจละเอียด"} · ชดเชย ${d.policy.ratePct}%` : "ยังไม่ได้ตั้ง policy"}</Descriptions.Item>
          </Descriptions>
          <Table rowKey="id" size="small" pagination={false} dataSource={d.lines} style={{ margin: "12px 0" }} columns={[
            { title: "สินค้า", render: (_, l: any) => <>{names[l.proId] || l.proId}<div style={{ fontSize: 12, color: "#888" }}><Link href={`/page/returns/rt/${l.rtId}`}>{l.rtNo}</Link> · {l.cusName}</div></> },
            { title: "ล็อต · หมดอายุ", render: (_, l: any) => `${l.lotNo || "-"} · ${day(l.expDate)}` },
            { title: "ส่ง", align: "right", render: (_, l: any) => `${qty(Number(l.qtyBase) / (l.unitNum || 1))} ${l.unitName || ""}` },
            { title: "ผล", render: (_, l: any) => (l.decided ? <>อนุมัติ {uq(l, l.approvedBase)} {l.compType && `(${SUP_COMP[l.compType]})`}{Number(l.rejectedBase) > 0 && <div style={{ color: "#cf1322" }}>ไม่อนุมัติ {uq(l, l.rejectedBase)} — {l.rejectReason}</div>}</> : <Typography.Text type="secondary">รอผล</Typography.Text>) },
            { title: "รับชดเชย", render: (_, l: any) => (l.cnNo ? `CN ${l.cnNo}` : ["same", "other"].includes(l.compType) ? `${uq(l, l.compReceivedBase)} / ${uq(l, l.approvedBase)}` : "-") },
            { title: "บรรทัดลูกค้า", render: (_, l: any) => tag(LINE_STATUS, l.lineStatus) },
          ]} />
          <Timeline items={d.timeline.map((e: any) => ({ children: <><b>{e.action}</b> · {e.actor} · <Typography.Text type="secondary">{dateTime(e.at)}</Typography.Text>{e.detail?.text && <div>{e.detail.text}</div>}{(e.fileIds as string[])?.length > 0 && <Photos ids={e.fileIds as string[]} size={40} />}</> }))} />
        </>
      )}
      <Modal open={!!modal} title={{ send: "ส่งให้ผู้แทน", ack: "บริษัทรับเรื่อง", contact: "บันทึกการติดต่อผู้แทน", result: "ผลจากบริษัท", goods: "รับของชดเชย (เข้าคลัง ไม่ตั้งหนี้)", credit: "รับ CN จากบริษัท" }[modal || "send"]} width={modal === "result" || modal === "goods" ? 900 : 560} okText="บันทึก" cancelText="ยกเลิก" onOk={submit} onCancel={() => setModal(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          {modal === "send" && (<><Form.Item name="receiverName" label="ผู้แทนที่รับของ" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="photoIds" label="รูปสินค้า / เอกสารรับคืนของผู้แทน"><PhotoUpload /></Form.Item></>)}
          {modal === "ack" && <Form.Item name="ackNo" label="เลขที่รับเรื่องของบริษัท" rules={[{ required: true }]}><Input /></Form.Item>}
          {modal === "contact" && (<><Form.Item name="channel" label="ช่องทาง" initialValue="โทร"><Select options={["โทร", "LINE", "อีเมล", "พบผู้แทน"].map((x) => ({ value: x, label: x }))} /></Form.Item><Form.Item name="text" label="ข้อความ" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item><Form.Item name="photoIds" label="รูป"><PhotoUpload /></Form.Item></>)}
          {modal === "result" && d && (
            <Table rowKey="id" size="small" pagination={false} dataSource={d.lines.filter((l: any) => !l.decided)} columns={[
              { title: "สินค้า (ส่ง)", render: (_, l: any) => `${names[l.proId] || l.proId} (${qty(Number(l.qtyBase) / (l.unitNum || 1))} ${l.unitName || ""})` },
              { title: "อนุมัติ", render: (_, l: any) => <Form.Item name={["r", l.id, "approvedQty"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 80 }} /></Form.Item> },
              { title: "ไม่อนุมัติ", render: (_, l: any) => <Form.Item name={["r", l.id, "rejectedQty"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 80 }} /></Form.Item> },
              { title: "มูลค่าอนุมัติ", render: (_, l: any) => <Form.Item name={["r", l.id, "approvedValue"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 100 }} /></Form.Item> },
              { title: "ชดเชยเป็น", render: (_, l: any) => <Form.Item name={["r", l.id, "compType"]} style={{ margin: 0 }}><Select style={{ width: 130 }} options={Object.entries(SUP_COMP).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item> },
              { title: "เหตุผลไม่อนุมัติ", render: (_, l: any) => <Form.Item name={["r", l.id, "rejectReason"]} style={{ margin: 0 }}><Input /></Form.Item> },
            ]} />
          )}
          {modal === "goods" && d && (
            <Table rowKey="id" size="small" pagination={false} dataSource={d.lines.filter((l: any) => l.decided && ["same", "other"].includes(l.compType) && Number(l.compReceivedBase) < Number(l.approvedBase))} columns={[
              { title: "สินค้า (ค้างรับ)", render: (_, l: any) => `${names[l.proId] || l.proId} (${uq(l, Number(l.approvedBase) - Number(l.compReceivedBase))})` },
              { title: "รับครั้งนี้", render: (_, l: any) => <Form.Item name={["g", l.id, "qty"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 80 }} /></Form.Item> },
              { title: "ล็อต", render: (_, l: any) => <Form.Item name={["g", l.id, "lotNo"]} style={{ margin: 0 }}><Input style={{ width: 110 }} /></Form.Item> },
              { title: "หมดอายุ", render: (_, l: any) => <Form.Item name={["g", l.id, "expDate"]} style={{ margin: 0 }}><DatePicker format="DD/MM/YYYY" /></Form.Item> },
              { title: "จุดวาง", render: (_, l: any) => <Form.Item name={["g", l.id, "locationCode"]} style={{ margin: 0 }}><Input style={{ width: 100 }} /></Form.Item> },
            ]} />
          )}
          {modal === "credit" && d && (
            <>
              <Form.Item name="lineIds" label="บรรทัดที่ CN นี้ครอบคลุม" rules={[{ required: true }]}>
                <Checkbox.Group options={d.lines.filter((l: any) => l.decided && ["cn", "deduct_bill", "deduct_next"].includes(l.compType) && !l.cnNo).map((l: any) => ({ value: l.id, label: `${names[l.proId] || l.proId} · อนุมัติ ${uq(l, l.approvedBase)}${Number(l.approvedValue) > 0 ? ` · ${money(l.approvedValue)} บาท` : ""}` }))} />
              </Form.Item>
              <Space wrap>
                <Form.Item name="cnNo" label="เลขที่ CN ของบริษัท" rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item name="cnDate" label="วันที่"><DatePicker format="DD/MM/YYYY" /></Form.Item>
                <Form.Item name="amount" label="มูลค่า" rules={[{ required: true }]}><InputNumber min={0.01} /></Form.Item>
                <Form.Item name="vat" label="VAT"><InputNumber min={0} /></Form.Item>
              </Space>
              <Form.Item name="photoIds" label="รูป CN"><PhotoUpload /></Form.Item>
              <Alert type="info" showIcon message="CN นี้ไปที่การเงิน (หน้า CN บริษัท) เพื่อเลือกใบแจ้งหนี้ที่จะหัก" />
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
    if (v && (await run(api.returns.post("/policies", v), "บันทึก policy (version ใหม่) แล้ว"))) { setOpen(false); list.reload(); }
  };
  return (
    <>
      {can("policy.manage") && <Button type="primary" style={{ marginBottom: 12 }} onClick={() => edit()}>ตั้ง policy ผู้ขาย</Button>}
      <Table rowKey="id" size="small" dataSource={list.data || []} pagination={false} columns={[
        { title: "ผู้ขาย", render: (_, p: any) => byId[p.supplierId]?.name || p.supplierId },
        { title: "version", dataIndex: "version" },
        { title: "รับคืน", render: (_, p: any) => `ก่อนหมดอายุ ${p.beforeExpiryMonths} ด. / หลัง ${p.afterExpiryMonths} ด.${p.openedOk ? " · รับของเปิดแล้ว" : ""}${p.lotMatch ? " · ล็อตตรง" : ""}` },
        { title: "โหมด", dataIndex: "mode", render: (m) => (m === "all" ? <Tag color="green">รับทุกกรณี</Tag> : "ตรวจละเอียด") },
        { title: "ชดเชย", render: (_, p: any) => `${Number(p.ratePct)}% · ${(p.compTypes as string[]).map((c) => SUP_COMP[c]).join(", ")}` },
        { title: "SLA", dataIndex: "slaDays", render: (x) => `${x} วัน` },
        { title: "", render: (_, p: any) => <Space>{can("policy.manage") && <a onClick={() => edit(p)}>แก้ (version ใหม่)</a>}<a onClick={async () => setHist((await run<any[]>(api.returns.get("/policies", { params: { supplierId: p.supplierId } }))) || [])}>ประวัติ</a></Space> },
      ]} />
      <Modal title="Policy คืนสินค้าของผู้ขาย" open={open} width={720} okText="บันทึก" cancelText="ยกเลิก" onOk={save} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="supplierId" label="ผู้ขาย" rules={[{ required: true }]}><SupplierSelect activeOnly={false} /></Form.Item>
          <Space wrap>
            <Form.Item name="repName" label="ผู้แทนรับผิดชอบ"><Input /></Form.Item>
            <Form.Item name="contact" label="ช่องทางติดต่อ"><Input /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="beforeExpiryMonths" label="รับคืนก่อนหมดอายุ (เดือน)"><InputNumber min={0} /></Form.Item>
            <Form.Item name="afterExpiryMonths" label="หลังหมดอายุ (เดือน)"><InputNumber min={0} /></Form.Item>
            <Form.Item name="ratePct" label="อัตราชดเชย %"><InputNumber min={0} max={100} /></Form.Item>
            <Form.Item name="slaDays" label="SLA ติดตาม (วัน)"><InputNumber min={1} /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="mode" label="โหมดรับคืน"><Select style={{ width: 200 }} options={[{ value: "strict", label: "ตรวจละเอียด" }, { value: "all", label: "รับทุกกรณี (CN ลูกค้าทันทีได้)" }]} /></Form.Item>
            <Form.Item name="openedOk" label="รับของเปิดแล้ว" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="lotMatch" label="ต้องล็อตตรง" valuePropName="checked"><Switch /></Form.Item>
          </Space>
          <Form.Item name="compTypes" label="รูปแบบชดเชยที่ยอมรับ"><Checkbox.Group options={Object.entries(SUP_COMP).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Form.Item name="docs" label="เอกสารที่ต้องใช้"><Input /></Form.Item>
          <Form.Item name="note" label="หมายเหตุ"><Input.TextArea rows={2} /></Form.Item>
          <Typography.Text type="secondary">บันทึก = ออก version ใหม่ ใบส่งคืนเก่ายังใช้ version เดิม</Typography.Text>
        </Form>
      </Modal>
      <Modal title="ประวัติ policy" open={!!hist} footer={null} onCancel={() => setHist(null)} width={720}>
        <Table rowKey="id" size="small" pagination={false} dataSource={hist || []} columns={[
          { title: "v", dataIndex: "version" },
          { title: "ใช้ตั้งแต่", dataIndex: "validFrom", render: dateTime },
          { title: "ถึง", dataIndex: "validTo", render: (x) => (x ? dateTime(x) : <Tag color="green">ใช้อยู่</Tag>) },
          { title: "SLA", dataIndex: "slaDays" },
          { title: "โดย", dataIndex: "createdBy" },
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
    const r = await run<any>(api.returns.post("/srs", { supplierId, lineIds: sel[supplierId] || [] }), "สร้างใบส่งคืนแล้ว");
    if (r) { setSel((s) => ({ ...s, [supplierId]: [] })); reload(); router.push(`/page/returns/supplier?sr=${r.id}`); }
  };
  const overdue = (srs.data || []).filter((s) => s.overdue).length;
  return (
    <div>
      <PageCard title="ส่งคืนบริษัท" />
      <Card>
        <Tabs items={[
          {
            key: "queue",
            label: `คิวรอส่งบริษัท (${(queue.data || []).reduce((s, g) => s + g.lines.length, 0)})`,
            children: !queue.data?.length ? <Empty description="ไม่มีของรอส่งบริษัท" /> : (queue.data || []).map((g) => (
              <Card key={g.supplierId} size="small" style={{ marginBottom: 12 }} title={<Space>{byId[g.supplierId]?.name || g.supplierId}{g.policy ? <Tag>policy v{g.policy.version} · SLA {g.policy.slaDays} วัน</Tag> : <Tag color="orange">ยังไม่ตั้ง policy</Tag>}</Space>}
                extra={can("sr.create") && <Button type="primary" size="small" disabled={!sel[g.supplierId]?.length} onClick={() => create(g.supplierId)}>สร้างใบส่งคืน ({sel[g.supplierId]?.length || 0})</Button>}>
                <Table rowKey="id" size="small" pagination={false} dataSource={g.lines}
                  rowSelection={{ selectedRowKeys: sel[g.supplierId] || [], onChange: (k) => setSel((s) => ({ ...s, [g.supplierId]: k as string[] })) }}
                  columns={[
                    { title: "สินค้า", render: (_, l: any) => names[l.proId] || l.proId },
                    { title: "จำนวน", align: "right", render: (_, l: any) => `${qty(Number(l.countedBase) / l.unitNum)} ${l.unitName || ""}` },
                    { title: "ล็อต · หมดอายุ", render: (_, l: any) => `${l.lotNo} · ${day(l.expDate)}` },
                    { title: "หมดสิทธิ์คืน", render: (_, l: any) => (l.deadline ? <span style={{ color: l.daysToDeadline < 30 ? "#cf1322" : undefined }}>{day(l.deadline)} ({l.daysToDeadline} วัน)</span> : "-") },
                    { title: "จาก", render: (_, l: any) => <><Link href={`/page/returns/rt/${l.rtId}`}>{l.rtNo}</Link> · {l.cusName}</> },
                    { title: "ชดเชยลูกค้า", render: (_, l: any) => COMP[l.comp] },
                  ]} />
              </Card>
            )),
          },
          {
            key: "srs",
            label: <Badge count={overdue} offset={[10, -2]}>ใบส่งคืน ({srs.data?.length ?? 0})</Badge>,
            children: (
              <Table rowKey="id" loading={srs.loading} dataSource={srs.data || []} pagination={{ pageSize: 30 }} columns={[
                { title: "เลขที่", dataIndex: "no", render: (no, s: any) => <a onClick={() => router.push(`/page/returns/supplier?sr=${s.id}`)}>{no}</a> },
                { title: "ผู้ขาย", dataIndex: "supplierName" },
                { title: "บรรทัด", render: (_, s: any) => s.lines.length },
                { title: "ส่งเมื่อ", dataIndex: "sentAt", render: dateTime },
                { title: "เลขรับเรื่อง", dataIndex: "ackNo" },
                { title: "สถานะ", render: (_, s: any) => <>{tag(SR_STATUS, s.status)}{s.overdue && <Tag color="red">เกิน SLA</Tag>}</> },
              ]} />
            ),
          },
          { key: "policies", label: "Policy ผู้ขาย", children: <Policies /> },
        ]} />
      </Card>
      {openId && <SrDrawer id={openId} onClose={() => router.push("/page/returns/supplier")} onChanged={reload} />}
    </div>
  );
}
