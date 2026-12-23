"use client";
import { tr } from "@/app/lib/pif/i18n";
import { InboxOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, Input, message, Modal, Segmented, Select, Space, Table, Tabs, Tag } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, money, PO_STATUS } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";
import { lastPriceOf, loadQtyMode, QTY_MODES, QtyMode, saveQtyMode, suggestOf } from "@/app/lib/pif/reorder";
import { LinesEditor, toApiLines } from "./components/lines-editor";
import { RetroModal } from "./components/retro-modal";
import { CANCELLABLE, CancelPoModal, FollowUpModal, LastFollowUp, REP_OPEN } from "./components/po-actions";
import ReorderPage from "../reorder/page";

const OPEN_PO = ["approved", ...REP_OPEN]; // อนุมัติแล้วแต่ยังไม่ได้ของครบ

// หน้าสร้าง PO: แท็บ "ใบสั่งซื้อ" + แท็บ "จุดสั่งซื้อ" (ภาพรวมสินค้าถึงจุดสั่ง สร้างร่าง PO ได้จากแท็บนี้ — พี่แจ็ค 2026-11-21)
export default function PoPage() {
  const sp = useSearchParams();
  const [tab, setTab] = useState(sp.get("tab") === "reorder" ? "reorder" : "pos");
  return (
    <Tabs
      activeKey={tab}
      onChange={setTab}
      destroyInactiveTabPane={false}
      items={[
        { key: "pos", label: tr("ใบสั่งซื้อ"), children: <PoListPage /> },
        { key: "reorder", label: tr("จุดสั่งซื้อ (ภาพรวม)"), children: <ReorderPage /> },
      ]}
    />
  );
}

function PoListPage() {
  const api = usePif();
  const router = useRouter();
  const { can } = usePerms("purchasing");
  const { byId } = useSuppliers();
  const sp = useSearchParams();
  const [status, setStatus] = useState<string | undefined>(sp.get("status") || undefined);
  const [supplierId, setSupplierId] = useState<string>();
  const [following, setFollowing] = useState<any>(null);
  const [cancelling, setCancelling] = useState<any>(null);
  const { data, loading, reload } = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/pos", { params: { status, supplierId } }) : null),
    [api, status, supplierId]
  );

  const [open, setOpen] = useState(false);
  const [retroOpen, setRetroOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const formSupplier = Form.useWatch("supplierId", form);

  // ดึงสินค้าขาด/ถึงจุด/ใกล้ถึงจุดสั่งของผู้ขาย (และแผนก) ที่เลือก มาเติมในฟอร์มตามสูตรที่เลือก — ตัวที่มีอยู่แล้วไม่แตะ
  const [mode, setMode] = useState<QtyMode>("cover");
  useEffect(() => setMode(loadQtyMode()), []);
  const [pulling, setPulling] = useState(false);
  const pullReorder = async () => {
    const v = form.getFieldsValue();
    setPulling(true);
    const r = await run<any>(api.purchasing.get("/reorder", { params: { supplierId: v.supplierId, departmentId: v.departmentId, status: "suggest" } }));
    setPulling(false);
    if (!r) return;
    const cur = (v.lines || []).filter((l: any) => l?.proId);
    const have = new Set(cur.map((l: any) => l.proId));
    const add = r.rows.filter((x: any) => !have.has(x.proId) && x.purchaseUnit).slice(0, 200 - cur.length);
    if (!add.length) return message.info(tr("ไม่มีสินค้าถึงจุดสั่งซื้อเพิ่มเติมของผู้ขาย/แผนกนี้"));
    form.setFieldValue("lines", [...cur, ...add.map((x: any) => ({ proId: x.proId, unitName: x.purchaseUnit.name, unitNum: x.purchaseUnit.num, qty: suggestOf(x, mode) || 1, price: lastPriceOf(x), dealSel: "auto" }))]);
    message.success(tr("เพิ่ม {0} รายการแล้ว — ตรวจจำนวนและราคาก่อนบันทึก", add.length));
  };

  const create = async (toRep = false) => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const eta = v.eta ? dayjs(v.eta).format("YYYY-MM-DD") : undefined;
    const lines = toApiLines(v.lines).map((l) => ({ ...l, eta: l.eta || eta }));
    if (!lines.length) return;
    setSaving(true);
    const po = await run<any>(api.purchasing.post("/pos", { supplierId: v.supplierId, departmentId: v.departmentId, note: v.note, lines }), tr("สร้าง PO แล้ว"));
    setSaving(false);
    if (po) {
      setOpen(false);
      form.resetFields();
      // "สร้างและส่งผู้แทน" = ส่งอนุมัติแล้วไปหน้าส่งผู้แทน (ถ้าต้องรออนุมัติ หน้านั้นจะบอก)
      const go = toRep && (await run(api.purchasing.post(`/pos/${po.id}/submit`)));
      router.push(go ? `/page/purchasing/pos/send?ids=${po.id}` : `/page/purchasing/pos/${po.id}`);
    }
  };

  return (
    <div>
      <PageCard
        title={tr("ใบสั่งซื้อ (PO)")}
        extra={
          <Space wrap>
            {can("po.retro") && <Button icon={<InboxOutlined />} onClick={() => setRetroOpen(true)}>{tr("รับของที่ไม่มี PO")}</Button>}
            {can("po.create") && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>{tr("สร้าง PO")}</Button>
            )}
          </Space>
        }
      >
        <Space wrap>
          <Select
            allowClear
            placeholder={tr("ทุกสถานะ")}
            style={{ width: 200 }}
            value={status}
            onChange={setStatus}
            options={[{ value: "open", label: tr("ยังค้างอยู่ (เก่าสุดก่อน)") }, ...Object.entries(PO_STATUS).map(([k, v]) => ({ value: k, label: v.label }))]}
          />
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
        </Space>
      </PageCard>
      <PageCard title={tr("รายการ {0} ใบ", data?.length ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          loading={loading}
          dataSource={data || []}
          pagination={{ pageSize: 20 }}
          columns={[
            { title: tr("เลขที่"), dataIndex: "no", render: (v, r: any) => <><Link href={`/page/purchasing/pos/${r.id}`}>{v}</Link>{r.isRetro && <Tag color="volcano" style={{ marginLeft: 4 }}>{tr("ไม่มี PO")}</Tag>}</> },
            { title: tr("ผู้ขาย"), render: (_, r: any) => (r.supplier ? `${r.supplier.code} · ${r.supplier.name}` : byId[r.supplierId]?.name) },
            { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={PO_STATUS[v]?.color}>{PO_STATUS[v]?.label || v}</Tag> },
            { title: tr("รายการ"), render: (_, r: any) => r.lines?.length ?? 0, align: "right" },
            { title: tr("ยอดรวม"), render: (_, r: any) => money(r.totals?.total), align: "right" },
            { title: tr("สร้างโดย"), dataIndex: "createdBy" },
            { title: tr("สร้างเมื่อ"), dataIndex: "createdAt", render: (v, r: any) => <>{dateTime(v)}{OPEN_PO.includes(r.status) && <div style={{ fontSize: 12, color: "#d46b08" }}>{tr("ค้างมา {0} วัน", dayjs().diff(dayjs(v), "day"))}</div>}</> },
            {
              title: tr("ตาม / ยกเลิก"),
              render: (_, r: any) => (
                <>
                  <Space size={4}>
                    {OPEN_PO.includes(r.status) && can("po.rep_round") && <Button size="small" onClick={() => setFollowing(r)}>{tr("ตาม PO")}</Button>}
                    {CANCELLABLE.includes(r.status) && can("po.cancel") && <Button size="small" type="text" danger onClick={() => setCancelling(r)}>{tr("ยกเลิก PO")}</Button>}
                  </Space>
                  <div><LastFollowUp f={r.followUp} /></div>
                </>
              ),
            },
          ]}
        />
      </PageCard>

      <FollowUpModal po={following} onClose={() => setFollowing(null)} onDone={reload} />
      <CancelPoModal po={cancelling} onClose={() => setCancelling(null)} onDone={reload} />
      <RetroModal open={retroOpen} onClose={() => setRetroOpen(false)} />
      <Modal
        title={tr("สร้างใบสั่งซื้อ")}
        open={open}
        width={1150}
        footer={
          <Space wrap>
            <Button onClick={() => setOpen(false)}>{tr("ยกเลิก")}</Button>
            <Button loading={saving} type={can("po.submit") ? "default" : "primary"} onClick={() => create()}>{tr("บันทึกเป็นร่าง")}</Button>
            {can("po.submit") && <Button type="primary" loading={saving} onClick={() => create(true)}>{tr("สร้างและไปหน้าส่งผู้แทน")}</Button>}
          </Space>
        }
        onCancel={() => setOpen(false)}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ lines: [{ qty: 1 }] }}
          onValuesChange={(c) => "supplierId" in c && form.setFieldValue("departmentId", undefined)}
        >
          <Space wrap>
            <Form.Item name="supplierId" label={tr("ผู้ขาย")} rules={[{ required: true, message: tr("เลือกผู้ขาย") }]} style={{ width: 360 }}>
              <SupplierSelect />
            </Form.Item>
            <Form.Item name="departmentId" label={tr("แผนก (ถ้ามี)")} style={{ width: 260 }}>
              <Select
                allowClear
                placeholder={tr("เลือกแผนก")}
                options={(byId[formSupplier]?.departments || []).map((d) => ({ value: d.id, label: d.name }))}
              />
            </Form.Item>
            <Form.Item name="eta" label={tr("วันที่ต้องการรับ")} tooltip={tr("ใช้กับบรรทัดที่ไม่ได้ใส่วันส่งเอง")}>
              <DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(dayjs(), "day")} />
            </Form.Item>
          </Space>
          <Space wrap style={{ marginBottom: 12 }}>
            <span>{tr("สูตรจำนวนสั่ง:")}</span>
            <Segmented size="small" value={mode} onChange={(v) => { setMode(v as QtyMode); saveQtyMode(v as QtyMode); }} options={QTY_MODES.map((m) => ({ value: m.value, label: m.label }))} />
            <Button size="small" disabled={!formSupplier} loading={pulling} onClick={pullReorder}>{tr("ดึงสินค้าถึงจุดสั่งซื้อของผู้ขาย/แผนกนี้")}</Button>
          </Space>
          <LinesEditor form={form} reasons />
          <Form.Item name="note" label={tr("หมายเหตุถึงผู้ขาย (ผู้แทนเห็น)")} style={{ marginTop: 12 }}>
            <Input.TextArea rows={2} maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
