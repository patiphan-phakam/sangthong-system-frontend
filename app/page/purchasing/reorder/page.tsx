"use client";
// สินค้าถึงจุดสั่งซื้อ (spec 3.1–3.7, 4.1, 7.2)
import { FallOutlined, LineChartOutlined, RiseOutlined, SettingOutlined, SyncOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, InputNumber, Modal, Radio, Select, Space, Switch, Table, Tag, Tooltip, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { searchProducts, SupplierSelect, useProductNames, useProductUnits, useSuppliers } from "@/app/lib/pif/pickers";

function Bars({ months }: { months: { month: string; qtyBase: number }[] }) {
  const max = Math.max(1, ...months.map((m) => m.qtyBase));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 28 }}>
      {months.map((m) => (
        <Tooltip key={m.month} title={`${m.month}: ${qty(m.qtyBase)}`}>
          <div style={{ width: 6, height: Math.max(2, (m.qtyBase / max) * 28), background: "#00a191", opacity: 0.75 }} />
        </Tooltip>
      ))}
    </div>
  );
}

function SettingModal({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const api = usePif();
  const { byId } = useSuppliers();
  const [form] = Form.useForm();
  const supplierId = Form.useWatch("supplierId", form);
  const units = useProductUnits(row?.proId);
  useEffect(() => {
    if (!row) return;
    const s = row.setting;
    form.setFieldsValue(s ? { supplierId: s.supplierId, departmentId: s.departmentId, purchaseUnitName: s.purchaseUnitName, ropFactor: s.ropFactor === null ? undefined : Number(s.ropFactor), coverMonths: s.coverMonths === null ? undefined : Number(s.coverMonths), minExpiryMonths: s.minExpiryMonths ?? undefined } : {});
  }, [row, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const u = units.find((x) => x.unitName === v.purchaseUnitName);
    if (await run(api.purchasing.put(`/product-settings/${encodeURIComponent(row.proId)}`, { ...v, purchaseUnitNum: u?.unitNum || 1 }), "บันทึกการตั้งค่าแล้ว")) onSaved();
  };
  return (
    <Modal title={`ตั้งค่าการซื้อ · ${row?.name || row?.proId}`} open={!!row} okText="บันทึก" cancelText="ยกเลิก" onOk={save} onCancel={onClose} destroyOnClose>
      <Form form={form} layout="vertical" onValuesChange={(c) => "supplierId" in c && form.setFieldValue("departmentId", undefined)}>
        <Form.Item name="supplierId" label="ผู้ขาย" rules={[{ required: true, message: "เลือกผู้ขาย" }]}>
          <SupplierSelect />
        </Form.Item>
        <Form.Item name="departmentId" label="แผนก (เซลล์ที่ดูแล)">
          <Select allowClear options={(byId[supplierId]?.departments || []).map((d) => ({ value: d.id, label: d.name }))} />
        </Form.Item>
        <Form.Item name="purchaseUnitName" label="หน่วยซื้อหลัก" rules={[{ required: true, message: "เลือกหน่วย" }]}>
          <Select options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} />
        </Form.Item>
        <Space wrap>
          <Form.Item name="ropFactor" label="ตัวคูณจุดสั่งซื้อ" tooltip="ROP = ขายเฉลี่ย/เดือน × ตัวคูณ (ว่าง = 0.5)">
            <InputNumber min={0} step={0.1} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="coverMonths" label="ให้พอขายกี่เดือน" tooltip="ใช้คิดจำนวนแนะนำ (ว่าง = 1 เดือน)">
            <InputNumber min={0} step={0.5} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="minExpiryMonths" label="อายุขั้นต่ำตอนรับ (เดือน)" tooltip="ว่าง = ใช้ค่าของผู้ขาย">
            <InputNumber min={0} style={{ width: 130 }} />
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}

export default function ReorderPage() {
  const api = usePif();
  const router = useRouter();
  const { has } = useRoles("purchasing");
  const [supplierId, setSupplierId] = useState<string>();
  const [alertOnly, setAlertOnly] = useState(true);
  const [search, setSearch] = useState("");
  const [proIds, setProIds] = useState<string[] | null>(null);
  const list = useLoad<any>(
    () => (api.ready ? api.purchasing.get("/reorder", { params: { supplierId, alertOnly: alertOnly && !proIds ? 1 : undefined, proIds: proIds?.join(",") || undefined } }) : null),
    [api, supplierId, alertOnly, proIds]
  );
  const rows: any[] = list.data?.rows || [];
  const names = useProductNames(rows.map((r) => r.proId));
  const [edits, setEdits] = useState<Record<string, { qty?: number; price?: number; dealSel?: string }>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [split, setSplit] = useState<"combined" | "per_item">("combined");
  const [groupBy, setGroupBy] = useState<"department" | "supplier">("department");
  const [setting, setSetting] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);

  const doSearch = async () => {
    if (!search.trim()) return setProIds(null);
    const found = await searchProducts(api.core, search.trim()).catch(() => []);
    setProIds(found.map((p) => p.proId));
  };
  const val = (r: any) => {
    const u = r.purchaseUnit?.num || 1;
    const e = edits[r.proId] || {};
    return {
      qty: e.qty ?? r.suggestedUnits,
      price: e.price ?? (r.lastPrice ? Math.round(r.lastPrice.perBase * u * 100) / 100 : 0),
      dealSel: e.dealSel ?? "auto",
      unit: u,
    };
  };
  const createPos = async () => {
    const items = rows.filter((r) => selected.includes(r.proId)).map((r) => {
      const v = val(r);
      return { proId: r.proId, qty: v.qty, price: v.price, dealSel: v.dealSel, unitName: r.purchaseUnit?.name, unitNum: v.unit };
    });
    const bad = items.filter((i) => !i.qty || !i.unitName);
    if (bad.length) return Modal.warning({ title: "ยังสร้างไม่ได้", content: `${bad.map((b) => names[b.proId] || b.proId).join(", ")}: ใส่จำนวน และตั้งผู้ขาย/หน่วยซื้อก่อน` });
    const r = await run<any>(api.purchasing.post("/reorder/create-pos", { items, split, groupBy }), "สร้างร่าง PO แล้ว");
    if (!r) return;
    setSelected([]);
    if (r.created.length === 1) router.push(`/page/purchasing/pos/${r.created[0].id}`);
    else Modal.success({ title: `สร้างร่าง PO ${r.created.length} ใบ`, content: r.created.map((c: any) => `${c.no} (${c.lines} รายการ)`).join(", "), onOk: () => router.push("/page/purchasing/pos?status=draft") });
  };
  const atRopCount = useMemo(() => rows.filter((r) => r.atRop).length, [rows]);

  return (
    <div>
      <PageCard
        title="สินค้าถึงจุดสั่งซื้อ"
        extra={
          <Space>
            <Typography.Text type="secondary">ยอดขายล่าสุด {dateTime(list.data?.syncedAt)}</Typography.Text>
            {has("buyer", "approver") && <Button icon={<SyncOutlined />} onClick={() => run<any>(api.purchasing.post("/reorder/sync-sales"), "ดึงยอดขายแล้ว").then((r) => r && list.reload())}>ดึงยอดขายใหม่</Button>}
          </Space>
        }
      >
        <Space wrap>
          <Input.Search allowClear placeholder="ค้นจากสินค้าทั้งหมด (ชื่อ / รหัส / บาร์โค้ด)" style={{ width: 340 }} value={search} onChange={(e) => { setSearch(e.target.value); if (!e.target.value) setProIds(null); }} onSearch={doSearch} />
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 280 }} />
          <Space size={4}><Switch checked={alertOnly} onChange={setAlertOnly} disabled={!!proIds} /> เฉพาะที่ถึงจุดสั่งซื้อ</Space>
          <Tag color="red">ถึงจุดสั่งซื้อ {atRopCount}</Tag>
        </Space>
      </PageCard>

      <PageCard
        title={`${rows.length} รายการ`}
        extra={
          has("buyer", "approver") && (
            <Space wrap>
              <Radio.Group size="small" value={split} onChange={(e) => setSplit(e.target.value)} optionType="button" options={[{ value: "combined", label: "รวมหลายตัวในใบเดียว" }, { value: "per_item", label: "1 ใบต่อ 1 ตัว" }]} />
              {split === "combined" && <Radio.Group size="small" value={groupBy} onChange={(e) => setGroupBy(e.target.value)} optionType="button" options={[{ value: "department", label: "แยกตามแผนก" }, { value: "supplier", label: "แยกตามบริษัท" }]} />}
              <Button type="primary" disabled={!selected.length} onClick={createPos}>สร้างร่าง PO ({selected.length})</Button>
            </Space>
          )
        }
      >
        <Table
          rowKey="proId"
          loading={list.loading}
          dataSource={rows}
          size="small"
          pagination={{ pageSize: 50 }}
          rowSelection={has("buyer", "approver") ? { selectedRowKeys: selected, onChange: (k) => setSelected(k as string[]) } : undefined}
          scroll={{ x: 1250 }}
          columns={[
            {
              title: "สินค้า",
              width: 230,
              render: (_, r: any) => (
                <>
                  <div>{r.atRop && <Tag color={r.alert === "follow_up" ? "volcano" : r.alert === "paused" ? "gold" : "red"}>{r.alert === "follow_up" ? "ตามผู้แทน" : r.alert === "paused" ? "รอของ (มี PO)" : "ถึงจุดสั่ง"}</Tag>}{names[r.proId] || r.proId}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {r.supplier ? `${r.supplier.name}${r.department ? ` · ${r.department}` : ""}` : <span style={{ color: "#cf1322" }}>ยังไม่ตั้งผู้ขาย</span>}
                  </Typography.Text>
                </>
              ),
            },
            { title: "ขาย/เดือน", width: 90, align: "right", render: (_, r: any) => qty(r.avgMonthly) },
            {
              title: "12 เดือน",
              width: 110,
              render: (_, r: any) => (
                <Space size={4}>
                  <Bars months={r.months12} />
                  {r.trend === "up" ? <Tooltip title={`+${r.trendPct}% เทียบปีก่อน`}><RiseOutlined style={{ color: "#389e0d" }} /></Tooltip> : r.trend === "down" ? <Tooltip title={`${r.trendPct}% เทียบปีก่อน`}><FallOutlined style={{ color: "#cf1322" }} /></Tooltip> : r.trend === "flat" ? <Typography.Text type="secondary">≈</Typography.Text> : null}
                </Space>
              ),
            },
            { title: "ขายได้ / ROP", width: 110, align: "right", render: (_, r: any) => <><b style={{ color: r.atRop ? "#cf1322" : undefined }}>{qty(r.sellable)}</b> / {qty(r.rop)}</> },
            { title: "หมดใน", width: 100, render: (_, r: any) => (r.daysLeft === null ? "-" : <>{r.daysLeft} วัน<div style={{ fontSize: 12, color: "#888" }}>{day(r.runOutDate)}</div></>) },
            {
              title: "ค้างรับ",
              width: 110,
              render: (_, r: any) =>
                r.onOrder ? (
                  <>
                    {qty(r.onOrder)}
                    {r.openPos.map((p: any) => <div key={p.id}><a onClick={() => router.push(`/page/purchasing/pos/${p.id}`)} style={{ fontSize: 12 }}>{p.no}</a></div>)}
                  </>
                ) : "-",
            },
            {
              title: "สั่ง (หน่วยซื้อ)",
              width: 150,
              render: (_, r: any) => (
                <InputNumber min={0} size="small" value={val(r).qty} onChange={(v) => setEdits((e) => ({ ...e, [r.proId]: { ...e[r.proId], qty: v ?? 0 } }))} addonAfter={r.purchaseUnit?.name || "?"} style={{ width: 140 }} />
              ),
            },
            {
              title: "ราคา/หน่วยซื้อ",
              width: 120,
              render: (_, r: any) => (
                <Tooltip title={r.lastPrice ? `ซื้อล่าสุด ${money(r.lastPrice.price)}/${r.lastPrice.unitName} (${day(r.lastPrice.at)})` : "ยังไม่มีราคาซื้อล่าสุด"}>
                  <InputNumber min={0} size="small" value={val(r).price} onChange={(v) => setEdits((e) => ({ ...e, [r.proId]: { ...e[r.proId], price: v ?? 0 } }))} style={{ width: 110 }} />
                </Tooltip>
              ),
            },
            {
              title: "ดีล",
              width: 90,
              render: (_, r: any) => (r.deals ? <Tag color="green">{r.deals} ดีล</Tag> : <Typography.Text type="secondary">-</Typography.Text>),
            },
            {
              title: "",
              width: 80,
              render: (_, r: any) => (
                <Space size={0}>
                  <Tooltip title="ดูรายเดือน"><Button type="text" size="small" icon={<LineChartOutlined />} onClick={() => setDetail({ ...r, name: names[r.proId] })} /></Tooltip>
                  {has("approver") && <Tooltip title="ตั้งค่าผู้ขาย/แผนก/หน่วยซื้อ"><Button type="text" size="small" icon={<SettingOutlined />} onClick={() => setSetting({ ...r, name: names[r.proId] })} /></Tooltip>}
                </Space>
              ),
            },
          ]}
        />
        <Typography.Text type="secondary">
          จำนวนแนะนำ = (ขาย/เดือน × เดือนที่ให้พอขาย − ขายได้) ปัดขึ้นเป็นหน่วยซื้อ · ไม่หักค้างรับ (แสดงข้าง ๆ) · ระบบเลือกดีลให้อัตโนมัติตอนสร้าง PO
        </Typography.Text>
      </PageCard>

      <SettingModal row={setting} onClose={() => setSetting(null)} onSaved={() => { setSetting(null); list.reload(); }} />
      <Modal title={`ยอดขายรายเดือน · ${detail?.name || detail?.proId || ""}`} open={!!detail} footer={null} onCancel={() => setDetail(null)} width={720}>
        {detail && (
          <>
            <Alert
              type="info"
              style={{ marginBottom: 8 }}
              message={`ขายเฉลี่ย ${qty(detail.avgMonthly)}/เดือน (6 เดือน) · ROP ${qty(detail.rop)} (× ${detail.ropFactor}) · พอขาย ${detail.coverMonths} เดือน · สั่งตามแนะนำแล้วพอขาย ${detail.coverAfter ?? "-"} เดือน`}
            />
            <Table
              rowKey="month"
              size="small"
              pagination={false}
              dataSource={[...detail.months12].reverse()}
              columns={[
                { title: "เดือน", dataIndex: "month" },
                { title: "หน่วยย่อย", dataIndex: "qtyBase", align: "right", render: qty },
                { title: `เป็น${detail.purchaseUnit?.name || "หน่วยซื้อ"}`, align: "right", render: (_, m: any) => qty(m.qtyBase / (detail.purchaseUnit?.num || 1)) },
              ]}
            />
          </>
        )}
      </Modal>
    </div>
  );
}
