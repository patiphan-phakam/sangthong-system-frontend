"use client";
// สินค้าถึงจุดสั่งซื้อ (spec 3.1–3.7, 4.1, 7.2)
import { tr } from "@/app/lib/pif/i18n";
import { FallOutlined, LineChartOutlined, RiseOutlined, SettingOutlined, SyncOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, InputNumber, Modal, Radio, Select, Space, Switch, Table, Tag, Tooltip, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { productGroupOf, searchProducts, SupplierSelect, useProductNames, useProductUnits, useSuppliers } from "@/app/lib/pif/pickers";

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
    if (await run(api.purchasing.put(`/product-settings/${encodeURIComponent(row.proId)}`, { ...v, purchaseUnitNum: u?.unitNum || 1 }), tr("บันทึกการตั้งค่าแล้ว"))) onSaved();
  };
  return (
    <Modal title={tr("ตั้งค่าการซื้อ · {0}", row?.name || row?.proId)} open={!!row} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={onClose} destroyOnClose>
      <Form form={form} layout="vertical" onValuesChange={(c) => "supplierId" in c && form.setFieldValue("departmentId", undefined)}>
        <Form.Item name="supplierId" label={tr("ผู้ขาย")} rules={[{ required: true, message: tr("เลือกผู้ขาย") }]}>
          <SupplierSelect />
        </Form.Item>
        <Form.Item name="departmentId" label={tr("แผนก (เซลล์ที่ดูแล)")}>
          <Select allowClear options={(byId[supplierId]?.departments || []).map((d) => ({ value: d.id, label: d.name }))} />
        </Form.Item>
        <Form.Item name="purchaseUnitName" label={tr("หน่วยซื้อหลัก")} rules={[{ required: true, message: tr("เลือกหน่วย") }]}>
          <Select options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} />
        </Form.Item>
        <Space wrap>
          <Form.Item name="ropFactor" label={tr("ตัวคูณจุดสั่งซื้อ")} tooltip={tr("ROP = ขายเฉลี่ย/เดือน × ตัวคูณ (ว่าง = 0.5)")}>
            <InputNumber min={0} step={0.1} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="coverMonths" label={tr("ให้พอขายกี่เดือน")} tooltip={tr("ใช้คิดจำนวนแนะนำ (ว่าง = 1 เดือน)")}>
            <InputNumber min={0} step={0.5} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="minExpiryMonths" label={tr("อายุขั้นต่ำตอนรับ (เดือน)")} tooltip={tr("ว่าง = ใช้ค่าของผู้ขาย")}>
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
  const { can } = usePerms("purchasing");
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
  const [edits, setEdits] = useState<Record<string, { qty?: number; price?: number; dealSel?: string; reason?: string }>>({});
  const [byGroup, setByGroup] = useState(true);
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
      reason: e.reason ?? "",
    };
  };
  // สั่งตามจำนวนที่กรอกแล้ว พอขายกี่เดือน = (ขายได้ + ค้างรับ + จำนวนสั่ง) ÷ ขายเฉลี่ย/เดือน
  const coverOf = (r: any) => {
    if (!r.avgMonthly) return null;
    const v = val(r);
    return Math.round(((r.sellable + (r.onOrder || 0) + (Number(v.qty) || 0) * v.unit) / r.avgMonthly) * 10) / 10;
  };
  const changed = (r: any) => Number(val(r).qty || 0) !== Number(r.suggestedUnits || 0);
  // จัดกลุ่มตามหมวดสินค้า (product.group) — เรียงหมวด แล้วในหมวดเรียงตามเดิม (ถึงจุดสั่งก่อน)
  const shown = useMemo(() => {
    if (!byGroup) return rows;
    const g = (r: any) => productGroupOf(r.proId) || tr("ไม่ระบุหมวด");
    return [...rows].sort((a, b) => g(a).localeCompare(g(b), "th"));
  }, [rows, byGroup, names]);
  const groupCount = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of shown) c[productGroupOf(r.proId) || tr("ไม่ระบุหมวด")] = (c[productGroupOf(r.proId) || tr("ไม่ระบุหมวด")] || 0) + 1;
    return c;
  }, [shown, names]);
  const createPos = async () => {
    const items = rows.filter((r) => selected.includes(r.proId)).map((r) => {
      const v = val(r);
      return { proId: r.proId, qty: v.qty, price: v.price, dealSel: v.dealSel, unitName: r.purchaseUnit?.name, unitNum: v.unit, note: changed(r) ? tr("ต่างจากแนะนำ ({0} → {1}): {2}", qty(r.suggestedUnits), qty(v.qty), v.reason.trim()) : undefined, _reasonMissing: changed(r) && !v.reason.trim() };
    });
    const noReason = items.filter((i) => i._reasonMissing);
    if (noReason.length) return Modal.warning({ title: tr("ใส่เหตุผลก่อน"), content: tr("{0}: จำนวนต่างจากที่ระบบแนะนำ — ใส่เหตุผลสั้น ๆ ใต้ช่องจำนวน", noReason.map((b) => names[b.proId] || b.proId).join(", ")) });
    const bad = items.filter((i) => !i.qty || !i.unitName);
    if (bad.length) return Modal.warning({ title: tr("ยังสร้างไม่ได้"), content: tr("{0}: ใส่จำนวน และตั้งผู้ขาย/หน่วยซื้อก่อน", bad.map((b) => names[b.proId] || b.proId).join(", ")) });
    const r = await run<any>(api.purchasing.post("/reorder/create-pos", { items: items.map(({ _reasonMissing, ...x }) => x), split, groupBy }), tr("สร้างร่าง PO แล้ว"));
    if (!r) return;
    setSelected([]);
    if (r.created.length === 1) router.push(`/page/purchasing/pos/${r.created[0].id}`);
    else Modal.success({ title: tr("สร้างร่าง PO {0} ใบ", r.created.length), content: r.created.map((c: any) => tr("{0} ({1} รายการ)", c.no, c.lines)).join(", "), onOk: () => router.push("/page/purchasing/pos?status=draft") });
  };
  const atRopCount = useMemo(() => rows.filter((r) => r.atRop).length, [rows]);

  return (
    <div>
      <PageCard
        title={tr("สินค้าถึงจุดสั่งซื้อ")}
        extra={
          <Space>
            <Typography.Text type="secondary">{tr("ยอดขายล่าสุด")}{" "}{dateTime(list.data?.syncedAt)}</Typography.Text>
            {can("reorder.sync_sales") && <Button icon={<SyncOutlined />} onClick={() => run<any>(api.purchasing.post("/reorder/sync-sales"), tr("ดึงยอดขายแล้ว")).then((r) => r && list.reload())}>{tr("ดึงยอดขายใหม่")}</Button>}
          </Space>
        }
      >
        <Space wrap>
          <Input.Search allowClear placeholder={tr("ค้นจากสินค้าทั้งหมด (ชื่อ / รหัส / บาร์โค้ด)")} style={{ width: 340 }} value={search} onChange={(e) => { setSearch(e.target.value); if (!e.target.value) setProIds(null); }} onSearch={doSearch} />
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 280 }} />
          <Space size={4}><Switch checked={alertOnly} onChange={setAlertOnly} disabled={!!proIds} />{" "}{tr("เฉพาะที่ถึงจุดสั่งซื้อ")}</Space>
          <Space size={4}><Switch checked={byGroup} onChange={setByGroup} />{" "}{tr("จัดกลุ่มตามหมวดสินค้า")}</Space>
          <Tag color="red">{tr("ถึงจุดสั่งซื้อ")}{" "}{atRopCount}</Tag>
        </Space>
      </PageCard>

      <PageCard
        title={tr("{0} รายการ", rows.length)}
        extra={
          can("reorder.create_po") && (
            <Space wrap>
              <Radio.Group size="small" value={split} onChange={(e) => setSplit(e.target.value)} optionType="button" options={[{ value: "combined", label: tr("รวมหลายตัวในใบเดียว") }, { value: "per_item", label: tr("1 ใบต่อ 1 ตัว") }]} />
              {split === "combined" && <Radio.Group size="small" value={groupBy} onChange={(e) => setGroupBy(e.target.value)} optionType="button" options={[{ value: "department", label: tr("แยกตามแผนก") }, { value: "supplier", label: tr("แยกตามบริษัท") }]} />}
              <Button type="primary" disabled={!selected.length} onClick={createPos}>{tr("สร้างร่าง PO (")}{selected.length})</Button>
            </Space>
          )
        }
      >
        <Table
          rowKey="proId"
          loading={list.loading}
          dataSource={shown}
          size="small"
          pagination={{ pageSize: 50 }}
          rowSelection={can("reorder.create_po") ? { selectedRowKeys: selected, onChange: (k) => setSelected(k as string[]) } : undefined}
          columns={[
            {
              title: tr("สินค้า"),
              render: (_, r: any, i: number) => (
                <>
                  {byGroup && (i === 0 || (productGroupOf(shown[shown.indexOf(r) - 1]?.proId) || tr("ไม่ระบุหมวด")) !== (productGroupOf(r.proId) || tr("ไม่ระบุหมวด"))) && (
                    <div style={{ margin: "-4px -8px 6px", padding: "2px 8px", background: "#f0f5f4", fontSize: 12, fontWeight: 600 }}>{tr("หมวด:")}{" "}{productGroupOf(r.proId) || tr("ไม่ระบุหมวด")} ({groupCount[productGroupOf(r.proId) || tr("ไม่ระบุหมวด")]}{" "}{tr("รายการ)")}</div>
                  )}
                  <div>{r.atRop && <Tag color={r.alert === "follow_up" ? "volcano" : r.alert === "paused" ? "gold" : "red"}>{r.alert === "follow_up" ? tr("ตามผู้แทน") : r.alert === "paused" ? tr("รอของ (มี PO)") : tr("ถึงจุดสั่ง")}</Tag>}{names[r.proId] || r.proId}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {r.supplier ? `${r.supplier.name}${r.department ? ` · ${r.department}` : ""}` : <span style={{ color: "#cf1322" }}>{tr("ยังไม่ตั้งผู้ขาย")}</span>}
                  </Typography.Text>
                </>
              ),
            },
            {
              title: tr("ยอดขาย"),
              render: (_, r: any) => (
                <>
                  <div><b>{qty(r.avgMonthly)}</b>{" "}{tr("/เดือน")}</div>
                  <Space size={4}>
                    <Bars months={r.months12} />
                    {r.trend === "up" ? <Tooltip title={tr("+{0}% เทียบปีก่อน", r.trendPct)}><RiseOutlined style={{ color: "#389e0d" }} /></Tooltip> : r.trend === "down" ? <Tooltip title={tr("{0}% เทียบปีก่อน", r.trendPct)}><FallOutlined style={{ color: "#cf1322" }} /></Tooltip> : r.trend === "flat" ? <Typography.Text type="secondary">≈</Typography.Text> : null}
                  </Space>
                </>
              ),
            },
            {
              title: tr("สต๊อก"),
              render: (_, r: any) => (
                <>
                  <div>{tr("ขายได้")}{" "}<b style={{ color: r.atRop ? "#cf1322" : undefined }}>{qty(r.sellable)}</b> / ROP {qty(r.rop)}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>{r.daysLeft === null ? tr("พอขาย - วัน") : <>{tr("พอขาย")}{" "}<b style={{ color: r.daysLeft > 90 ? "#d48806" : undefined }}>{r.daysLeft}</b>{" "}{tr("วัน (DIO)")}{r.daysLeft > 90 ? tr(" · ของเยอะ") : ""}{" "}{tr("· หมด")}{" "}{day(r.runOutDate)}</>}</div>
                </>
              ),
            },
            {
              title: tr("ค้างรับ"),
              render: (_, r: any) =>
                r.onOrder ? (
                  <>
                    {qty(r.onOrder)}
                    {r.openPos.map((p: any) => <div key={p.id}><a onClick={() => router.push(`/page/purchasing/pos/${p.id}`)} style={{ fontSize: 12 }}>{p.no}</a></div>)}
                  </>
                ) : "-",
            },
            {
              title: tr("สั่ง (หน่วยซื้อ) / ราคา"),
              render: (_, r: any) => (
                <Space direction="vertical" size={4} style={{ width: "100%" }}>
                  <InputNumber min={0} size="small" value={val(r).qty} onChange={(v) => setEdits((e) => ({ ...e, [r.proId]: { ...e[r.proId], qty: v ?? 0 } }))} addonAfter={r.purchaseUnit?.name || "?"} style={{ width: "100%", minWidth: 120 }} />
                  {(() => {
                    const c = coverOf(r);
                    if (c === null) return <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ยังไม่มียอดขาย")}</Typography.Text>;
                    const color = c < (r.coverMonths || 1) ? "#cf1322" : c > 6 ? "#d48806" : "#389e0d";
                    return <Tooltip title={tr("(ขายได้ + ค้างรับ + จำนวนสั่ง) ÷ ขายเฉลี่ย/เดือน")}><span style={{ fontSize: 12, color }}>{tr("สั่งแล้วพอขาย")}{" "}<b>{c}</b>{" "}{tr("เดือน")}</span></Tooltip>;
                  })()}
                  {changed(r) && (
                    <Input size="small" placeholder={tr("ต่างจากแนะนำ ({0}) — เหตุผล", qty(r.suggestedUnits))} value={val(r).reason} status={selected.includes(r.proId) && !val(r).reason.trim() ? "warning" : undefined} onChange={(ev) => setEdits((e) => ({ ...e, [r.proId]: { ...e[r.proId], reason: ev.target.value } }))} />
                  )}
                  <InputNumber min={0} size="small" value={val(r).price} onChange={(v) => setEdits((e) => ({ ...e, [r.proId]: { ...e[r.proId], price: v ?? 0 } }))} addonBefore={tr("ราคา")} style={{ width: "100%", minWidth: 120 }} />
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {r.lastPrice ? tr("ซื้อล่าสุด {0}/{1} · {2}", money(r.lastPrice.price), r.lastPrice.unitName, day(r.lastPrice.at)) : tr("ยังไม่เคยซื้อ")}
                  </Typography.Text>
                </Space>
              ),
            },
            {
              title: tr("ดีล"),
              render: (_, r: any) => (r.deals ? <Tag color="green">{r.deals}{" "}{tr("ดีล")}</Tag> : <Typography.Text type="secondary">-</Typography.Text>),
            },
            {
              title: "",
              render: (_, r: any) => (
                <Space size={0}>
                  <Tooltip title={tr("ดูรายเดือน")}><Button type="text" size="small" icon={<LineChartOutlined />} onClick={() => setDetail({ ...r, name: names[r.proId] })} /></Tooltip>
                  {can("product_setting.manage") && <Tooltip title={tr("ตั้งค่าผู้ขาย/แผนก/หน่วยซื้อ")}><Button type="text" size="small" icon={<SettingOutlined />} onClick={() => setSetting({ ...r, name: names[r.proId] })} /></Tooltip>}
                </Space>
              ),
            },
          ]}
        />
        <Typography.Text type="secondary">{tr("จำนวนแนะนำ = (ขาย/เดือน × เดือนที่ให้พอขาย − ขายได้) ปัดขึ้นเป็นหน่วยซื้อ · ไม่หักค้างรับ (แสดงข้าง ๆ) · \"สั่งแล้วพอขาย\" นับรวมค้างรับ (แดง = น้อยกว่าที่ตั้งไว้, เหลือง = เกิน 6 เดือน) · DIO = วันที่ของที่ขายได้พอขาย · แก้จำนวนต่างจากแนะนำต้องใส่เหตุผล (ติดไปกับบรรทัด PO) · ระบบเลือกดีลให้อัตโนมัติตอนสร้าง PO")}</Typography.Text>
      </PageCard>

      <SettingModal row={setting} onClose={() => setSetting(null)} onSaved={() => { setSetting(null); list.reload(); }} />
      <Modal title={tr("ยอดขายรายเดือน · {0}", detail?.name || detail?.proId || "")} open={!!detail} footer={null} onCancel={() => setDetail(null)} width={720}>
        {detail && (
          <>
            <Alert
              type="info"
              style={{ marginBottom: 8 }}
              message={tr("ขายเฉลี่ย {0}/เดือน (6 เดือน) · ROP {1} (× {2}) · พอขาย {3} เดือน · สั่งตามแนะนำแล้วพอขาย {4} เดือน", qty(detail.avgMonthly), qty(detail.rop), detail.ropFactor, detail.coverMonths, detail.coverAfter ?? "-")}
            />
            <Table
              rowKey="month"
              size="small"
              pagination={false}
              dataSource={[...detail.months12].reverse()}
              columns={[
                { title: tr("เดือน"), dataIndex: "month" },
                { title: tr("หน่วยย่อย"), dataIndex: "qtyBase", align: "right", render: qty },
                { title: tr("เป็น{0}", detail.purchaseUnit?.name || tr("หน่วยซื้อ")), align: "right", render: (_, m: any) => qty(m.qtyBase / (detail.purchaseUnit?.num || 1)) },
              ]}
            />
          </>
        )}
      </Modal>
    </div>
  );
}
