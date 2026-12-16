"use client";
// จุดสั่งซื้อ: คัดกรองสินค้า + กรอกจำนวนแล้วสร้าง PO ได้จากหน้านี้ (spec po-receiving 3.1–3.7, 4.1, 7.2 · ต้นแบบ Smart Purchasing 2026-12-11)
// ตัวเลข/สถานะ/ตัวกรองคิดฝั่ง server (GET /reorder) — หน้าเว็บโหลดทีละหน้า รายการที่กรอกแล้วอยู่ในตะกร้า (cart) ข้ามหน้า/ตัวกรองได้
import { tr } from "@/app/lib/pif/i18n";
import { ClearOutlined, CloseOutlined, DownloadOutlined, OrderedListOutlined, ReloadOutlined, SettingOutlined, ShoppingCartOutlined, SyncOutlined } from "@ant-design/icons";
import { Button, Card, Col, DatePicker, Input, InputNumber, message, Modal, Pagination, Popconfirm, Radio, Row, Segmented, Select, Space, Switch, Table, Tag, Tooltip, Typography } from "antd";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { downloadCsv, lastBoughtAt, lastPriceOf, levelOf, loadQtyMode, monthsOfSupply, OUT_COLOR, QTY_MODES, QtyMode, saveQtyMode, suggestOf, trendOf } from "@/app/lib/pif/reorder";
import { LastOver, ReasonInput } from "../components/order-reason";
import { ConfigModal } from "./components/config-modal";
import { CartItem, CreateDrawer } from "./components/create-drawer";
import { OpenPosModal } from "./components/open-pos-modal";
import { ProductDrawer } from "./components/product-drawer";
import { SettingModal } from "./components/setting-modal";
import { ActiveSupplierCard, PickedSupplierBar } from "./components/supplier-card";

const MAX_ITEMS = 500; // ตรงกับ POST /reorder/create-pos
const PAGE = 50;
const small = { fontSize: 12 } as const;

export default function ReorderPage() {
  const api = usePif();
  const router = useRouter();
  const { can } = usePerms("purchasing");
  const canOrder = can("reorder.create_po");
  const { list: suppliers, byId: supplierById } = useSuppliers();

  const [supplierId, setSupplierId] = useState<string>();
  const [departmentId, setDepartmentId] = useState<string>();
  const [status, setStatus] = useState("suggest");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [byGroup, setByGroup] = useState(true);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<QtyMode>("cover");
  useEffect(() => setMode(loadQtyMode()), []);
  const [sort, setSort] = useState<{ by: string; dir: "asc" | "desc" } | null>(null);
  useEffect(() => setPage(1), [supplierId, departmentId, status, q, byGroup, sort]);

  const params = { supplierId, departmentId, status, q: q || undefined, sort: byGroup ? "group" : undefined, by: sort?.by, dir: sort?.dir };
  const list = useLoad<any>(() => (api.ready ? api.purchasing.get("/reorder", { params: { ...params, page, pageSize: PAGE } }) : null), [api, supplierId, departmentId, status, q, byGroup, sort, page]);
  const rows: any[] = useMemo(() => list.data?.rows || [], [list.data]);
  const counts = list.data?.counts || {};
  const config = list.data?.config;

  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const items = Object.values(cart);
  // ชื่อมาจาก API — โหลดเองเฉพาะตัวที่ API ไม่มีชื่อ (core ตอบไม่ได้ / สินค้าถูกลบ)
  const missing = useProductNames([...rows, ...items.map((c) => c.row)].filter((r) => !r.name).map((r) => r.proId));
  const nameOf = (r: any) => r.name || missing[r.proId] || r.proId;

  const [split, setSplit] = useState<"combined" | "per_item">("combined");
  const [groupBy, setGroupBy] = useState<"department" | "supplier">("department");
  const [eta, setEta] = useState<dayjs.Dayjs | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [openPosOf, setOpenPosOf] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [setting, setSetting] = useState<any>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  // สินค้าที่เพิ่งเลือก → แสดงบริษัท/ผู้แทน + ปุ่มกรองคลิกเดียว
  const [picked, setPicked] = useState<any>(null);
  const filterTo = (r: any, dept: boolean) => { setSupplierId(r.supplier.id); setDepartmentId(dept ? r.departmentId || undefined : undefined); setPicked(null); };

  // สั่งเกินแนะนำ (สต๊อก + ที่สั่ง เกินเดือนที่ตั้ง) ต้องมีเหตุผลทุกสูตร · น้อยกว่า/ต่างจากสูตรที่เลือกก็ต้องมี
  const isOver = (c: CartItem) => c.units > (c.row.suggestedUnits || 0);
  const changed = (c: CartItem) => isOver(c) || suggestOf(c.row, mode) !== c.units;
  const setUnits = (r: any, units: number | null, supplier?: { id: string; name: string; perBase: number | null }) => {
    if (units && units > 0 && !cart[r.proId] && r.supplier && (r.supplier.id !== supplierId || (r.departmentId && departmentId && r.departmentId !== departmentId))) setPicked(r);
    setCart((all) => {
      const { [r.proId]: cur, ...rest } = all;
      if (!units || units <= 0) return rest;
      if (!cur && Object.keys(all).length >= MAX_ITEMS) { message.warning(tr("สั่งได้ครั้งละไม่เกิน {0} รายการ", MAX_ITEMS)); return all; }
      const other = supplier && supplier.id !== r.supplier?.id ? { id: supplier.id, name: supplier.name } : undefined;
      const price = supplier && supplier.perBase !== null ? Math.round(supplier.perBase * (r.purchaseUnit?.num || 1) * 100) / 100 : cur?.price ?? lastPriceOf(r);
      return { ...all, [r.proId]: { row: r, units, price, reason: cur?.reason || "", auto: units === suggestOf(r, mode), supplier: supplier ? other : cur?.supplier } };
    });
  };
  const patch = (proId: string, p: Partial<CartItem>) => setCart((all) => (all[proId] ? { ...all, [proId]: { ...all[proId], ...p } } : all));

  // เปลี่ยนสูตร: จำนวนที่มาจากสูตรเปลี่ยนตามสูตรใหม่ (สูตรใหม่ไม่มีข้อมูล = คงเดิม) ตัวที่แก้เองไม่แตะ
  const switchMode = (next: QtyMode) => {
    setCart((all) => Object.fromEntries(Object.entries(all).map(([k, c]) => { const s = suggestOf(c.row, next); return [k, c.auto && s ? { ...c, units: s } : c]; })));
    setMode(next);
    saveQtyMode(next);
  };

  const fetchAll = async (over: any = {}) => {
    const out: any[] = [];
    for (let p = 1; p <= 200; p++) {
      const r = await run<any>(api.purchasing.get("/reorder", { params: { ...params, ...over, page: p, pageSize: 500 } }));
      if (!r) return null;
      out.push(...r.rows);
      if (out.length >= r.total || !r.rows.length) break;
    }
    return out;
  };
  // ดึงสินค้าที่แนะนำทั้งหมด (ตามบริษัท/แผนก/คำค้นที่กรองอยู่ ไม่สนแท็บสถานะ) เข้ารายการสั่ง — ตัวที่กรอกเองแล้วไม่แตะ
  const fillAll = async (open: boolean) => {
    setBusy(true);
    const all = await fetchAll({ status: "suggest" });
    setBusy(false);
    if (!all) return;
    const next = { ...cart };
    let added = 0, noUnit = 0, over = 0;
    for (const r of all) {
      const s = suggestOf(r, mode);
      if (!s || next[r.proId]) continue;
      if (!r.purchaseUnit) { noUnit++; continue; }
      if (Object.keys(next).length >= MAX_ITEMS) { over++; continue; }
      next[r.proId] = { row: r, units: s, price: lastPriceOf(r), reason: "", auto: true };
      added++;
    }
    setCart(next);
    if (open) setCreating(true);
    const extra = [noUnit && tr("ข้าม {0} รายการที่ยังไม่ตั้งผู้ขาย/หน่วยซื้อ", noUnit), over && tr("เกิน {0} รายการต่อครั้ง เหลืออีก {1}", MAX_ITEMS, over)].filter(Boolean).join(" · ");
    if (extra) message.warning([tr("เติมจำนวนแล้ว {0} รายการ", added), extra].join(" · "), 6);
    else if (added) message.success(tr("เติมจำนวนแล้ว {0} รายการ", added));
    else if (!open || !Object.keys(next).length) message.info(tr("ไม่มีสินค้าที่แนะนำให้สั่งเพิ่มในรายการที่กรองอยู่"));
  };
  // เพิ่มสินค้าอื่นเองในหน้าสร้าง PO
  const addProduct = async (proId: string) => {
    if (cart[proId]) return void message.info(tr("มีสินค้านี้ในรายการแล้ว"));
    const res = await run<any>(api.purchasing.get("/reorder", { params: { proIds: proId } }));
    const r = res?.rows[0];
    if (!r) return;
    if (!r.purchaseUnit) {
      message.warning(tr("สินค้านี้ยังไม่ตั้งผู้ขาย/หน่วยซื้อ — ตั้งก่อนแล้วค่อยเพิ่ม"));
      if (can("product_setting.manage")) setSetting({ ...r, name: nameOf(r) });
      return;
    }
    setUnits(r, suggestOf(r, mode) || r.lastBuy?.units || 1);
  };
  // เปลี่ยนค่าตั้ง/ตั้งค่าสินค้า → ตัวเลขแนะนำของรายการที่เตรียมสั่งต้องคิดใหม่ตาม (จำนวนที่แก้เองไม่แตะ)
  const refreshCart = async () => {
    const ids = Object.keys(cart);
    if (!ids.length) return;
    const res = await run<any>(api.purchasing.get("/reorder", { params: { proIds: ids.join(",") } }));
    if (!res) return;
    const fresh = new Map<string, any>(res.rows.map((r: any) => [r.proId, r]));
    setCart((all) => Object.fromEntries(Object.entries(all).flatMap(([k, c]) => {
      const r = fresh.get(k);
      if (!r) return [[k, c]];
      const s = suggestOf(r, mode);
      return c.auto && !s ? [] : [[k, { ...c, row: r, units: c.auto ? s : c.units }]];
    })));
  };
  const exportCsv = async () => {
    setBusy(true);
    const all = await fetchAll();
    setBusy(false);
    if (!all) return;
    downloadCsv(`reorder-${dayjs().format("YYYY-MM-DD")}.csv`, [
      [tr("รหัส"), tr("บาร์โค้ด"), tr("สินค้า"), tr("หมวด"), tr("ผู้ขาย"), tr("แผนก"), tr("สถานะ"), tr("ขายได้"), tr("ในคลังทั้งหมด"), tr("ค้างรับ"), tr("ขาย/เดือน"), tr("ขาย/วัน"), "ROP", tr("เหลือ % ของยอดขาย/เดือน"), tr("เหลือขายอีก (วัน)"), tr("แนวโน้ม"), tr("ซื้อล่าสุดเมื่อ"), tr("จำนวนซื้อล่าสุด"), tr("ราคาซื้อล่าสุด"), tr("หน่วยซื้อ"), tr("ตัวคูณ"), tr("แนะนำสั่ง"), tr("จำนวนสั่งที่กรอก"), tr("เหตุผลรอบก่อนที่สั่งเกิน"), tr("ใช้ได้หลังสั่ง (เดือน)")],
      ...all.map((r) => [r.proId, r.barcode, nameOf(r), r.group, r.supplier?.name, r.department, levelOf(r, config).label, r.sellable, r.stockTotal, r.onOrder, r.avgMonthly, r.avgDaily, r.rop, r.stockPct, r.daysLeft, trendOf(r)?.text, lastBoughtAt(r) ? day(lastBoughtAt(r)) : "", r.lastBuy?.qty, r.lastPrice ? lastPriceOf(r) : "", r.purchaseUnit?.name, r.purchaseUnit?.num, suggestOf(r, mode), cart[r.proId]?.units, r.lastOver && `${day(r.lastOver.at)} ${r.lastOver.poNo}: ${r.lastOver.reason}`, monthsOfSupply(r, cart[r.proId]?.units || 0)]),
    ]);
  };

  // ใบ PO ที่จะได้ (ตรงกับการแบ่งกลุ่มของ API)
  const poGroups = useMemo(() => {
    const m = new Map<string, { key: string; label: string; items: CartItem[] }>();
    for (const c of items) {
      const sup = c.supplier || c.row.supplier;
      const dep = c.supplier ? null : c.row.department;
      const key = split === "per_item" ? c.row.proId : groupBy === "supplier" ? String(sup?.id) : `${sup?.id}|${dep || ""}`;
      const g = m.get(key) || { key, label: `${sup?.name || "?"}${split === "combined" && groupBy === "department" && dep ? ` (${dep})` : ""}`, items: [] as CartItem[] };
      g.items.push(c);
      m.set(key, g);
    }
    return Array.from(m.values());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, split, groupBy]);
  const total = items.reduce((t, c) => t + c.units * (c.price || 0), 0);
  const vat = items.reduce((t, c) => t + (supplierById[(c.supplier || c.row.supplier)?.id]?.vat === false ? 0 : c.units * (c.price || 0) * 0.07), 0);

  const createPos = async (submit: boolean) => {
    const names = (l: CartItem[]) => l.slice(0, 10).map((c) => nameOf(c.row)).join(", ") + (l.length > 10 ? " …" : "");
    const noUnit = items.filter((c) => !c.row.purchaseUnit);
    if (noUnit.length) return Modal.warning({ title: tr("ยังสร้างไม่ได้"), content: tr("{0}: ตั้งผู้ขาย/หน่วยซื้อก่อน (ปุ่มเฟืองท้ายแถว)", names(noUnit)) });
    const noPrice = submit ? items.filter((c) => !c.price) : [];
    if (noPrice.length) { setCreating(true); return void message.warning(tr("ใส่ราคาก่อนส่งอนุมัติ (หรือบันทึกเป็นร่างไว้ก่อน): {0}", names(noPrice))); }
    const noReason = items.filter((c) => changed(c) && !c.reason.trim());
    if (noReason.length) { setCreating(true); return void message.warning(tr("ใส่เหตุผลก่อน — จำนวนต่างจากที่ระบบแนะนำ: {0}", names(noReason))); }
    setBusy(true);
    const r = await run<any>(api.purchasing.post("/reorder/create-pos", {
      split, groupBy, eta: eta?.format("YYYY-MM-DD"), note: note.trim() || undefined,
      items: items.map((c) => ({
        proId: c.row.proId, qty: c.units, price: c.price, dealSel: "auto", unitName: c.row.purchaseUnit.name, unitNum: c.row.purchaseUnit.num, supplierId: c.supplier?.id,
        suggestedBase: c.row.suggestedBase, coverAfter: monthsOfSupply(c.row, c.units), orderReason: changed(c) ? c.reason.trim() : undefined,
      })),
    }));
    if (!r) return setBusy(false);
    let sent = 0;
    if (submit) for (const c of r.created) if (await run(api.purchasing.post(`/pos/${c.id}/submit`))) sent++;
    setBusy(false);
    setCart({});
    setNote("");
    setCreating(false);
    list.reload();
    // ส่งอนุมัติแล้ว → ไปหน้าส่งผู้แทนต่อทันที
    if (submit && sent) {
      message.success(tr("สร้าง PO {0} ใบแล้ว", r.created.length));
      return router.push(`/page/purchasing/pos/send?ids=${r.created.map((c: any) => c.id).join(",")}`);
    }
    const go = () => router.push(r.created.length === 1 ? `/page/purchasing/pos/${r.created[0].id}` : "/page/purchasing/pos");
    Modal.confirm({
      icon: null,
      title: submit ? tr("สร้าง {0} ใบ ส่งอนุมัติได้ {1} ใบ (ที่เหลืออยู่ในร่าง)", r.created.length, sent) : tr("สร้างร่าง PO {0} ใบ", r.created.length),
      content: r.created.map((c: any) => tr("{0} ({1} รายการ)", c.no, c.lines)).join(", "),
      okText: tr("ดูใบสั่งซื้อ"), cancelText: tr("สั่งต่อ"), onOk: go,
    });
  };

  const departments = supplierId
    ? (supplierById[supplierId]?.departments || []).map((d) => ({ value: d.id, label: d.name }))
    : suppliers.flatMap((s) => s.departments.map((d) => ({ value: d.id, label: `${d.name} · ${s.name}` })));
  const modeMeta = QTY_MODES.find((m) => m.value === mode)!;
  // แทรกแถวหัวหมวดเมื่อจัดกลุ่ม
  const data = useMemo(() => {
    if (!byGroup) return rows;
    const out: any[] = [];
    rows.forEach((r, i) => {
      const g = r.group || "";
      if (i === 0 || (rows[i - 1].group || "") !== g) out.push({ proId: `g:${g}`, isGroup: true, group: g });
      out.push(r);
    });
    return out;
  }, [rows, byGroup]);
  const COLS = canOrder ? 9 : 8;
  const cell = (render: (r: any) => React.ReactNode) => ({ render: (_: any, r: any) => (r.isGroup ? null : render(r)), onCell: (r: any) => (r.isGroup ? { colSpan: 0 } : {}) });

  const reasonInput = (c: CartItem) => changed(c) && (
    <>
      <ReasonInput over={isOver(c)} suggested={isOver(c) ? c.row.suggestedUnits || 0 : suggestOf(c.row, mode)} value={c.reason} onChange={(v) => patch(c.row.proId, { reason: v || "" })} />
      {isOver(c) && <LastOver over={c.row.lastOver} />}
    </>
  );
  const tile = (key: string, label: string, sub: string, color: string) => (
    <Col key={key} flex="1 1 180px">
      <Card size="small" hoverable onClick={() => setStatus(status === key ? "all" : key)} style={{ borderLeft: `4px solid ${color}`, height: "100%", ...(status === key ? { background: "#f3fbfa", boxShadow: "0 0 0 1px #00a191" } : {}) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span>{label}</span><b style={{ fontSize: 22, color }}>{counts[key] ?? "-"}</b></div>
        <Typography.Text type="secondary" style={small}>{sub}</Typography.Text>
      </Card>
    </Col>
  );
  const sorter = (key: string) => ({ key, sorter: true, sortOrder: sort?.by === key ? (sort.dir === "asc" ? ("ascend" as const) : ("descend" as const)) : null });
  const poFooter = (
    <Row justify="space-between" align="middle" gutter={[12, 8]}>
      <Col>
        <Space wrap>
          <Radio.Group size="small" value={split} onChange={(e) => setSplit(e.target.value)} optionType="button" options={[{ value: "combined", label: tr("รวมหลายตัวในใบเดียว") }, { value: "per_item", label: tr("1 ใบต่อ 1 ตัว") }]} />
          {split === "combined" && <Radio.Group size="small" value={groupBy} onChange={(e) => setGroupBy(e.target.value)} optionType="button" options={[{ value: "department", label: tr("แยกตามแผนก") }, { value: "supplier", label: tr("แยกตามบริษัท") }]} />}
          <DatePicker size="small" value={eta} onChange={setEta} format="DD/MM/YYYY" placeholder={tr("วันที่ต้องการรับ")} disabledDate={(d) => d.isBefore(dayjs(), "day")} />
          <Input size="small" style={{ width: 280 }} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("หมายเหตุถึงผู้ขาย (ผู้แทนเห็น)")} />
        </Space>
      </Col>
      <Col>
        <Space wrap>
          <span><Typography.Text type="secondary" style={small}>{tr("ก่อน VAT {0} + VAT {1} (ยังไม่หักดีล)", money(total), money(vat))}</Typography.Text>{" "}<b style={{ fontSize: 18 }}>{money(total + vat)}</b></span>
          <Button loading={busy} disabled={!items.length} onClick={() => createPos(false)}>{tr("บันทึกร่าง PO")}</Button>
          {can("po.submit") && <Button type="primary" loading={busy} disabled={!items.length} onClick={() => createPos(true)}>{tr("สร้างและไปหน้าส่งผู้แทน")}</Button>}
        </Space>
      </Col>
    </Row>
  );

  return (
    <div>
      <PageCard
        title={tr("คัดกรองสินค้าถึงจุดสั่งซื้อ")}
        extra={
          <Space wrap>
            <Typography.Text type="secondary">{tr("ยอดขายล่าสุด")}{" "}{dateTime(list.data?.syncedAt)}</Typography.Text>
            {can("reorder.sync_sales") && <Button icon={<SyncOutlined />} onClick={() => run<any>(api.purchasing.post("/reorder/sync-sales"), tr("ดึงยอดขายแล้ว")).then((r) => r && list.reload())}>{tr("ดึงยอดขายใหม่")}</Button>}
            {can("settings.manage") && <Button icon={<SettingOutlined />} disabled={!config} onClick={() => setConfigOpen(true)}>{tr("ตั้งค่าแจ้งเตือน")}</Button>}
            <Button icon={<DownloadOutlined />} loading={busy} onClick={exportCsv}>{tr("ส่งออก CSV")}</Button>
            <Button icon={<ReloadOutlined />} onClick={list.reload}>{tr("รีเฟรช")}</Button>
          </Space>
        }
      >
        <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
          {tile("suggest", tr("แนะนำให้สั่ง"), tr("สต๊อกที่มีพอขายไม่ถึง {0} เดือน", config?.coverMonths ?? "-"), "#00857a")}
          {tile("out", tr("สินค้าหมด"), tr("เหลือ 0"), OUT_COLOR)}
          {(config?.levels || []).map((l: any, i: number) => tile(`low:${i}`, l.name, tr("เหลือไม่เกิน {0}% ของยอดขาย/เดือน", l.pct), l.color))}
          {tile("over", tr("ของเยอะ"), tr("พอขายเกิน 90 วัน"), "#595959")}
        </Row>
        <Row gutter={[12, 8]}>
          <Col xs={24} md={8}>
            <Typography.Text type="secondary" style={small}>{tr("1. บริษัทผู้จำหน่าย")}</Typography.Text>
            <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={(v) => { setSupplierId(v); setDepartmentId(undefined); }} />
          </Col>
          <Col xs={24} md={8}>
            <Typography.Text type="secondary" style={small}>{tr("2. แผนก")}</Typography.Text>
            <Select allowClear showSearch optionFilterProp="label" placeholder={tr("ทุกแผนก")} style={{ width: "100%" }} value={departmentId} onChange={setDepartmentId} options={departments} />
          </Col>
          <Col xs={24} md={8}>
            <Typography.Text type="secondary" style={small}>{tr("ค้นหาสินค้า / รหัส / บาร์โค้ด / หมวด")}</Typography.Text>
            <Input.Search allowClear placeholder={tr("เช่น พาราเซตามอล")} value={text} onChange={(e) => { setText(e.target.value); if (!e.target.value) setQ(""); }} onSearch={(v) => setQ(v.trim())} />
          </Col>
        </Row>
        <Space wrap style={{ marginTop: 12 }} size={[16, 8]}>
          <Segmented
            value={["all", "suggest", "last_over"].includes(status) ? status : undefined}
            onChange={(v) => setStatus(String(v))}
            options={[{ value: "suggest", label: tr("แนะนำให้สั่ง ({0})", counts.suggest ?? 0) }, { value: "all", label: tr("ทั้งหมด ({0})", counts.all ?? 0) }, { value: "last_over", label: tr("เคยสั่งเกิน ({0})", counts.last_over ?? 0) }]}
          />
          <Space size={6}>
            <span>{tr("สูตรจำนวนสั่ง:")}</span>
            <Segmented value={mode} onChange={(v) => switchMode(v as QtyMode)} options={QTY_MODES.map((m) => ({ value: m.value, label: <Tooltip title={m.tip}>{m.value === "cover" ? tr("ให้พอขาย {0} เดือน", config?.coverMonths ?? "-") : m.label}</Tooltip> }))} />
          </Space>
          <Space size={4}><Switch size="small" checked={byGroup} onChange={setByGroup} />{tr("จัดกลุ่มตามหมวดสินค้า")}</Space>
        </Space>
      </PageCard>

      <PageCard
        title={tr("{0} รายการ", list.data?.total ?? 0)}
        extra={canOrder && (
          <Space wrap>
            <Button icon={<OrderedListOutlined />} loading={busy} onClick={() => fillAll(false)}>{tr("เติมจำนวนแนะนำในตาราง")}</Button>
            <Button type="primary" icon={<ShoppingCartOutlined />} loading={busy} onClick={() => fillAll(true)}>{tr("สร้าง PO จากสินค้าที่แนะนำ ({0})", counts.suggest ?? 0)}</Button>
          </Space>
        )}
      >
        {picked && <PickedSupplierBar row={picked} sup={supplierById[picked.supplier?.id]} onSupplier={() => filterTo(picked, false)} onDepartment={() => filterTo(picked, true)} onClose={() => setPicked(null)} />}
        <ActiveSupplierCard sup={supplierId ? supplierById[supplierId] : undefined} departmentId={departmentId} onClear={() => { setSupplierId(undefined); setDepartmentId(undefined); }} />
        <Table
          rowKey="proId"
          loading={list.loading}
          dataSource={data}
          size="small"
          pagination={false}
          scroll={{ x: 1150 }}
          showSorterTooltip={false}
          onChange={(_, __, s: any) => { setSort(s.order ? { by: s.columnKey, dir: s.order === "ascend" ? "asc" : "desc" } : null); if (s.order) setByGroup(false); }}
          onRow={(r: any) => ({ style: r.isGroup ? { background: "#f0f5f4" } : cart[r.proId] ? { background: "#eef8f6" } : undefined })}
          columns={[
            {
              title: tr("สินค้า / ผู้ขาย"),
              width: "22%",
              ...sorter("name"),
              onCell: (r: any) => (r.isGroup ? { colSpan: COLS } : {}),
              render: (_: any, r: any) =>
                r.isGroup ? (
                  <b>{tr("หมวด:")} {r.group || tr("ไม่ระบุหมวด")} <Typography.Text type="secondary">({tr("{0} รายการ", list.data?.groups?.[r.group || ""] ?? "-")})</Typography.Text></b>
                ) : (
                  <>
                    <a onClick={() => setDetail(r)}>{nameOf(r)}</a>
                    {r.deals > 0 && <Tag color="green" style={{ marginLeft: 6 }}>{r.deals}{" "}{tr("ดีล")}</Tag>}
                    <div style={{ ...small, color: "#8c8c8c" }}>{r.proId}{r.purchaseUnit && ` · ${r.purchaseUnit.name} (×${r.purchaseUnit.num})`}</div>
                    <div style={small}>
                      {r.supplier ? <Typography.Text type="secondary" style={{ ...small, cursor: "pointer" }} title={tr("ดูข้อมูลบริษัท / กรองเฉพาะบริษัทนี้")} onClick={() => setPicked(r)}><u>{r.supplier.name}</u>{r.supplierCount > 1 && <span style={{ color: "#00a191" }}> (+{r.supplierCount - 1})</span>}{r.department ? ` · ${r.department}` : ""}</Typography.Text> : <span style={{ color: "#cf1322" }}>{tr("ยังไม่ตั้งผู้ขาย")}</span>}
                    </div>
                  </>
                ),
            },
            {
              title: tr("สต๊อก / แจ้งเตือน"),
              ...sorter("level"),
              render: (_: any, r: any) => {
                if (r.isGroup) return null;
                const l = levelOf(r, config);
                return (
                  <>
                    <b style={{ fontSize: 15, color: l.warn ? l.color : undefined }}>{qty(r.sellable)}</b>{r.stockPct !== null && r.sellable > 0 && <Tooltip title={tr("สต๊อก ÷ ยอดขายเฉลี่ยต่อเดือน")}><span style={{ ...small, color: "#8c8c8c" }}> ({r.stockPct > 999 ? ">999" : r.stockPct}%)</span></Tooltip>}
                    <div>{l.warn ? <Tag color={l.color} style={{ marginRight: 0 }}>{l.label}</Tag> : <span style={{ ...small, color: l.color }}>{l.label}</span>}</div>
                    {r.openPos.length > 0 && (
                      <div style={small}>
                        <a onClick={() => setOpenPosOf(r)}>{tr("ค้างรับ {0} ({1} ใบ)", qty(r.onOrder), r.openPos.length)}</a>
                        <div style={{ color: "#d46b08" }}>{tr("ค้างมา {0} วัน", dayjs().diff(dayjs(r.openPos[0].createdAt), "day"))}</div>
                        <Button size="small" onClick={() => setOpenPosOf(r)}>{tr("ตาม / ยกเลิก PO")}</Button>
                      </div>
                    )}
                    {r.alert === "follow_up" && <Tag color="volcano">{tr("ตามผู้แทน")}</Tag>}
                  </>
                );
              },
              onCell: (r: any) => (r.isGroup ? { colSpan: 0 } : levelOf(r, config).warn ? { style: { borderLeft: `4px solid ${levelOf(r, config).color}`, background: `${levelOf(r, config).color}14` } } : {}),
            },
            {
              title: tr("เหลือขายอีก"),
              align: "right",
              ...sorter("daysLeft"),
              ...cell((r) => (r.daysLeft === null ? "-" : <><b style={{ fontSize: 15, color: levelOf(r, config).warn ? levelOf(r, config).color : undefined }}>{tr("{0} วัน", r.daysLeft > 999 ? ">999" : r.daysLeft)}</b><div style={{ ...small, color: "#8c8c8c" }}>{tr("หมด {0}", day(r.runOutDate))}</div></>)),
            },
            {
              title: tr("ขาย/เดือน"),
              align: "right",
              ...sorter("avgMonthly"),
              ...cell((r) => {
                const t = trendOf(r);
                return (
                  <>
                    <div>{qty(r.avgMonthly)}</div>
                    <div style={{ ...small, color: "#8c8c8c", whiteSpace: "nowrap" }}>{qty(r.avgDaily)}{tr("/วัน")} · ROP {qty(r.rop)}</div>
                    {t && <Tooltip title={t.tip}><span style={{ ...small, color: t.color }}>{t.text}</span></Tooltip>}
                  </>
                );
              }),
            },
            {
              title: tr("จำนวนซื้อล่าสุด"),
              align: "right",
              ...sorter("lastQty"),
              ...cell((r) => <><div>{r.lastBuy ? `${qty(r.lastBuy.qty)} ${r.lastBuy.unitName}` : "-"}</div>{r.lastPrice && <div style={{ ...small, color: "#8c8c8c" }}>{money(r.lastPrice.price)}/{r.lastPrice.unitName}</div>}{!cart[r.proId] && <LastOver over={r.lastOver} />}</>),
            },
            {
              title: tr("วันที่ซื้อล่าสุด"),
              ...sorter("lastAt"),
              ...cell((r) => (lastBoughtAt(r) ? day(lastBoughtAt(r)) : <Typography.Text type="secondary">{tr("ยังไม่เคยซื้อ")}</Typography.Text>)),
            },
            {
              title: tr("แนะนำสั่ง"),
              align: "right",
              ...sorter("suggested"),
              ...cell((r) => { const s = suggestOf(r, mode); return s ? <><b style={{ color: "#00857a" }}>{qty(s)}</b> {r.purchaseUnit?.name || tr("หน่วยย่อย")}</> : <Typography.Text type="secondary">-</Typography.Text>; }),
            },
            ...(canOrder
              ? [{
                  title: tr("จำนวนสั่ง PO · ใช้ได้ (เดือน)"),
                  width: 220,
                  ...cell((r) => {
                    const c = cart[r.proId];
                    const s = suggestOf(r, mode);
                    const m = monthsOfSupply(r, c?.units || 0);
                    return (
                      <Space direction="vertical" size={2} style={{ width: "100%" }}>
                        <Space size={4}>
                          <InputNumber min={0} size="small" style={{ width: 90 }} value={c?.units ?? null} placeholder={s ? String(s) : "0"} onChange={(v) => setUnits(r, v)} />
                          {!!s && c?.units !== s && <Tooltip title={modeMeta.tip}><Button size="small" onClick={() => setUnits(r, s)}>{modeMeta.short}</Button></Tooltip>}
                          {c && <Button size="small" type="text" icon={<CloseOutlined />} aria-label={tr("ล้างจำนวนสั่ง")} onClick={() => setUnits(r, null)} />}
                        </Space>
                        <Tooltip title={tr("(สต๊อกที่มี + จำนวนสั่ง) ÷ ขายเฉลี่ย/เดือน")}>
                          <span style={{ ...small, color: !c || m === null ? "#8c8c8c" : m < r.coverMonths ? "#cf1322" : m > 6 ? "#ad6800" : "#237804" }}>
                            {m === null ? tr("ไม่มียอดขาย 6 เดือน") : c ? tr("สั่งแล้วใช้ได้ {0} เดือน", m) : tr("ตอนนี้ใช้ได้ {0} เดือน", m)}{m !== null && r.onOrder > 0 && <span style={{ color: "#1677ff" }}> · {tr("รวมค้างรับ {0}", monthsOfSupply(r, c?.units || 0, r.onOrder))}</span>}
                          </span>
                        </Tooltip>
                        {c && !c.price && <a style={{ ...small, color: "#cf1322" }} onClick={() => setCreating(true)}>{tr("ยังไม่มีราคา — กดใส่ราคา")}</a>}
                        {c && c.price > 0 && <span style={small}>{tr("รวม {0}", money(c.units * (c.price || 0)))}{c.supplier && <Tag color="blue" style={{ marginLeft: 4 }}>{c.supplier.name}</Tag>}</span>}
                        {c && reasonInput(c)}
                      </Space>
                    );
                  }),
                }]
              : []),
            {
              title: "",
              width: 40,
              ...cell((r) => can("product_setting.manage") && <Tooltip title={tr("ตั้งค่าผู้ขาย/แผนก/หน่วยซื้อ")}><Button type="text" size="small" icon={<SettingOutlined />} onClick={() => setSetting({ ...r, name: nameOf(r) })} /></Tooltip>),
            },
          ]}
        />
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
          <Typography.Text type="secondary" style={{ ...small, maxWidth: 820 }}>{tr("ตัวเลขสต๊อก/ขายเป็นหน่วยย่อย จำนวนสั่งเป็นหน่วยซื้อ · แนะนำ = ให้สต๊อกที่มี + ที่สั่ง พอขายตามเดือนที่ตั้ง (ไม่หักค้างรับ) · แก้จำนวนต่างจากแนะนำต้องใส่เหตุผล (ติดไปกับบรรทัด PO) · ระบบเลือกดีลให้อัตโนมัติตอนสร้าง PO")}</Typography.Text>
          <Pagination size="small" current={page} pageSize={PAGE} total={list.data?.total || 0} showSizeChanger={false} onChange={setPage} hideOnSinglePage />
        </div>
      </PageCard>

      {canOrder && items.length > 0 && (
        <div style={{ position: "sticky", bottom: 0, zIndex: 20, background: "#fff", border: "1px solid #00a191", borderRadius: 8, padding: "12px 16px", boxShadow: "0 -4px 16px rgba(0,0,0,.08)" }}>
          <Row justify="space-between" align="middle" gutter={[12, 8]}>
            <Col flex="1 1 420px">
              <b>{tr("เตรียมสั่ง {0} รายการ → PO {1} ใบ", items.length, poGroups.length)}</b>
              <div style={{ maxHeight: 48, overflow: "auto" }}>{poGroups.slice(0, 12).map((g) => <Tag key={g.key} style={{ marginTop: 4 }}>{tr("{0}: {1} รายการ", g.label, g.items.length)}</Tag>)}{poGroups.length > 12 && "…"}</div>
            </Col>
            <Col>
              <Space wrap>
                <b style={{ fontSize: 18 }}>{money(total + vat)}</b>
                <Popconfirm title={tr("ล้างจำนวนที่กรอกทั้งหมด?")} okText={tr("ล้าง")} cancelText={tr("ไม่")} onConfirm={() => setCart({})}><Button icon={<ClearOutlined />}>{tr("ล้าง")}</Button></Popconfirm>
                <Button type="primary" icon={<ShoppingCartOutlined />} onClick={() => setCreating(true)}>{tr("ไปหน้าสร้าง PO")}</Button>
              </Space>
            </Col>
          </Row>
        </div>
      )}

      <CreateDrawer open={creating} groups={poGroups} mode={mode} config={config} nameOf={nameOf} onUnits={(r, u) => setUnits(r, u)} onPrice={(id, price) => patch(id, { price })} onAdd={addProduct} reasonInput={reasonInput} footer={poFooter} onClose={() => setCreating(false)} />
      <OpenPosModal row={openPosOf && (rows.find((r) => r.proId === openPosOf.proId) || { ...openPosOf, openPos: [] })} name={openPosOf ? nameOf(openPosOf) : ""} onClose={() => setOpenPosOf(null)} onChanged={list.reload} />
      <ConfigModal open={configOpen} config={config} onClose={() => setConfigOpen(false)} onSaved={() => { setConfigOpen(false); list.reload(); refreshCart(); }} />
      <SettingModal row={setting} onClose={() => setSetting(null)} onSaved={() => { setSetting(null); setDetail(null); list.reload(); refreshCart(); }} />
      {detail && (
        <ProductDrawer
          row={detail}
          name={nameOf(detail)}
          mode={mode}
          config={config}
          qtyValue={cart[detail.proId]?.units}
          canOrder={canOrder}
          canSetting={can("product_setting.manage")}
          onQty={(u, s) => setUnits(detail, u, s)}
          onSetting={() => setSetting({ ...detail, name: nameOf(detail) })}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
