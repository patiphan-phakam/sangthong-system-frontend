"use client";
// หน้าขายหน้าร้าน (POS) — service sales; สินค้า/ราคา/ลูกค้าจาก master-data; ชำระแล้วตัดสต๊อกที่ inventory (FEFO ตามค่าตั้ง)
// ใช้แป้นพิมพ์ล้วนได้: ปุ่มลัดตั้งได้รายคน (app/lib/pif/pos-keys.tsx, F1 = ดู/ตั้ง) · ยิงบาร์โค้ดได้ตลอด · "5*รหัส" = จำนวน 5
// ↑↓ เลือกรายการ → Alt+Q/U/P/L แก้จำนวน/หน่วย/ราคา/ส่วนลด → Enter กลับช่องค้น · หน้าต่างเลือกหน่วย/บิลที่พัก กดเลข 1–9
import dayjs from "dayjs";
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, FileTextOutlined, LockOutlined, UnlockOutlined, DesktopOutlined, EllipsisOutlined, SafetyOutlined, SwapOutlined, GiftOutlined, MedicineBoxOutlined, PauseCircleOutlined, PlusOutlined, PrinterOutlined, RollbackOutlined, SettingOutlined, ThunderboltOutlined, UnorderedListOutlined, UserAddOutlined, UserOutlined, WalletOutlined, WarningOutlined, HistoryOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Badge, Button, Card, Col, Descriptions, Drawer, Dropdown, Empty, Form, Input, InputNumber, List, Modal, QRCode, Row, Select, Space, Table, Tabs, Tag, Tooltip, Typography, message, notification, Segmented } from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import coreAxios from "@/app/lib/axios/axios";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { UI } from "@/config/theme";
import { baht, useTerminalId, VAT_MODE } from "@/app/lib/pif/pos";
import { chordOf, isSoft, KeymapEditor, KeymapSheet, matchAction, niceChord, useKeymap } from "@/app/lib/pif/pos-keys";
import { HealthDrawer, MemberSignup, PointsDrawer, pts } from "@/app/lib/pif/pos-member";
import { TaxInvoiceModal } from "@/app/lib/pif/pos-tax";
import { openReturnPrint, ReturnFromPos } from "@/app/lib/pif/pos-return";
import { promptPayPayload } from "@/app/lib/pif/promptpay";
import { ProofPicker } from "@/app/lib/pif/finance-ui";
import { CreditPanel, CreditState } from "@/app/lib/pif/pos-credit";
import { DeliveryNoteModal, openDeliveryNote } from "@/app/lib/pif/pos-delivery";
import CustomerHistory from "@/app/lib/pif/pos-history";
import { ControlForm, controlMissing, DrugSetPicker, LEGAL_CLASS_TAG, openLabels, useCustomerDisplay } from "@/app/lib/pif/pos-pharmacy";

interface Unit { id: string; name: string; factor: number }
interface Line { key: string; productId: string; name: string; code: string; stockProId?: string; units: Unit[]; productUnitId: string; qty: number; unitPrice?: number | null; discountPerUnit: number; lotNo?: string | null; expDate?: string | null; labelUsage?: string | null; free?: boolean; freeReason?: string | null }
interface Bill { key: string; belowCostTicket?: { ticket: string; by: string; expiresAt: string } | null; saleId?: string; heldLabel?: string; customer?: { id: string; code: string; name: string; legacyCode?: string | null } | null; priceLevel?: string | null; vatMode?: string | null; billDiscount: number; redeemPoints?: number; lines: Line[]; promoChoice?: string[] | null; promoRemoved?: { promotionId: string; proId: string; name: string; reason: string }[]; deliveryMethod?: string | null }

let seq = 0;
const newKey = () => `k${Date.now()}${seq++}`;
const emptyBill = (): Bill => ({ key: newKey(), billDiscount: 0, lines: [] });
const unitsOf = (units: any[]): Unit[] =>
  (units || [])
    .filter((u) => u.status !== "inactive" && u.canSell !== false)
    .map((u) => ({ id: u.id, name: u.label || u.name || u.uom?.nameTh || u.uomName || "", factor: Number(u.factorToBase) }))
    .sort((a, b) => a.factor - b.factor);

export default function PosPage() {
  const api = usePif();
  const router = useRouter();
  const { can, username } = usePerms("sales");
  const [terminalId, setTerminalId] = useTerminalId();
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup", { params: { terminalId: terminalId || undefined } }) : null), [api, terminalId]);
  const terminal = setup.data?.terminals.find((t: any) => t.id === terminalId);
  const eff = setup.data?.effective || {};
  // การจัดส่ง: บิลใหม่ใช้ตัวแรกของรายการ (ค่าเริ่ม "ซื้อหน้าร้าน") · ล้าง = ไม่ระบุ (null)
  // การจัดส่งเริ่มต้น: ตามประเภทการขายของเครื่อง (SRC-0121) → ตัวแรกในรายการ
  const defDelivery: string | null = eff.default_delivery_method ?? (Array.isArray(eff.delivery_methods) ? eff.delivery_methods[0] || null : null);
  const shift = useLoad<any>(() => (api.ready && terminalId ? api.sales.get("/shifts/current", { params: { terminalId } }) : null), [api, terminalId]);
  const levels = useLoad<any>(() => (api.ready ? api.master.get("/ref/price-level") : null), [api]);

  const [bills, setBills] = useState<Bill[]>([emptyBill()]);
  const [active, setActive] = useState(bills[0].key);
  const bill = bills.find((b) => b.key === active) || bills[0];
  const cur = bill.key; // บิลที่แสดงอยู่ (กัน active ไม่ตรงกับบิลใด หลัง hot reload)
  const patch = useCallback((p: Partial<Bill> | ((b: Bill) => Partial<Bill>)) => setBills((all) => all.map((b) => (b.key === cur ? { ...b, ...(typeof p === "function" ? p(b) : p) } : b))), [cur]);

  // ---------- ปุ่มลัด / แป้นพิมพ์ ----------
  const methods = useMemo(() => (setup.data?.paymentMethods || []).filter((m: any) => m.active), [setup.data]);
  const km = useKeymap(methods, username);
  const hk = (id: string) => (km.map[id]?.[0] ? niceChord(km.map[id][0]) : "");
  const withKey = (label: string, id: string) => (hk(id) ? `${label} (${hk(id)})` : label);
  const [keysOpen, setKeysOpen] = useState(false);
  const [editKeys, setEditKeys] = useState(false);
  const [sel, setSel] = useState<string | null>(null); // รายการที่เลือก (ด้วย ↑↓)
  // รูปแบบบรรทัดของผู้ใช้ (SRC-0121): product = 1 สินค้า 1 บรรทัด (ค่าเริ่ม) · unit = แยกบรรทัดต่อหน่วย — เก็บที่ sales GET/PUT /keymap/line-layout
  const [layout, setLayout] = useState<"product" | "unit">("product");
  useEffect(() => {
    if (!api.ready) return;
    api.sales.get("/keymap/line-layout").then((r: any) => setLayout(r.data?.layout === "unit" ? "unit" : "product")).catch(() => null);
  }, [api]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveLayout = (v: "product" | "unit") => {
    setLayout(v);
    api.sales.put("/keymap/line-layout", { layout: v }).catch(() => message.warning(tr("จำรูปแบบบรรทัดไม่สำเร็จ — ใช้ได้เฉพาะครั้งนี้")));
    backToSearch();
  };
  const selLine = bill.lines.find((l) => l.key === sel) || bill.lines[bill.lines.length - 1];
  const focusEl = (id: string) => setTimeout(() => { const el = document.getElementById(id) as HTMLInputElement | null; el?.focus(); el?.select?.(); }, 0);
  const backToSearch = () => setTimeout(() => searchRef.current?.focus(), 0);
  const [lastSaleId, setLastSaleId] = useState<string | null>(null);
  const [returnOpen, setReturnOpen] = useState(false);

  // ---------- คำนวณราคา/ยอด (หน่วงเล็กน้อยหลังแก้) ----------
  const [quote, setQuote] = useState<any>(null);
  const [quoting, setQuoting] = useState(false);
  const body = useMemo(
    () => ({
      terminalId,
      customerId: bill.customer?.id || null,
      priceLevel: bill.priceLevel || null,
      vatMode: bill.vatMode || null,
      billDiscount: bill.billDiscount || 0,
      redeemPoints: bill.redeemPoints || 0,
      promoChoice: bill.promoChoice || null,
      promoRemoved: (bill.promoRemoved || []).map(({ promotionId, proId, reason }) => ({ promotionId, proId, reason })),
      deliveryMethod: bill.deliveryMethod === undefined ? defDelivery : bill.deliveryMethod,
      belowCostTicket: bill.belowCostTicket?.ticket || undefined, // ปลดล็อกราคาต่ำกว่าทุน (checkout/ใบส่งสินค้า)
      lines: bill.lines.map((l) => ({ productUnitId: l.productUnitId, qty: l.qty, unitPrice: l.unitPrice ?? null, discountPerUnit: l.discountPerUnit || 0, lotNo: l.lotNo || null, expDate: l.expDate || null, labelUsage: l.labelUsage ?? null, free: !!l.free, freeReason: l.freeReason ?? null })),
    }),
    [bill, terminalId, defDelivery]
  );
  useEffect(() => {
    if (!api.ready || !terminalId) return;
    let stop = false;
    const t = setTimeout(async () => {
      setQuoting(true);
      const r = await api.sales.post("/sales/quote", body).catch((e) => ({ data: { error: e?.response?.data?.message || e.message } }));
      if (!stop) {
        setQuote(r.data);
        setQuoting(false);
      }
    }, 250);
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [api, body, terminalId]);
  // บรรทัดที่หน้าบ้านส่งไปอยู่ก่อน ของแถมตามโปรที่ระบบใส่ให้ต่อท้าย (autoApplied)
  const qMine = (quote?.lines || []).filter((l: any) => !l.autoApplied);
  const qLine = (i: number) => (qMine.length === bill.lines.length ? qMine[i] : null);
  const autoLines: any[] = qMine.length === bill.lines.length ? (quote?.lines || []).filter((l: any) => l.autoApplied) : [];
  const P = quote?.promo;
  // Pop up โปรของสินค้าที่เพิ่งคีย์ (SRC-0101 P3): โปรที่เพิ่งเริ่มนับในบิลนี้ แจ้งครั้งเดียวต่อบิล — ไม่ขวางการขาย
  const promoSeen = useRef<{ bill: string; ids: Set<string> }>({ bill: "", ids: new Set() });
  useEffect(() => {
    if (promoSeen.current.bill !== bill.key) promoSeen.current = { bill: bill.key, ids: new Set() };
    for (const r of P?.results || []) {
      if (promoSeen.current.ids.has(r.id)) continue;
      promoSeen.current.ids.add(r.id);
      notification.open({
        key: `promo-${bill.key}-${r.id}`, placement: "topRight", duration: 6, icon: <GiftOutlined style={{ color: "#c41d7f" }} />,
        message: tr("สินค้านี้มีโปร: {0}", `${r.no || ""} ${r.name}`.trim()),
        description: r.applied ? tr("ได้ของแถม {0} ชุดแล้ว", r.sets) : r.sets > 0 ? tr("ครบเงื่อนไข — ใช้ได้ทีละโปร กดที่โปรในกรอบของแถมเพื่อเลือก") : tr("ตอนนี้ {0} จาก {1} — ซื้อเพิ่มอีก {2} ถึงโปร", r.progress, r.threshold, Math.max(0, Math.round((r.threshold - r.progress) * 1000) / 1000)),
      });
    }
  }, [P?.results, bill.key]); // eslint-disable-line react-hooks/exhaustive-deps
  // ---------- โปรของแถม (spec sales-promo 4B) ----------
  const [promoDrop, setPromoDrop] = useState<{ promotionId: string; proId: string; name: string; value: string } | null>(null);
  const promoName = (id: string) => P?.results?.find((r: any) => r.id === id)?.name || P?.applied?.find((r: any) => r.id === id)?.name || "";
  const pickPromo = (id: string) => {
    // เลือกโปรนี้ก่อน (โปรอื่นที่ใช้สินค้าซ้อนกันจะหลุด)
    const rest = (P?.applied || []).map((a: any) => a.id).filter((x: string) => x !== id);
    patch({ promoChoice: [id, ...rest] });
  };
  const saveDrop = () => {
    if (!promoDrop) return;
    if (!promoDrop.value.trim()) return message.warning(tr("ใส่เหตุผลที่เอาของแถมออก"));
    patch((b) => ({ promoRemoved: [...(b.promoRemoved || []), { promotionId: promoDrop.promotionId, proId: promoDrop.proId, name: promoDrop.name, reason: promoDrop.value.trim() }] }));
    setPromoDrop(null);
  };
  const totals = quote?.totals;
  const hasError = !!quote?.error || !!quote?.loyalty?.redeem?.error || (quote?.lines || []).some((l: any) => l.errors?.length);
  const L = quote?.loyalty;
  const H = quote?.health;
  // ---------- สมาชิก ----------
  const [signupOpen, setSignupOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [pointsOpen, setPointsOpen] = useState(false);
  const [custText, setCustText] = useState("");
  const setCustomer = (c: { id: string; code: string; name: string; legacyCode?: string | null } | null) => patch({ customer: c, redeemPoints: 0 });
  // ประเภทลูกค้า + ระดับราคา (SRC-0101 P4) จากข้อมูลหลัก
  const custInfo = useLoad<any>(() => (api.ready && bill.customer?.id ? api.master.get(`/customers/${bill.customer.id}`) : null), [api, bill.customer?.id]);
  const requote = () => patch((b) => ({ lines: [...b.lines] })); // คำนวณใหม่ (หลังแก้ข้อมูลสุขภาพ/แต้ม)
  // ---------- ร้านยา ----------
  const [setOpen, setSetOpen] = useState(false);
  const [taxFor, setTaxFor] = useState<any>(null); // บิลที่จะออกใบกำกับภาษีเต็มรูป
  const [ctl, setCtl] = useState<any>({}); // ข้อมูลยาควบคุมของบิล (กรอกตอนชำระ)
  const [labelEdit, setLabelEdit] = useState<{ key: string; name: string; value: string } | null>(null);
  // ของแถมนอกโปร: ต้องมีสิทธิ์ pos.free_gift + เหตุผล (spec sales-promo 4B)
  const [freeEdit, setFreeEdit] = useState<{ key: string; name: string; value: string } | null>(null);
  const toggleFree = (l: Line, q: any) => {
    if (l.free) {
      if (q?.saleMode === "freebie_only") return message.info(tr("สินค้านี้เป็นของแถมเท่านั้น — ขายปกติไม่ได้"));
      return setLine(l.key, { free: false, freeReason: null });
    }
    if (!can("pos.free_gift")) return message.warning(tr("ไม่มีสิทธิ์ให้ของแถมนอกโปร (pos.free_gift)"));
    setFreeEdit({ key: l.key, name: l.name, value: l.freeReason || "" });
  };
  const saveFree = () => {
    if (!freeEdit) return;
    if (!freeEdit.value.trim()) return message.warning(tr("ใส่เหตุผลที่แถม"));
    setLine(freeEdit.key, { free: true, freeReason: freeEdit.value.trim(), unitPrice: null, discountPerUnit: 0 });
    setFreeEdit(null);
    backToSearch();
  };
  const display = useCustomerDisplay(terminalId);
  const drugLines = () => bill.lines.map((l, i) => ({ l, q: qLine(i) })).filter((x) => x.q?.drug);
  const printBillLabels = () => {
    const items = drugLines().map(({ l, q }) => ({ name: l.name, strength: q.drug.strength, qty: l.qty, unitName: q.unitName, usage: q.labelUsage, indication: q.drug.indication, caution: q.drug.caution, storage: q.drug.storageCondition, lotNo: l.lotNo, expDate: l.expDate }));
    if (!items.length) return message.info(tr("บิลนี้ไม่มีรายการที่เป็นยา"));
    openLabels({ shop: setup.data?.branches?.[0]?.legalName || setup.data?.branches?.[0]?.name || "", customerName: bill.customer?.name || null, items });
  };
  const editLabel = (l?: Line) => {
    const i = l ? bill.lines.indexOf(l) : -1;
    const q = i >= 0 ? qLine(i) : null;
    if (!l || !q?.drug) return message.info(tr("เลือกรายการที่เป็นยาก่อน (↑↓)"));
    setLabelEdit({ key: l.key, name: l.name, value: q.labelUsage || "" });
  };
  // ชุดยา: ใส่ทุกรายการ (โหลดหน่วยของสินค้าให้เปลี่ยนหน่วยได้)
  const addSet = async (s: any) => {
    setSetOpen(false);
    const ps = await Promise.all(Array.from(new Set(s.items.map((x: any) => x.productId))).map((id) => api.master.get(`/products/${id}`).then((r) => r.data).catch(() => null)));
    const lines: Line[] = s.items.map((x: any) => {
      const p = ps.find((y) => y?.id === x.productId);
      return { key: newKey(), productId: x.productId, name: p?.nameTh || x.name, code: x.productCode, units: p ? unitsOf(p.units) : [{ id: x.productUnitId, name: x.unitName, factor: 1 }], productUnitId: x.productUnitId, qty: Number(x.qty), discountPerUnit: 0, labelUsage: x.labelUsage || null };
    });
    patch((b) => ({ lines: [...b.lines, ...lines] }));
    setSel(lines[lines.length - 1]?.key || null);
    message.success(tr("ใส่ชุดยา {0} ({1} รายการ)", s.name, lines.length));
    backToSearch();
  };
  // จอลูกค้า: ส่งรายการ/ยอดทุกครั้งที่คำนวณใหม่ (+ QR พร้อมเพย์ตอนรับชำระ — คำนวณด้านล่างหลังประกาศ pays)
  const [displayQr, setDisplayQr] = useState<{ payload: string; amount: number } | null>(null);
  useEffect(() => {
    if (!eff.customer_display) return;
    display.post({
      qr: displayQr,
      shop: setup.data?.branches?.[0]?.name, customer: bill.customer?.name || null, points: quote?.loyalty?.eligible ? quote.loyalty.balance : null,
      lines: bill.lines.map((l, i) => ({ name: l.name, qty: l.qty, unit: qLine(i)?.unitName || "", price: (qLine(i)?.unitPrice ?? 0) - (l.discountPerUnit || 0), total: qLine(i)?.lineTotal ?? 0 })).concat(autoLines.map((l: any) => ({ name: `${l.name} (แถม)`, qty: l.qty, unit: l.unitName || "", price: 0, total: 0 }))),
      total: totals?.total || 0, discount: (quote?.manualDiscount || 0) + (quote?.promoDiscount || 0) + (quote?.loyalty?.redeem?.discount || 0),
    });
  }, [quote, eff.customer_display, displayQr]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- เพิ่มสินค้า ----------
  const searchRef = useRef<any>(null);
  const [term, setTerm] = useState("");
  const [options, setOptions] = useState<any[]>([]);
  const [picking, setPicking] = useState<any>(null); // สินค้าที่ต้องเลือกหน่วย
  // สต๊อกของบรรทัดในบิล — โหลดเมื่อมีสินค้าใหม่ในบิล
  const lineIds = bill.lines.map((l) => l.stockProId || l.code).join(",");
  useEffect(() => { if (lineIds) loadStock(lineIds.split(",").filter((x) => stock[x] === undefined)); }, [lineIds]); // eslint-disable-line react-hooks/exhaustive-deps
  // ปลดล็อกราคาต่ำกว่าทุน: ผู้มีสิทธิ์ใส่ชื่อผู้ใช้/รหัสผ่านที่เครื่อง → ได้ ticket 10 นาทีผูกกับบิลนี้ (token ของผู้ปลดล็อกไม่เก็บ)
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlockForm] = Form.useForm();
  const [unlocking, setUnlocking] = useState(false);
  const doUnlock = async () => {
    const v = await unlockForm.validateFields().catch(() => null);
    if (!v) return;
    setUnlocking(true);
    try {
      const login = await coreAxios.post("/api/auth/login", { username: v.username, password: v.password });
      const tok = login.data?.accessToken;
      if (!tok) throw new Error(tr("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"));
      const r = await api.sales.post("/below-cost/unlock", {}, { headers: { Authorization: `Bearer ${tok}` } });
      patch({ belowCostTicket: r.data });
      message.success(tr("ปลดล็อกแล้วโดย {0} (ใช้ได้ 10 นาที)", r.data.by));
      setUnlockOpen(false);
      unlockForm.resetFields();
    } catch (e: any) {
      message.error(e?.response?.data?.message || e?.message || tr("ปลดล็อกไม่สำเร็จ"));
    } finally {
      setUnlocking(false);
    }
  };
  const [multiQty, setMultiQty] = useState<Record<string, number | null>>({}); // คีย์หลายหน่วยพร้อมกัน เช่น 1 กล่อง + 1 แผง (SRC-0120)
  useEffect(() => {
    setMultiQty({});
    if (picking?.product) loadStock([picking.product.coreProId || picking.product.code]);
    if (picking?.list) loadStock(picking.list.map((p: any) => p.coreProId || p.code));
  }, [picking]); // eslint-disable-line react-hooks/exhaustive-deps
  const addMulti = () => {
    const rows = (picking?.units || []).filter((u: Unit) => Number(multiQty[u.id]) > 0);
    if (!rows.length) return message.warning(tr("ใส่จำนวนอย่างน้อย 1 หน่วย"));
    rows.forEach((u: Unit, i: number) => addLine(picking.product, picking.units, u.id, Number(multiQty[u.id]), null, i === rows.length - 1 ? "search" : "search"));
    setPicking(null);
  };
  // ช่องที่ต้องโฟกัสหลังหน้าต่างเลือกหน่วยปิด — Modal คืนโฟกัสเองหลังปิด (อนิเมชัน) จึงทับ focusEl ถ้าไม่รอ afterClose
  const pendingFocus = useRef<string | null>(null);
  // next: 'qty' = ค้นด้วยชื่อ → ไปช่องจำนวนต่อ (Enter → ราคา → Enter → ส่วนลด → Enter → ช่องค้น — SRC-0115) · 'search' = ยิงบาร์โค้ด กลับช่องค้นเลย (ยิงซ้ำ = บวกจำนวน)
  // สต๊อกขายได้ (หน่วยฐาน) ต่อ stockProId — แสดงในรายการค้น/หน้าต่างเลือกหน่วย/บรรทัด (SRC-0120) · ดึงไม่ได้ = ไม่แสดง
  const [stock, setStock] = useState<Record<string, number>>({});
  const loadStock = useCallback((ids: string[]) => {
    const need = Array.from(new Set(ids.filter(Boolean)));
    if (!need.length || !api.ready) return;
    api.sales.post("/stock", { proIds: need }).then((r: any) => setStock((m) => ({ ...m, ...(r.data?.stock || {}) }))).catch(() => null);
  }, [api]);
  const stockText = (proId: string | undefined, units: Unit[]) => {
    if (!proId || stock[proId] === undefined) return null;
    const base = Number(stock[proId]);
    const sorted = [...units].sort((a, b) => b.factor - a.factor);
    const big = sorted.find((u) => u.factor > 1 && Math.abs(base) >= u.factor);
    const baseName = units.find((u) => u.factor === 1)?.name || "";
    return big ? `${Math.floor(base / big.factor)} ${big.name} (${base} ${baseName})` : `${base} ${baseName}`;
  };
  const StockTag = ({ proId, units, big }: { proId?: string; units: Unit[]; big?: boolean }) => {
    const t = stockText(proId, units);
    if (t === null) return null;
    const n = Number(stock[proId!]);
    return <Tag color={n <= 0 ? "red" : "green"} style={{ marginLeft: big ? 0 : 6, fontSize: big ? 14 : undefined }}>{tr("คงเหลือ")} {t}</Tag>;
  };
  const addLine = (p: any, units: Unit[], unitId: string, qty: number, lot?: { lotNo?: string; exp?: string } | null, next: "qty" | "search" = "qty") => {
    if (!units.length) return message.warning(tr("สินค้านี้ไม่มีหน่วยที่เปิดขาย"));
    const key = newKey();
    patch((b) => {
      const free = p.saleMode === "freebie_only"; // สินค้าของแถมเท่านั้น → ใส่เป็นของแถม
      const same = b.lines.find((l) => l.productUnitId === unitId && (l.lotNo || null) === (lot?.lotNo || null) && l.unitPrice == null && !l.discountPerUnit && !!l.free === free);
      if (same) {
        setSel(same.key);
        if (next === "qty") { pendingFocus.current = `pl-${same.key}-qty`; focusEl(pendingFocus.current); }
        return { lines: b.lines.map((l) => (l === same ? { ...l, qty: l.qty + qty } : l)) };
      }
      setSel(key);
      if (next === "qty") { pendingFocus.current = `pl-${key}-qty`; focusEl(pendingFocus.current); }
      return { lines: [...b.lines, { key, productId: p.id, name: p.nameTh, code: p.code, stockProId: p.coreProId || p.code, units, productUnitId: unitId, qty, discountPerUnit: 0, lotNo: lot?.lotNo || null, expDate: lot?.exp || null, ...(free ? { free: true, freeReason: null } : {}) }] };
    });
    if (next === "search") backToSearch();
  };
  // ราคาทุกระดับของหน่วยนั้น (ราคา 1/2/3/4/6/7 …) ให้เลือกในช่องราคา — โหลดครั้งแรกที่โฟกัสบรรทัด
  const priceCache = useRef(new Map<string, any[]>());
  const [draftPrice, setDraftPrice] = useState<Record<string, string>>({}); // ข้อความที่กำลังพิมพ์ในช่องราคา (เช่น "12.")
  const [priceTick, setPriceTick] = useState(0);
  const loadPrices = (productId: string) => {
    if (priceCache.current.has(productId)) return;
    priceCache.current.set(productId, []);
    api.master.get(`/products/${productId}`).then((r: any) => { priceCache.current.set(productId, r.data?.prices || []); setPriceTick((x) => x + 1); }).catch(() => priceCache.current.delete(productId));
  };
  // ราคาครั้งก่อนของลูกค้า (VAL-0027 Q-0404): บิลล่าสุดในระบบใหม่ → ราคาที่ยกมาจาก MemberSoft — โชว์คู่ราคาระดับ ไม่ใช้เป็นค่าเริ่ม
  const [lastPrices, setLastPrices] = useState<Record<string, { price: number; unitName: string; factor: number; at: string | null; source: string; docNo?: string | null }>>({});
  const lpKey = bill.customer?.id ? `${bill.customer.id}|${Array.from(new Set(bill.lines.map((l) => l.productId))).sort().join(",")}` : "";
  useEffect(() => {
    if (!lpKey || !api.ready) { setLastPrices({}); return; }
    const [customerId, ids] = lpKey.split("|");
    let stop = false;
    const t = setTimeout(() => {
      api.sales.post("/sales/last-prices", { customerId, productIds: ids.split(",").filter(Boolean) })
        .then((r: any) => { if (!stop) setLastPrices(r.data?.prices || {}); })
        .catch(() => null);
    }, 300);
    return () => { stop = true; clearTimeout(t); };
  }, [lpKey, api]); // eslint-disable-line react-hooks/exhaustive-deps
  // ราคาครั้งก่อนแปลงเป็นหน่วยของบรรทัด (ขายครั้งก่อนคนละหน่วย = คิดจากตัวคูณ)
  const lastFor = (l: Line) => {
    const x = lastPrices[l.productId];
    const f = l.units.find((u) => u.id === l.productUnitId)?.factor;
    if (!x || !f || !(x.factor > 0)) return null;
    const same = Math.abs(x.factor - f) < 1e-9;
    return { ...x, unitPrice: Math.round((same ? x.price : (x.price / x.factor) * f) * 100) / 100, converted: !same };
  };
  const priceOpts = (l: Line) => {
    const last = lastFor(l);
    const levels = (priceCache.current.get(l.productId) || [])
      .filter((x: any) => x.productUnitId === l.productUnitId && Number(x.minQty) <= 1)
      .sort((a: any, b: any) => String(a.priceLevel?.code).localeCompare(String(b.priceLevel?.code), undefined, { numeric: true }))
      .map((x: any) => ({ value: String(Number(x.price)), label: <span>{x.priceLevel?.name || x.priceLevel?.code} · <b>{baht(x.price)}</b></span> }));
    return last ? [{ value: `last:${last.unitPrice}`, label: <span style={{ color: "#1677ff" }}>{tr("ครั้งก่อน")} · <b>{baht(last.unitPrice)}</b></span> }, ...levels] : levels;
  };
  const setLine = (key: string, p: Partial<Line>) => patch((b) => ({ lines: b.lines.map((x) => (x.key === key ? { ...x, ...p } : x)) }));
  const removeLine = (key: string) => {
    const i = bill.lines.findIndex((l) => l.key === key);
    const rest = bill.lines.filter((l) => l.key !== key);
    setSel(rest[Math.min(i, rest.length - 1)]?.key || null);
    patch({ lines: rest });
  };
  const lookup = async (raw: string) => {
    let text = raw.trim();
    if (!text) return;
    let qty = 1;
    const m = text.match(/^(\d+(?:\.\d+)?)\s*\*\s*(.+)$/);
    if (m) {
      qty = Number(m[1]);
      text = m[2].trim();
    }
    setTerm("");
    setOptions([]);
    clearTimeout(suggest.current);
    // บาร์โค้ด (รวม GS1 ที่มีล็อต/วันหมดอายุ)
    const bc = await api.master.get(`/barcodes/${encodeURIComponent(text)}`).then((r) => r.data).catch(() => null);
    if (bc?.found) {
      const units = unitsOf(bc.product.units);
      return addLine(bc.product, units, units.some((u) => u.id === bc.scannedUnitId) ? bc.scannedUnitId : units[0]?.id, qty, bc.gs1 ? { lotNo: bc.gs1.lot, exp: bc.gs1.exp } : null, "search");
    }
    const r = await run(api.master.get("/products", { params: { q: text, take: 20, status: "active" } }));
    const rows = (r as any)?.rows || [];
    if (!rows.length) return message.warning(tr("ไม่พบสินค้า \"{0}\"", text));
    if (rows.length === 1) {
      const units = unitsOf(rows[0].units);
      return units.length === 1 ? addLine(rows[0], units, units[0].id, qty) : setPicking({ product: rows[0], units, qty });
    }
    setPicking({ list: rows, qty });
  };
  const suggest = useRef<any>(null);
  const navRef = useRef(false); // กด ↑↓ เลือกรายการแนะนำอยู่ = Enter เลือกตัวนั้น; ไม่งั้น Enter = ค้น/ยิงตามที่พิมพ์
  const onType = (v: string) => {
    navRef.current = false;
    setTerm(v);
    clearTimeout(suggest.current);
    const t = v.replace(/^\d+(?:\.\d+)?\s*\*\s*/, "").trim();
    if (t.length < 2 || /^\d{6,}$/.test(t)) return setOptions([]);
    suggest.current = setTimeout(async () => {
      const r = await api.master.get("/products", { params: { q: t, take: 12, status: "active" } }).catch(() => null);
      loadStock((r?.data?.rows || []).map((p: any) => p.coreProId || p.code));
      setOptions(
        (r?.data?.rows || []).map((p: any) => ({
          value: p.id,
          product: p,
          label: (
            <div>
              <b>{p.nameTh}</b> <Typography.Text type="secondary">{p.code}</Typography.Text>{p.shelfLocation && <Tag color="blue" style={{ marginLeft: 6 }}>📍 {p.shelfLocation.name}</Tag>}
              <div style={{ fontSize: 12, color: "#888" }}>{unitsOf(p.units).map((u) => u.name).join(" · ")}<StockTag proId={p.coreProId || p.code} units={unitsOf(p.units)} /></div>
            </div>
          ),
        }))
      );
    }, 250);
  };
  const pickProduct = (p: any, qty: number) => {
    const units = unitsOf(p.units);
    if (units.length <= 1) {
      addLine(p, units, units[0]?.id, qty);
      setPicking(null);
    } else setPicking({ product: p, units, qty });
  };

  // ---------- ลูกค้า ----------
  const [custOpts, setCustOpts] = useState<any[]>([]);
  const custTimer = useRef<any>(null);
  const custRef = useRef<any>(null);
  const searchCustomer = (q: string) => {
    clearTimeout(custTimer.current);
    setCustText(q);
    if (q.trim().length < 2) return setCustOpts([]);
    custTimer.current = setTimeout(async () => {
      const r = await api.master.get("/customers", { params: { q: q.trim(), take: 15 } }).catch(() => null);
      // รหัส MemberSoft (legacyCode) แสดงคู่รหัสใหม่ — ร้านคุ้นรหัสเดิม
      setCustOpts((r?.data?.rows || []).map((c: any) => ({ value: c.id, label: <span>{c.code}{c.legacyCode && c.legacyCode !== c.code ? <b style={{ margin: "0 6px", color: UI.primaryDark }}>{c.legacyCode}</b> : " "}{c.displayName}</span>, c })));
    }, 250);
  };

  // ชื่อแท็บบิล: รหัสลูกค้า (รหัส MemberSoft ถ้ามี ไม่งั้นรหัสใหม่) + ชื่อ · ยาวตัดด้วย … + tooltip ข้อความเต็ม
  const billTabLabel = (b: Bill, i: number) => {
    const c = b.customer;
    const code = c ? (b.key === bill.key && custInfo.data?.legacyCode) || c.legacyCode || c.code : "";
    const text = b.heldLabel || (c ? `${code} ${c.name}` : tr("บิล {0}", i + 1));
    const full = text + (b.lines.length ? ` (${b.lines.length})` : "");
    return (
      <Tooltip title={full} mouseEnterDelay={0.4}>
        <span style={{ display: "inline-block", maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "bottom" }}>
          {c && !b.heldLabel ? <><b>{code}</b> {c.name}</> : text}{b.lines.length ? ` (${b.lines.length})` : ""}
        </span>
      </Tooltip>
    );
  };

  // ---------- พักบิล / บิลที่พัก ----------
  const [heldOpen, setHeldOpen] = useState(false);
  const held = useLoad<any[]>(() => (api.ready && terminalId ? api.sales.get("/sales/held", { params: { terminalId } }) : null), [api, terminalId]);
  const resetActive = () => {
    setBills((all) => {
      const rest = all.filter((b) => b.key !== cur);
      const next = rest.length ? rest : [emptyBill()];
      setActive(next[next.length - 1].key);
      return next;
    });
  };
  const holdBill = async () => {
    if (!bill.lines.length) return message.info(tr("บิลว่าง"));
    let label = bill.heldLabel || bill.customer?.name || "";
    Modal.confirm({
      title: tr("พักบิล"),
      content: <Input autoFocus defaultValue={label} placeholder={tr("ชื่อเรียก เช่น ชื่อลูกค้า / โต๊ะ")} onChange={(e) => (label = e.target.value)} />,
      okText: tr("พักบิล"),
      onOk: async () => {
        const r = await run(api.sales.post("/sales/hold", { ...body, saleId: bill.saleId, heldLabel: label || null, customerCode: bill.customer?.code, customerName: bill.customer?.name }), tr("พักบิลแล้ว"));
        if (r) {
          resetActive();
          held.reload();
        }
      },
    });
  };
  const recall = (s: any) => {
    const b: Bill = {
      key: newKey(),
      saleId: s.id,
      heldLabel: s.heldLabel,
      customer: s.customerId ? { id: s.customerId, code: s.customerCode, name: s.customerName } : null,
      priceLevel: s.priceLevel,
      vatMode: s.vatMode,
      billDiscount: Number(s.billDiscount) || 0,
      deliveryMethod: s.deliveryMethod || null,
      lines: s.lines.filter((l: any) => !l.autoApplied).map((l: any) => ({ // ของแถมตามโปร ระบบคิดใหม่เอง
        key: newKey(), productId: l.productId, name: l.name, code: l.productCode, units: [{ id: l.unitId, name: l.unitName, factor: Number(l.factorToBase) }], productUnitId: l.unitId, qty: Number(l.qty),
        unitPrice: l.priceSource === "MANUAL" ? Number(l.unitPrice) : null, discountPerUnit: Number(l.discountPerUnit) || 0, lotNo: l.lotNo, expDate: l.expDate ? String(l.expDate).slice(0, 10) : null, labelUsage: l.labelUsage ?? null,
        free: l.lineType === "free_gift", freeReason: l.freeReason ?? null,
      })),
    };
    // โหลดหน่วยทั้งหมดของสินค้ากลับมาให้เปลี่ยนหน่วยได้
    Promise.all(Array.from(new Set(b.lines.map((l) => l.productId))).map((id) => api.master.get(`/products/${id}`).then((r) => r.data).catch(() => null))).then((ps) =>
      setBills((all) => all.map((x) => (x.key === b.key ? { ...x, lines: x.lines.map((l) => { const p = ps.find((y) => y?.id === l.productId); return p ? { ...l, units: unitsOf(p.units) } : l; }) } : x)))
    );
    setBills((all) => [...all.filter((x) => x.lines.length || x.saleId), b]);
    setActive(b.key);
    setHeldOpen(false);
  };
  const dropHeld = async (s: any) => {
    if (await run(api.sales.delete(`/sales/${s.id}`), tr("ลบบิลที่พักแล้ว"))) held.reload();
  };

  // ---------- ชำระ ----------
  const [paying, setPaying] = useState(false);
  const [pays, setPays] = useState<{ method: string; amount: number | null; ref?: string }[]>([]);
  const [seller, setSeller] = useState<string>("");
  const [slips, setSlips] = useState<File[]>([]); // รูปสลิปโอน (ไม่บังคับ — SRC-0101 P8) ส่งหลังรับชำระ
  const [done, setDone] = useState<any>(null);
  // ใบส่งสินค้าขายส่ง (VAL-0025): เฉพาะลูกค้าเครดิต · ชนิด VAT เริ่มตามค่าของลูกค้า (เครดิต > ใบส่งสินค้ามี VAT)
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [histOpen, setHistOpen] = useState(false); // ประวัติซื้อของลูกค้า (SRC-0121)
  const canDeliver = custInfo.data?.credit?.paymentTerm === "credit";
  // ประเภทการขายที่เอกสารเริ่มต้นเป็นใบส่งสินค้า (ขายส่ง) → ปุ่มหลัก/ปุ่มลัด "ชำระ" = บันทึกใบส่งสินค้า เมื่อเลือกลูกค้าเครดิตแล้ว
  const deliveryFirst = eff.default_doc_kind === "delivery";
  const canPay = eff.allow_payment !== false; // ค่าตั้ง "แสดงปุ่มชำระเงิน" — ปิด = เครื่องขายส่ง บันทึกได้แค่ใบส่งสินค้า
  const openDelivery = () => {
    if (!bill.lines.length) return message.info(tr("บิลว่าง"));
    if (hasError) return message.error(tr("มีรายการที่ยังขายไม่ได้ — ดูช่องเตือนสีแดง"));
    const cur = bill.vatMode || eff.vat_mode;
    patch({ vatMode: custInfo.data?.credit?.deliveryVat === false ? "none" : cur && cur !== "none" ? cur : "inclusive" });
    setSeller(username || "");
    setDeliveryOpen(true);
  };
  const methodOf = (code: string) => methods.find((m: any) => m.code === code);
  const openPay = (split = false) => {
    if (!canPay) return message.info(tr("เครื่องนี้ปิดการรับชำระเงิน — บันทึกเป็นใบส่งสินค้า"));
    if (!bill.lines.length) return message.info(tr("บิลว่าง"));
    if (hasError) return message.error(tr("มีรายการที่ยังขายไม่ได้ — ดูช่องเตือนสีแดง"));
    if (!totals) return;
    if (H?.allergyLines > 0) {
      Modal.confirm({
        title: tr("ลูกค้ามีประวัติแพ้ยา — {0} รายการในบิลอาจเกี่ยวข้อง", H.allergyLines),
        content: tr("ให้เภสัชกรตรวจก่อนขาย ยืนยันขายต่อ?"), okText: tr("ตรวจแล้ว ขายต่อ"), okButtonProps: { danger: true }, autoFocusButton: "cancel",
        onOk: () => startPay(split), onCancel: backToSearch,
      });
      return;
    }
    startPay(split);
  };
  const startPay = (split: boolean) => {
    if (!totals) return;
    setCtl({});
    setPays(split ? [{ method: "CASH", amount: null }, { method: "TRANSFER", amount: null }] : [{ method: "CASH", amount: quote?.cashPayable ?? totals.total }]);
    setSeller(username || "");
    setSlips([]);
    setPaying(true);
  };
  const received = pays.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  // QR พร้อมเพย์: แถวช่องทางแบบ qr ที่มียอด + ร้านตั้งพร้อมเพย์ไว้ → payload ตามยอดแถวแรก
  const qrRow = paying && eff.promptpay_id ? pays.find((p) => methodOf(p.method)?.kind === "qr" && Number(p.amount) > 0) : undefined;
  const qrPayload = qrRow ? promptPayPayload(eff.promptpay_id, Number(qrRow.amount)) : null;
  useEffect(() => {
    setDisplayQr(qrPayload ? { payload: qrPayload, amount: Number(qrRow!.amount) } : null);
  }, [qrPayload]); // eslint-disable-line react-hooks/exhaustive-deps
  // ปัดเศษเงินสด (ค่าตั้ง cash_rounding): จ่ายเงินสดล้วน = รับตามยอดที่ปัด, มีช่องทางอื่น = ยอดเต็ม
  const allCash = pays.length > 0 && pays.every((p) => methodOf(p.method)?.kind === "cash");
  const payable = allCash && quote?.cashPayable !== undefined ? quote.cashPayable : totals?.total || 0;
  const rounding = Math.round((payable - (totals?.total || 0)) * 100) / 100;
  const remain = Math.round((payable - received) * 100) / 100;
  // ขายเชื่อ (ช่องทางชนิด credit = ลงบัญชี): ตรวจเครดิตกับลูกหนี้ ผ่าน/อนุมัติแล้วจึงยืนยันได้
  const creditAmt = Math.round(pays.reduce((s, p) => s + (methodOf(p.method)?.kind === "credit" ? Number(p.amount) || 0 : 0), 0) * 100) / 100;
  const [creditSt, setCreditSt] = useState<CreditState>({ ok: false, loading: false });
  const checkout = async () => {
    const r = await run<any>(
      api.sales.post("/sales/checkout", {
        ...body, saleId: bill.saleId, customerCode: bill.customer?.code, customerName: bill.customer?.name, seller: seller || undefined,
        payments: pays.filter((p) => Number(p.amount) > 0).map((p) => ({ method: p.method, amount: Number(p.amount), ref: p.ref || null })),
        control: quote?.control ? ctl : undefined,
      })
    );
    if (!r) return;
    if (slips.length) {
      let ok = 0;
      for (const f of slips) {
        const fd = new FormData();
        fd.append("file", f);
        fd.append("kind", "slip");
        if (await api.sales.post(`/sales/${r.id}/attachments`, fd, { headers: { "Content-Type": "multipart/form-data" } }).then(() => true).catch(() => false)) ok++;
      }
      if (ok < slips.length) message.warning(tr("แนบสลิปได้ {0} จาก {1} ไฟล์ — แนบเพิ่มได้ที่หน้าบิลขาย", ok, slips.length), 8);
    }
    const hadDrugs = drugLines().length > 0;
    if (eff.customer_display) display.post({ shop: setup.data?.branches?.[0]?.name, done: { total: Number(r.total), received: Number(r.received), change: Number(r.change), pointsEarned: Number(r.pointsEarned) || 0 } });
    if (hadDrugs && eff.label_auto) openLabels({ saleId: r.id });
    r.hadDrugs = hadDrugs;
    setPaying(false);
    setLastSaleId(r.id);
    resetActive();
    shift.reload();
    held.reload();
    if (eff.receipt_print === "auto") printReceipt(r.id);
    if (eff.receipt_print !== "off") setDone(r);
    else {
      message.success(tr("ชำระแล้ว {0} · ทอน {1}", r.docNo, baht(r.change)));
      backToSearch();
    }
  };
  // ช่องทางชำระจากปุ่มลัด/ปุ่มบนจอ: แถวเดียวที่ยังไม่กรอกอ้างอิง = เปลี่ยนช่องทาง, ไม่งั้นเพิ่มแถวยอดที่เหลือ
  const addMethod = (code: string) => {
    const i = pays.length === 1 && !pays[0].ref ? 0 : pays.length;
    setPays((p) => (i === 0 ? [{ method: code, amount: (methodOf(code)?.kind === "cash" ? quote?.cashPayable : null) ?? totals?.total ?? null }] : [...p, { method: code, amount: remain > 0 ? remain : null }]));
    focusEl(`pay-amt-${i}`);
  };
  const cashAmount = (v: number) => {
    const i = pays.findIndex((p) => methodOf(p.method)?.kind === "cash");
    if (i >= 0) setPays((all) => all.map((x, j) => (j === i ? { ...x, amount: v } : x)));
    else setPays((all) => [...all, { method: "CASH", amount: v }]);
  };
  const printReceipt = (id: string) => window.open(`/print/pos-receipt/${id}`, "_blank", "width=420,height=700");

  // ---------- กะ ----------
  const [shiftModal, setShiftModal] = useState<null | "open" | "cash" | "close">(null);
  const [form] = Form.useForm();
  const submitShift = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    let r;
    if (shiftModal === "open") r = await run(api.sales.post("/shifts/open", { terminalId, openingCash: v.openingCash || 0, templateId: v.templateId }), tr("เปิดกะแล้ว"));
    if (shiftModal === "cash") r = await run(api.sales.post(`/shifts/${shift.data.shift.id}/cash`, v), tr("บันทึกแล้ว"));
    if (shiftModal === "close") {
      const sid = shift.data.shift.id;
      r = await run(api.sales.post(`/shifts/${sid}/close`, { counted: v.counted || {}, note: v.note }), tr("ปิดกะแล้ว"));
      if (r) window.open(`/print/pos-shift/${sid}`, "_blank", "width=420,height=700"); // รายงานปิดกะ
    }
    if (r) {
      setShiftModal(null);
      form.resetFields();
      shift.reload();
      backToSearch();
    }
  };

  // ---------- ตัวรับปุ่มลัด (ตัวเดียวทั้งหน้า) ----------
  const levelRef = useRef<any>(null);
  const moveBill = (d: number) => {
    const i = bills.findIndex((b) => b.key === cur);
    setActive(bills[(i + d + bills.length) % bills.length].key);
    backToSearch();
  };
  const runAction = (id: string): boolean => {
    const L = selLine;
    switch (id) {
      case "help": setKeysOpen(true); return true;
      case "search.focus":
        // อยู่ที่ช่องค้นอยู่แล้ว = ปิดรายการแนะนำ / ล้างคำค้น
        if (document.activeElement === searchRef.current?.input) { if (options.length) setOptions([]); else setTerm(""); }
        else searchRef.current?.focus();
        return true;
      case "customer.focus": if (bill.customer) message.info(tr("บิลนี้มีลูกค้าแล้ว — {0} = ลูกค้าทั่วไป", hk("customer.general") || "-")); else custRef.current?.focus(); return true;
      case "customer.general": setCustomer(null); backToSearch(); return true;
      case "drugset.open": setSetOpen(true); return true;
      case "label.edit": editLabel(L); return true;
      case "label.print": printBillLabels(); return true;
      case "label.last": if (lastSaleId) openLabels({ saleId: lastSaleId }); else message.info(tr("ยังไม่มีบิลที่ขายในหน้านี้")); return true;
      case "display.open": if (eff.customer_display) display.open(); else message.info(tr("ยังไม่ได้เปิดใช้จอลูกค้า — ตั้งค่า POS → ค่าตั้ง → ใช้จอลูกค้า")); return true;
      case "member.new": if (bill.customer) message.info(tr("บิลนี้มีลูกค้าแล้ว")); else setSignupOpen(true); return true;
      case "points.redeem": if (quote?.loyalty?.eligible) focusEl("pos-redeem"); else message.info(bill.customer ? tr("ลูกค้านี้ไม่อยู่ในโปรแกรมแต้ม") : tr("ยังไม่ได้เลือกลูกค้า")); return true;
      case "points.open": if (bill.customer) setPointsOpen(true); else message.info(tr("ยังไม่ได้เลือกลูกค้า")); return true;
      case "customer.history": if (bill.customer) setHistOpen(true); else message.info(tr("ยังไม่ได้เลือกลูกค้า")); return true;
      case "health.open":
        if (!bill.customer) message.info(tr("ยังไม่ได้เลือกลูกค้า"));
        else if (!can("health.view")) message.warning(tr("ไม่มีสิทธิ์ดูข้อมูลสุขภาพ — เรียกเภสัชกร"));
        else setHealthOpen(true);
        return true;
      case "priceLevel.focus": levelRef.current?.focus(); return true;
      case "vat.cycle": {
        const modes = Object.keys(VAT_MODE);
        const now = bill.vatMode || eff.vat_mode;
        const next = modes[(modes.indexOf(now) + 1) % modes.length];
        patch({ vatMode: next });
        message.info(`VAT: ${VAT_MODE[next as keyof typeof VAT_MODE]}`, 1);
        return true;
      }
      case "bill.discount": focusEl("pos-bill-discount"); return true;
      case "line.up":
      case "line.down": {
        if (!bill.lines.length) return false;
        const i = bill.lines.findIndex((l) => l.key === L?.key);
        const j = Math.max(0, Math.min(bill.lines.length - 1, i + (id === "line.up" ? 1 : -1)));
        setSel(bill.lines[j].key);
        setTimeout(() => document.querySelector(`[data-row-key="${bill.lines[j].key}"]`)?.scrollIntoView({ block: "nearest" }), 0);
        return true;
      }
      case "line.qtyInc":
      case "line.qtyDec":
        if (!L) return false;
        setLine(L.key, { qty: Math.max(1, L.qty + (id === "line.qtyInc" ? 1 : -1)) });
        return true;
      case "line.qty": case "line.unit": case "line.price": case "line.discount":
        if (!L) return false;
        setSel(L.key);
        focusEl(`pl-${L.key}-${id.split(".")[1]}`);
        return true;
      case "line.delete": if (!L) return false; removeLine(L.key); return true;
      case "pay": if ((deliveryFirst || !canPay) && canDeliver) openDelivery(); else openPay(false); return true;
      case "pay.split": openPay(true); return true;
      case "bill.hold": holdBill(); return true;
      case "held.open": held.reload(); setHeldOpen(true); return true;
      case "bill.new": { const b = emptyBill(); setBills((all) => [...all, b]); setActive(b.key); backToSearch(); return true; }
      case "bill.prev": moveBill(-1); return true;
      case "bill.next": moveBill(1); return true;
      case "bill.close":
        if (!bill.lines.length) { resetActive(); return true; }
        Modal.confirm({ title: tr("ล้างบิลนี้ ({0} รายการ)?", bill.lines.length), okText: tr("ล้างบิล"), okButtonProps: { danger: true }, autoFocusButton: "ok", onOk: () => { resetActive(); backToSearch(); }, onCancel: backToSearch });
        return true;
      case "return.open": if (can("sale.return")) setReturnOpen(true); else message.warning(tr("ไม่มีสิทธิ์รับคืนสินค้า (sale.return)")); return true;
      case "receipt.last": if (lastSaleId) printReceipt(lastSaleId); else message.info(tr("ยังไม่มีบิลที่ขายในหน้านี้")); return true;
      case "shift.cash": if (shift.data) setShiftModal("cash"); return true;
      case "shift.close": if (shift.data) { form.resetFields(); setShiftModal("close"); } return true;
      // หน้าชำระ
      case "pay.confirm":
        if (controlMissing(quote?.control, ctl)) message.warning(tr("ยาควบคุม: กรอกช่องที่บังคับก่อน"));
        else if (creditAmt > 0 && !creditSt.ok) message.warning(tr("ขายเชื่อยังไม่ผ่านการตรวจเครดิต"));
        else if (remain <= 0.004) checkout(); else message.warning(tr("รับเงินยังไม่ครบ"));
        return true;
      case "pay.exact": setPays([{ method: "CASH", amount: quote?.cashPayable ?? totals?.total ?? 0 }]); return true;
      case "pay.cash100": cashAmount(100); return true;
      case "pay.cash500": cashAmount(500); return true;
      case "pay.cash1000": cashAmount(1000); return true;
      // หลังชำระ
      case "done.print": printReceipt(done.id); setDone(null); backToSearch(); return true;
      case "done.skip": setDone(null); backToSearch(); return true;
    }
    if (id.startsWith("pay.method:")) { addMethod(id.slice(11)); return true; }
    return false;
  };
  const handler = useRef<(e: KeyboardEvent) => void>();
  handler.current = (e: KeyboardEvent) => {
    if (e.isComposing || editKeys) return;
    const t = e.target as HTMLElement;
    const typing = !!t?.closest?.("input, textarea, [contenteditable=true]");
    const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2];
    // หน้าต่างย่อย: กดเลข 1–9 เลือก
    if (picking) {
      const opts = picking.product ? picking.units : picking.list;
      if (digit && !typing && opts?.[Number(digit) - 1]) {
        e.preventDefault();
        const o = opts[Number(digit) - 1];
        if (picking.product) { addLine(picking.product, picking.units, o.id, picking.qty); setPicking(null); }
        else pickProduct(o, picking.qty);
      }
      return;
    }
    if (heldOpen) {
      if (digit && !typing && held.data?.[Number(digit) - 1]) { e.preventDefault(); recall(held.data[Number(digit) - 1]); backToSearch(); }
      return;
    }
    // หน้าต่างข้อมูลสุขภาพ/แต้ม: Esc ปิดได้เสมอ (แม้โฟกัสหลุดออกจากหน้าต่างหลังบันทึก)
    if (healthOpen || pointsOpen) {
      if (e.key === "Escape" && !typing) { e.preventDefault(); setHealthOpen(false); setPointsOpen(false); backToSearch(); }
      return;
    }
    if (shiftModal || keysOpen || signupOpen || setOpen || labelEdit || freeEdit || promoDrop || taxFor || deliveryOpen || histOpen || document.querySelector(".ant-modal-confirm")) return;
    const scope = done ? "done" : paying ? "pay" : "main";
    const id = matchAction(e, scope, km.actions, km.map);
    if (!id) return;
    // ปุ่ม "เบา" (↑ ↓ Del Num+ …): ไม่แย่งตอนพิมพ์อยู่ในช่อง — ยกเว้นช่องค้นสินค้าที่ว่างและไม่มีรายการแนะนำ
    if (isSoft(chordOf(e)!) && typing) {
      const inSearch = t === searchRef.current?.input;
      if (!(scope === "main" && inSearch && !term && !options.length)) return;
    }
    if (runAction(id)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => handler.current?.(e);
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, []);

  // ---------- หน้าจอ ----------
  if (setup.data && !terminal)
    return (
      <PageCard title={tr("ขายหน้าร้าน — เลือกเครื่องขาย")}>
        <Typography.Paragraph>{tr("เลือกครั้งเดียวต่อเครื่อง (จำไว้ในเบราว์เซอร์นี้) — เลขที่เอกสารและกะผูกกับเครื่อง")}</Typography.Paragraph>
        <Space wrap>
          {setup.data.terminals.filter((t: any) => t.active).map((t: any) => (
            <Button key={t.id} size="large" onClick={() => setTerminalId(t.id)}>{t.code} — {t.name}</Button>
          ))}
        </Space>
      </PageCard>
    );
  const needShift = eff.require_shift && shift.data === null && !shift.loading;
  // ล็อกราคาต่ำกว่าทุน (SRC-0120): คีย์ราคา/ส่วนลดจนต่ำกว่าทุน → ต้องมีสิทธิ์ sale.below_cost หรือผู้มีสิทธิ์ปลดล็อก (ticket 10 นาที)
  const lockedLines = (quote?.lines || []).filter((x: any) => x.priceLocked);
  const ticketOk = !!bill.belowCostTicket && new Date(bill.belowCostTicket.expiresAt).getTime() > Date.now();
  const lockedBelowCost = lockedLines.length > 0 && !can("sale.below_cost") && !ticketOk;
  // เหตุผลที่ยังรับชำระไม่ได้ (null = ได้)
  const payBlock = !bill.lines.length
    ? tr("ยังไม่มีรายการ")
    : needShift
      ? tr("ยังไม่ได้เปิดกะ — กด \"เปิดกะ\" ด้านบนก่อน")
      : hasError
        ? tr("ยังรับชำระไม่ได้ — แก้รายการที่มีข้อความสีแดงก่อน")
        : lockedBelowCost
          ? tr("มีรายการราคาต่ำกว่าทุน — แก้ราคา หรือให้ผู้มีสิทธิ์ปลดล็อก")
          : null;
  const changeTerminal = () => {
    const go = () => { localStorage.removeItem("pos.terminalId"); location.reload(); };
    const open = bills.filter((b) => b.lines.length).length;
    if (!open) return go();
    Modal.confirm({
      title: tr("เปลี่ยนเครื่องขาย?"),
      content: tr("มี {0} บิลที่ยังไม่ได้ชำระหรือพักไว้ — เปลี่ยนเครื่องแล้วรายการในบิลเหล่านี้จะหาย", open),
      okText: tr("เปลี่ยนเครื่อง"),
      okButtonProps: { danger: true },
      cancelText: tr("ยกเลิก"),
      onOk: go,
      onCancel: backToSearch,
    });
  };
  const S = shift.data;

  // ช่องของบรรทัด — ใช้ร่วมทั้งแบบแยกบรรทัดต่อหน่วย และแบบ 1 สินค้า 1 บรรทัด (id ช่องเดิม → ปุ่มลัด/Enter ไปต่อได้เหมือนกัน)
  const productCell = (l: Line, extra?: React.ReactNode) => {
    const q = qLine(bill.lines.indexOf(l));
    return (
      <div style={{ minWidth: 0 }}>
        <Typography.Text strong ellipsis={{ tooltip: `${l.name} · ${l.code}` }} style={{ display: "block", maxWidth: "100%" }}>{l.name} <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>{l.code}</Typography.Text></Typography.Text>
        {l.free && <Tag color="magenta" icon={<GiftOutlined />} style={{ marginLeft: 6, cursor: "pointer" }} onClick={() => (can("pos.free_gift") ? setFreeEdit({ key: l.key, name: l.name, value: l.freeReason || "" }) : message.warning(tr("ไม่มีสิทธิ์ให้ของแถมนอกโปร (pos.free_gift)")))}>{tr("แถม")}{l.freeReason ? `: ${l.freeReason}` : ""}</Tag>}
        {l.lotNo && <Tag style={{ marginLeft: 6 }}>{tr("ล็อต")} {l.lotNo}{l.expDate ? ` · ${l.expDate}` : ""}</Tag>}
        <StockTag proId={l.stockProId || l.code} units={l.units} />
        {q?.priceLocked && <Tag color="red" icon={<LockOutlined />} style={{ marginLeft: 6 }}>{ticketOk || can("sale.below_cost") ? tr("ต่ำกว่าทุน — ปลดล็อกแล้ว") : tr("ต่ำกว่าทุน — ล็อก")}</Tag>}
        {q?.drug?.legalClass && LEGAL_CLASS_TAG[q.drug.legalClass] && <Tag color={LEGAL_CLASS_TAG[q.drug.legalClass]} style={{ marginLeft: 6 }}>{q.drug.legalClassName || q.drug.legalClass}</Tag>}
        {q?.drug && <div style={{ fontSize: 12, color: "#3a9b8b", cursor: "pointer" }} onClick={() => editLabel(l)}>🏷 {q.labelUsage || tr("(ยังไม่มีวิธีใช้ — กดเพื่อใส่)")}</div>}
        <div>
          {(q?.warnings || []).map((w: string) => <Tag key={w} color={w === "ขายต่ำกว่าทุน" ? "orange" : "gold"} icon={<WarningOutlined />}>{tr(w)}</Tag>)}
          {(q?.errors || []).map((w: string) => <Tag key={w} color="red">{w}</Tag>)}
          {extra}
        </div>
      </div>
    );
  };
  const qtyInput = (l: Line, width = 90, onEmpty?: () => void) => (
    <Tooltip title={tr("↑↓ เพิ่ม/ลด · Enter = ไปช่องราคา")}><InputNumber id={`pl-${l.key}-qty`} size="small" min={onEmpty ? 0 : 0.001} value={l.qty} style={{ width }} onFocus={(e) => { setSel(l.key); loadPrices(l.productId); e.target.select(); }} onBlur={(e) => { if (onEmpty && !(Number(e.target.value) > 0)) onEmpty(); }} onPressEnter={() => (l.free ? backToSearch() : focusEl(`pl-${l.key}-price`))} onChange={(v) => v && setLine(l.key, { qty: Number(v) })} /></Tooltip>
  );
  const priceCell = (l: Line) => {
    const q = qLine(bill.lines.indexOf(l));
    const opts = priceTick >= 0 ? priceOpts(l) : [];
    const last = lastFor(l);
    return (
      <div>
      <Tooltip title={q?.listPrice != null ? tr("ราคาระบบ {0} ({1}) · ↓ เลือกราคาระดับอื่น · Enter = ไปช่องส่วนลด", baht(q.listPrice), q.priceSource || "") : tr("ยังไม่มีราคา — กรอกเอง")}>
        <AutoComplete id={`pl-${l.key}-price`} size="small" options={opts} disabled={!!l.free} popupMatchSelectWidth={200} defaultActiveFirstOption={false} filterOption={false}
          style={{ width: 110 }} placeholder={tr("ราคา")}
          value={draftPrice[l.key] ?? (l.unitPrice ?? q?.unitPrice ?? "") + ""}
          onChange={(v: string) => {
            const t = String(v ?? "").replace(/[^\d.]/g, "");
            setDraftPrice((d) => ({ ...d, [l.key]: t }));
            if (t === "") setLine(l.key, { unitPrice: null });
            else if (/^\d+(\.\d{0,2})?$/.test(t) && !t.endsWith(".")) setLine(l.key, { unitPrice: Number(t) });
          }}
          onSelect={(v: string) => { setDraftPrice((d) => { const { [l.key]: _, ...rest } = d; return rest; }); setLine(l.key, { unitPrice: Number(String(v).replace(/^last:/, "")) }); focusEl(`pl-${l.key}-discount`); }}
          onFocus={(e: any) => { setSel(l.key); loadPrices(l.productId); e.target?.select?.(); }}
          onBlur={() => setDraftPrice((d) => { const { [l.key]: _, ...rest } = d; return rest; })}
          onInputKeyDown={(e) => { if (e.key === "Enter" && !document.querySelector(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option-active")) { e.preventDefault(); focusEl(`pl-${l.key}-discount`); } }}>
          <Input size="small" inputMode="decimal" style={l.unitPrice != null ? { background: "#fffbe6" } : undefined} />
        </AutoComplete>
      </Tooltip>
        {last && (
          <Tooltip title={tr("ขายให้ลูกค้านี้ครั้งก่อน {0} {1} ต่อ{2}{3}{4} · ↓ ในช่องราคาเลือกใช้ได้", last.at ? dayjs(last.at).format("DD/MM/YYYY") : "", baht(last.price), last.unitName, last.docNo ? ` · ${last.docNo}` : "", last.source === "membersoft" ? tr(" (ข้อมูลจาก MemberSoft)") : "")}>
            <div style={{ fontSize: 11, lineHeight: 1.2, marginTop: 2, color: last.unitPrice !== Number(l.unitPrice ?? q?.unitPrice) ? "#1677ff" : "#999", whiteSpace: "nowrap" }}>
              {tr("ครั้งก่อน")} {baht(last.unitPrice)}{last.converted ? "*" : ""}
            </div>
          </Tooltip>
        )}
      </div>
    );
  };
  const discInput = (l: Line) => <InputNumber id={`pl-${l.key}-discount`} size="small" min={0} disabled={!!l.free} style={{ width: 90 }} value={l.discountPerUnit || null} onFocus={(e) => { setSel(l.key); e.target.select(); }} onPressEnter={backToSearch} onChange={(v) => setLine(l.key, { discountPerUnit: Number(v) || 0 })} />;
  const actionsCell = (l: Line) => (
    <Space size={0}>
      <Tooltip title={l.free ? tr("เลิกเป็นของแถม") : tr("ให้เป็นของแถม (นอกโปร — ต้องมีสิทธิ์)")}>
        <Button size="small" type="text" tabIndex={-1} icon={<GiftOutlined style={{ color: l.free ? "#c41d7f" : undefined }} />} onClick={() => toggleFree(l, qLine(bill.lines.indexOf(l)))} />
      </Tooltip>
      <Button size="small" type="text" danger tabIndex={-1} icon={<DeleteOutlined />} onClick={() => removeLine(l.key)} />
    </Space>
  );

  const columns: any[] = [
    { title: "#", width: 36, render: (_: any, l: Line) => bill.lines.indexOf(l) + 1 },
    { title: tr("สินค้า"), render: (_: any, l: Line) => productCell(l) },
    {
      title: tr("หน่วย"), width: 130,
      render: (_: any, l: Line) => (
        <Select id={`pl-${l.key}-unit`} size="small" value={l.productUnitId} style={{ width: 120 }} onFocus={() => setSel(l.key)} options={l.units.map((u) => ({ value: u.id, label: u.name }))} onChange={(v) => { setLine(l.key, { productUnitId: v, unitPrice: null }); focusEl(`pl-${l.key}-qty`); }} />
      ),
    },
    { title: tr("จำนวน"), width: 100, render: (_: any, l: Line) => qtyInput(l) },
    { title: tr("ราคา/หน่วย"), width: 130, align: "right", render: (_: any, l: Line) => priceCell(l) },
    { title: tr("ลด/หน่วย"), width: 100, align: "right", render: (_: any, l: Line) => discInput(l) },
    { title: tr("รวม"), width: 110, align: "right", render: (_: any, l: Line) => { const q = qLine(bill.lines.indexOf(l)); return <b>{q?.lineTotal != null ? baht(q.lineTotal) : "-"}</b>; } },
    { width: 72, render: (_: any, l: Line) => actionsCell(l) },
  ];

  // แบบ 1 สินค้า 1 บรรทัด (SRC-0121 — ค่าเริ่ม): รวมบรรทัดสินค้าเดียวกันเป็นแถวเดียว ช่องหน่วยเล็ก/กลาง/ใหญ่ (เรียงตามตัวคูณ)
  // ข้อมูลบิลยังเป็นบรรทัดละหน่วยเหมือนเดิม — แค่แสดงต่างกัน · ของแถมแยกแถวจากของขาย
  type Group = { key: string; lines: Line[]; first: Line; last: number };
  const groups: Group[] = (() => {
    const m = new Map<string, Group>();
    bill.lines.forEach((l, i) => {
      const k = `${l.productId}|${l.free ? "f" : "n"}`;
      const g = m.get(k);
      if (g) { g.lines.push(l); g.last = i; } else m.set(k, { key: `g:${k}`, lines: [l], first: l, last: i });
    });
    return Array.from(m.values()).sort((a, b) => b.last - a.last);
  })();
  const slotsOf = (units: Unit[]): Unit[][] => {
    const u = [...units].sort((a, b) => a.factor - b.factor);
    if (u.length <= 1) return [u, [], []];
    if (u.length === 2) return [[u[0]], [], [u[1]]];
    return [[u[0]], u.slice(1, -1), [u[u.length - 1]]];
  };
  const addUnitLine = (g: Group, unitId: string, qty: number) => {
    const key = newKey();
    const f = g.first;
    patch((b) => ({ lines: [...b.lines, { key, productId: f.productId, name: f.name, code: f.code, stockProId: f.stockProId, units: f.units, productUnitId: unitId, qty, discountPerUnit: 0, lotNo: null, expDate: null, ...(f.free ? { free: true, freeReason: f.freeReason || null } : {}) }] }));
    setSel(key);
    focusEl(`pl-${key}-price`);
  };
  const unitLabel = (l: Line) => <div style={{ fontSize: 11, color: "#888", lineHeight: 1.2 }}>{l.units.find((u) => u.id === l.productUnitId)?.name}</div>;
  const slotCell = (g: Group, slot: number) => {
    const units = slotsOf(g.first.units)[slot];
    if (!units.length) return null;
    return (
      <Space direction="vertical" size={2}>
        {units.map((u) => {
          const ls = g.lines.filter((l) => l.productUnitId === u.id);
          if (ls.length) return ls.map((l) => <div key={l.key}>{qtyInput(l, 80, () => removeLine(l.key))}{unitLabel(l)}</div>);
          return (
            <div key={u.id}>
              {/* Enter = ออกจากช่อง → onBlur เพิ่มหน่วย (เพิ่มครั้งเดียว) แล้วไปช่องราคาของบรรทัดใหม่ */}
              <InputNumber size="small" min={0} style={{ width: 80 }} placeholder="0" tabIndex={-1}
                onPressEnter={(e) => (e.target as HTMLInputElement).blur()}
                onBlur={(e) => { const v = Number(e.target.value); if (v > 0) addUnitLine(g, u.id, v); }} />
              <div style={{ fontSize: 11, color: "#bbb", lineHeight: 1.2 }}>{u.name}</div>
            </div>
          );
        })}
      </Space>
    );
  };
  const stack = (g: Group, cell: (l: Line) => React.ReactNode) => (
    <Space direction="vertical" size={2} style={{ alignItems: "flex-end" }}>
      {g.lines.map((l) => <div key={l.key} style={{ display: "flex", alignItems: "flex-start", gap: 4 }}>{g.lines.length > 1 && <span style={{ fontSize: 11, color: "#888", paddingTop: 4 }}>{l.units.find((u) => u.id === l.productUnitId)?.name}</span>}{cell(l)}</div>)}
    </Space>
  );
  const groupColumns: any[] = [
    { title: "#", width: 36, render: (_: any, g: Group) => groups.length - groups.indexOf(g) },
    {
      title: tr("สินค้า"),
      render: (_: any, g: Group) => productCell(g.first, g.lines.slice(1).flatMap((l) => {
        const q = qLine(bill.lines.indexOf(l));
        return [...(q?.warnings || []).map((w: string) => <Tag key={`${l.key}w${w}`} color="gold" icon={<WarningOutlined />}>{tr(w)}</Tag>), ...(q?.errors || []).map((w: string) => <Tag key={`${l.key}e${w}`} color="red">{w}</Tag>)];
      })),
    },
    { title: tr("หน่วยเล็ก"), width: 92, render: (_: any, g: Group) => slotCell(g, 0) },
    { title: tr("กลาง"), width: 92, render: (_: any, g: Group) => slotCell(g, 1) },
    { title: tr("ใหญ่"), width: 92, render: (_: any, g: Group) => slotCell(g, 2) },
    { title: tr("ราคา/หน่วย"), width: 130, align: "right", render: (_: any, g: Group) => stack(g, priceCell) },
    { title: tr("ลด/หน่วย"), width: 100, align: "right", render: (_: any, g: Group) => stack(g, discInput) },
    {
      title: tr("รวม"), width: 110, align: "right",
      render: (_: any, g: Group) => {
        const qs = g.lines.map((l) => qLine(bill.lines.indexOf(l))?.lineTotal);
        return <b>{qs.every((x) => x != null) ? baht(qs.reduce((a: number, b: any) => a + Number(b), 0)) : "-"}</b>;
      },
    },
    {
      width: 72,
      render: (_: any, g: Group) => g.lines.length === 1 ? actionsCell(g.first) : (
        <Tooltip title={tr("ลบสินค้านี้ทุกหน่วย")}><Button size="small" type="text" danger tabIndex={-1} icon={<DeleteOutlined />} onClick={() => { const keys = new Set(g.lines.map((l) => l.key)); patch((b) => ({ lines: b.lines.filter((l) => !keys.has(l.key)) })); }} /></Tooltip>
      ),
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 8 }}>
        <Space wrap style={{ width: "100%", justifyContent: "space-between" }}>
          <Space wrap>
            <b style={{ fontSize: 18 }}>{eff.sale_type_info?.name || tr("ขายหน้าร้าน")}</b>
            <Tag color="blue">{terminal?.code} {terminal?.name}</Tag>
            {S ? (
              <>
                <Tag color="green">{tr("กะเปิดโดย {0} · {1}", S.shift.openedBy, dateTime(S.shift.openedAt))}</Tag>
                <Typography.Text type="secondary">{tr("{0} บิล · {1} บาท", S.bills, baht(S.total))}</Typography.Text>
                <Button size="small" onClick={() => setShiftModal("cash")}>{tr("เงินเข้า/ออก")}</Button>
                <Button size="small" onClick={() => { form.resetFields(); setShiftModal("close"); }}>{tr("ปิดกะ")}</Button>
              </>
            ) : eff.require_shift ? (
              <Button size="small" type="primary" onClick={() => { form.resetFields(); setShiftModal("open"); }}>{tr("เปิดกะ")}</Button>
            ) : (
              <Tooltip title={tr("ประเภทการขายนี้ไม่ใช้กะ — เปิดกะได้ถ้าต้องการสรุปยอดตามช่วง")}><Button size="small" onClick={() => { form.resetFields(); setShiftModal("open"); }}>{tr("ไม่ใช้กะ · เปิดกะ")}</Button></Tooltip>
            )}
          </Space>
          {/* ปุ่มที่ใช้ระหว่างขายอยู่ด้านนอก — ที่เหลือรวมใน "เพิ่มเติม" (ปุ่มลัดแป้นพิมพ์ยังใช้ได้ทุกตัว) */}
          <Space wrap>
            <Badge count={held.data?.length || 0}><Button icon={<PauseCircleOutlined />} onClick={() => { held.reload(); setHeldOpen(true); }}>{withKey(tr("บิลที่พัก"), "held.open")}</Button></Badge>
            {can("sale.return") && <Button icon={<RollbackOutlined />} onClick={() => setReturnOpen(true)}>{withKey(tr("รับคืนสินค้า"), "return.open")}</Button>}
            <Button icon={<MedicineBoxOutlined />} onClick={() => setSetOpen(true)}>{withKey(tr("ชุดยา"), "drugset.open")}</Button>
            <Button icon={<PrinterOutlined />} onClick={printBillLabels}>{withKey(tr("ฉลากยา"), "label.print")}</Button>
            <Dropdown
              trigger={["click"]}
              placement="bottomRight"
              menu={{
                items: [
                  ...(eff.customer_display ? [{ key: "display", icon: <DesktopOutlined />, label: withKey(tr("จอลูกค้า"), "display.open"), onClick: display.open }] : []),
                  { key: "keys", icon: <ThunderboltOutlined />, label: withKey(tr("ปุ่มลัด"), "help"), onClick: () => setKeysOpen(true) },
                  { type: "divider" as const },
                  { key: "sales", icon: <UnorderedListOutlined />, label: tr("บิลขาย / กะ"), onClick: () => router.push("/page/pos/sales") },
                  ...(can("control.report") ? [{ key: "controlled", icon: <SafetyOutlined />, label: tr("บัญชียาควบคุม"), onClick: () => router.push("/page/pos/controlled") }] : []),
                  ...(can("pos.settings") ? [{ key: "settings", icon: <SettingOutlined />, label: tr("ตั้งค่าหน้าร้าน"), onClick: () => router.push("/page/pos/settings") }] : []),
                  { type: "divider" as const },
                  { key: "terminal", icon: <SwapOutlined />, label: tr("เปลี่ยนเครื่องขาย"), onClick: changeTerminal },
                ],
              }}
            >
              <Button icon={<EllipsisOutlined />}>{tr("เพิ่มเติม")}</Button>
            </Dropdown>
          </Space>
        </Space>
      </Card>
      {needShift && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("เครื่องนี้ยังไม่ได้เปิดกะ — กด \"เปิดกะ\" ก่อนรับชำระ (ตั้งค่าได้: ต้องเปิดกะก่อนขาย)")} />}

      <Row gutter={8}>
        <Col xs={24} lg={17}>
          <Card size="small" styles={{ body: { paddingTop: 0 } }}>
            <Tabs
              type="editable-card"
              activeKey={active}
              onChange={setActive}
              onEdit={(k, action) => {
                if (action === "add") { const b = emptyBill(); setBills((all) => [...all, b]); setActive(b.key); }
                else setBills((all) => { const rest = all.filter((b) => b.key !== k); const next = rest.length ? rest : [emptyBill()]; if (k === active) setActive(next[0].key); return next; });
              }}
              items={bills.map((b, i) => ({ key: b.key, label: billTabLabel(b, i), closable: bills.length > 1 }))}
            />
            <AutoComplete
              style={{ width: "100%", marginBottom: 8 }}
              value={term}
              options={options}
              filterOption={false}
              defaultActiveFirstOption={false}
              onSearch={onType}
              onSelect={(_: any, o: any) => { const m = term.match(/^(\d+(?:\.\d+)?)\s*\*/); setTerm(""); setOptions([]); pickProduct(o.product, m ? Number(m[1]) : 1); }}
            >
              <Input ref={searchRef} size="large" autoFocus allowClear placeholder={withKey(tr("ยิงบาร์โค้ด / พิมพ์ชื่อ ชื่อสามัญ รหัส แล้ว Enter — \"5*รหัส\" = 5 ชิ้น"), "search.focus")} onKeyDown={(e) => { if ((e.key === "ArrowDown" || e.key === "ArrowUp") && options.length) navRef.current = true; }}
                onPressEnter={(e) => { if (!navRef.current || !options.length) { setOptions([]); lookup((e.target as HTMLInputElement).value); } navRef.current = false; }} />
            </AutoComplete>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}>
              <Segmented size="small" value={layout} onChange={(v) => saveLayout(v as "product" | "unit")}
                options={[{ value: "product", label: tr("1 สินค้า 1 บรรทัด") }, { value: "unit", label: tr("แยกบรรทัดต่อหน่วย") }]} />
            </div>
            {layout === "product" ? (
              <Table size="small" rowKey="key" pagination={false} dataSource={groups} columns={groupColumns} tableLayout="fixed"
                onRow={(g: Group) => ({ onClick: () => !g.lines.some((l) => l.key === selLine?.key) && setSel(g.first.key), style: g.lines.some((l) => l.key === selLine?.key) ? { background: UI.primarySoft, boxShadow: `inset 3px 0 0 ${UI.primary}` } : undefined })} locale={{ emptyText: <Empty description={tr("ยังไม่มีรายการ — ยิงบาร์โค้ดหรือค้นชื่อสินค้า")} /> }} scroll={{ y: 460 }} />
            ) : (
              <Table size="small" rowKey="key" pagination={false} dataSource={[...bill.lines].reverse()} columns={columns} tableLayout="fixed"
                onRow={(l: Line) => ({ onClick: () => setSel(l.key), style: l.key === selLine?.key ? { background: UI.primarySoft, boxShadow: `inset 3px 0 0 ${UI.primary}` } : undefined })} locale={{ emptyText: <Empty description={tr("ยังไม่มีรายการ — ยิงบาร์โค้ดหรือค้นชื่อสินค้า")} /> }} scroll={{ y: 460 }} />
            )}
            {bill.lines.some((l) => l.unitPrice != null) && (
              <Typography.Text type="secondary" style={{ fontSize: 12, display: "block", marginTop: 4 }}>
                <span style={{ display: "inline-block", width: 10, height: 10, background: "#fffbe6", border: "1px solid #ffe58f", marginInlineEnd: 4, verticalAlign: "middle" }} />
                {tr("ช่องราคาพื้นเหลือง = แก้ราคาเอง (ไม่ใช่ราคาระบบ)")}
              </Typography.Text>
            )}
            {(autoLines.length > 0 || P?.results?.length > 0 || P?.error || bill.promoRemoved?.length) && (
              <div style={{ marginTop: 8, padding: 8, border: "1px dashed #f759ab", borderRadius: 6, background: "#fff0f6" }}>
                <Space wrap size={4} style={{ marginBottom: 4 }}>
                  <GiftOutlined style={{ color: "#c41d7f" }} /><b>{tr("โปรของแถม")}</b>
                  {(P?.results || []).map((r: any) => (
                    <Tooltip key={r.id} title={r.reason ? tr(r.reason) : tr("ครบ {0} ชุด", r.sets)}>
                      <Tag color={r.applied ? "magenta" : r.sets > 0 ? "default" : undefined} style={{ cursor: !r.applied && r.sets > 0 ? "pointer" : undefined }} onClick={() => !r.applied && r.sets > 0 && pickPromo(r.id)}>
                        {r.no} {r.name} · {r.applied ? tr("ได้ {0} ชุด", r.sets) : r.sets > 0 ? tr("กดเพื่อใช้โปรนี้แทน") : tr("{0}/{1}", r.progress, r.threshold)}
                      </Tag>
                    </Tooltip>
                  ))}
                </Space>
                {P?.conflictIds?.length > 0 && <Alert type="info" showIcon style={{ marginBottom: 4 }} message={tr("มีหลายโปรใช้สินค้าเดียวกัน — ใช้ได้ทีละโปร กดที่โปรเพื่อเลือก")} />}
                {P?.error && <Alert type="warning" showIcon style={{ marginBottom: 4 }} message={tr(P.error)} />}
                {(P?.notes || []).map((n: string) => <div key={n} style={{ fontSize: 12, color: "#ad4e00" }}>{tr(n)}</div>)}
                {autoLines.map((l: any) => (
                  <div key={l.idx} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Tag color="magenta" icon={<GiftOutlined />}>{tr("แถมตามโปร")}</Tag>
                    <span style={{ flex: 1 }}>{l.name} <span style={{ color: "#888" }}>{l.productCode}</span></span>
                    <b>{l.qty} {l.unitName}</b>
                    <span style={{ color: "#888", fontSize: 12 }}>{promoName(l.promotionId)}</span>
                    {l.errors?.length > 0 && <Tag color="red">{l.errors.join(", ")}</Tag>}
                    <Tooltip title={tr("เอาของแถมนี้ออก (ต้องใส่เหตุผล)")}><Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setPromoDrop({ promotionId: l.promotionId, proId: String(l.stockProId), name: l.name, value: "" })} /></Tooltip>
                  </div>
                ))}
                {(bill.promoRemoved || []).map((x, i) => (
                  <div key={`${x.promotionId}-${x.proId}`} style={{ fontSize: 12, color: "#888" }}>
                    {tr("เอาออก: {0} — {1}", x.name, x.reason)}{" "}
                    <Button size="small" type="link" onClick={() => patch((b) => ({ promoRemoved: (b.promoRemoved || []).filter((_, j) => j !== i) }))}>{tr("ใส่กลับ")}</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={7}>
          <Card size="small">
            <Form layout="vertical" size="small">
              <Form.Item label={<span><UserOutlined /> {withKey(tr("ลูกค้า"), "customer.focus")}</span>} style={{ marginBottom: 8 }}>
                {bill.customer ? (
                  <div>
                    <Space wrap size={4}><Tag color="purple">{bill.customer.code}{custInfo.data?.legacyCode && custInfo.data.legacyCode !== bill.customer.code ? <b style={{ marginInlineStart: 6 }}>{tr("รหัสเดิม {0}", custInfo.data.legacyCode)}</b> : null} {bill.customer.name}</Tag>{custInfo.data?.customerType && <Tag color="geekblue">{custInfo.data.customerType.name}</Tag>}{custInfo.data?.priceLevel && <Tag>{custInfo.data.priceLevel.name}</Tag>}{custInfo.data && (Number(custInfo.data.credit?.creditDays) > 0 ? <Tag color="cyan">{tr("เครดิต {0} วัน", Number(custInfo.data.credit.creditDays))}</Tag> : <Tag>{tr("เงินสด")}</Tag>)}<Button size="small" type="link" onClick={() => setCustomer(null)}>{withKey(tr("ลูกค้าทั่วไป"), "customer.general")}</Button></Space>
                    <Space wrap size={4} style={{ marginTop: 4 }}>
                      {L?.eligible && <Tag color="gold" icon={<GiftOutlined />} style={{ cursor: "pointer" }} onClick={() => setPointsOpen(true)}>{tr("แต้ม {0}", pts(L.balance))}{L.earn > 0 ? ` · +${pts(L.earn)}` : ""}</Tag>}
                      {H?.hasAllergy && <Tag color="red" icon={<MedicineBoxOutlined />} style={{ cursor: can("health.view") ? "pointer" : undefined }} onClick={() => can("health.view") && setHealthOpen(true)}>{tr("แพ้ยา")}</Tag>}
                      {H?.hasCondition && <Tag color="orange">{tr("มีโรคประจำตัว")}</Tag>}
                      {can("health.view") && <Button size="small" icon={<MedicineBoxOutlined />} onClick={() => setHealthOpen(true)}>{withKey(tr("สุขภาพ"), "health.open")}</Button>}
                      <Button size="small" icon={<HistoryOutlined />} onClick={() => setHistOpen(true)}>{withKey(tr("ประวัติซื้อ"), "customer.history")}</Button>
                    </Space>
                  </div>
                ) : (
                  <Space.Compact style={{ width: "100%" }}>
                    <AutoComplete style={{ width: "100%" }} filterOption={false} options={custOpts} onSearch={searchCustomer} onSelect={(_: any, o: any) => { setCustomer({ id: o.c.id, code: o.c.code, name: o.c.displayName, legacyCode: o.c.legacyCode || null }); setCustOpts([]); backToSearch(); }}>
                      <Input ref={custRef} placeholder={tr("ลูกค้าทั่วไป — ค้นชื่อ / เบอร์ / รหัส")} allowClear />
                    </AutoComplete>
                    <Tooltip title={withKey(tr("เพิ่มลูกค้า / สมัครสมาชิก"), "member.new")}><Button icon={<UserAddOutlined />} onClick={() => setSignupOpen(true)} /></Tooltip>
                  </Space.Compact>
                )}
              </Form.Item>
              <Row gutter={6}>
                <Col span={12}>
                  <Form.Item label={withKey(tr("ระดับราคา"), "priceLevel.focus")} style={{ marginBottom: 8 }}>
                    <Select ref={levelRef} allowClear placeholder={quote?.priceLevel || tr("ตามช่องทาง")} value={bill.priceLevel || undefined} onChange={(v) => { patch({ priceLevel: v || null }); backToSearch(); }} options={(levels.data || []).filter((x: any) => x.active !== false).map((x: any) => ({ value: x.code, label: x.name }))} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label={withKey(tr("VAT"), "vat.cycle")} style={{ marginBottom: 8 }}>
                    <Select value={bill.vatMode || eff.vat_mode} onChange={(v) => patch({ vatMode: v })} options={Object.entries(VAT_MODE).map(([value, label]) => ({ value, label }))} />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item label={tr("การจัดส่ง")} style={{ marginBottom: 8 }}>
                    <Select allowClear placeholder={tr("ไม่ระบุ")} value={(bill.deliveryMethod === undefined ? defDelivery : bill.deliveryMethod) || undefined} onChange={(v) => { patch({ deliveryMethod: v || null }); backToSearch(); }}
                      options={(Array.isArray(eff.delivery_methods) ? eff.delivery_methods : []).map((x: string) => ({ value: x, label: x }))} />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item label={withKey(tr("ส่วนลดท้ายบิล (บาท)"), "bill.discount")} style={{ marginBottom: 8 }}>
                <InputNumber id="pos-bill-discount" min={0} onPressEnter={backToSearch} style={{ width: "100%" }} value={bill.billDiscount || null} onChange={(v) => patch({ billDiscount: Number(v) || 0 })} />
              </Form.Item>
              {L?.eligible && (
                <Form.Item label={withKey(tr("ใช้แต้ม (มี {0} · 1 แต้ม = {1} บาท · ขั้นต่ำ {2})", pts(L.balance), L.redeemValue, pts(L.redeemMin)), "points.redeem")} style={{ marginBottom: 8 }}
                  validateStatus={L.redeem?.error ? "error" : undefined} help={L.redeem?.error ? tr(L.redeem.error) : L.redeem?.discount > 0 ? tr("ลด {0} บาท", baht(L.redeem.discount)) : undefined}>
                  <InputNumber id="pos-redeem" min={0} max={L.balance} onPressEnter={backToSearch} style={{ width: "100%" }} value={bill.redeemPoints || null} onChange={(v) => patch({ redeemPoints: Number(v) || 0 })} />
                </Form.Item>
              )}
            </Form>
            {quote?.error && <Alert type="error" showIcon message={quote.error} style={{ marginBottom: 8 }} />}
            {H?.allergyLines > 0 && <Alert type="error" showIcon icon={<MedicineBoxOutlined />} style={{ marginBottom: 8 }} message={tr("ลูกค้าแพ้ยา — ตรงกับ {0} รายการในบิล", H.allergyLines)} />}
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label={tr("รวมรายการ")}>{baht(totals?.itemsTotal)}</Descriptions.Item>
              {quote?.manualDiscount > 0 && <Descriptions.Item label={tr("ส่วนลดท้ายบิล")}>-{baht(quote.manualDiscount)}</Descriptions.Item>}
              {quote?.promoDiscount > 0 && <Descriptions.Item label={tr("ส่วนลดจากโปร")}>-{baht(quote.promoDiscount)}</Descriptions.Item>}
              {L?.redeem?.discount > 0 && <Descriptions.Item label={tr("ส่วนลดจากแต้ม ({0} แต้ม)", pts(L.redeem.points))}>-{baht(L.redeem.discount)}</Descriptions.Item>}
              <Descriptions.Item label={tr("มูลค่าก่อน VAT")}>{baht(totals?.beforeVat)}</Descriptions.Item>
              <Descriptions.Item label={tr("VAT")}>{baht(totals?.vatAmount)}</Descriptions.Item>
              {totals?.exemptAmount > 0 && <Descriptions.Item label={tr("ยกเว้น VAT")}>{baht(totals.exemptAmount)}</Descriptions.Item>}
            </Descriptions>
            {/* ระหว่างคำนวณใหม่ คงตัวเลขเดิมไว้แต่จางลง (เดิมกลายเป็น "…" ทำให้ยอดหายไปชั่วขณะ) */}
            <div className="flex justify-between items-baseline" style={{ margin: "10px 0" }}>
              <Typography.Text type="secondary">{tr("ยอดสุทธิ")}</Typography.Text>
              <div className="tnum" aria-busy={quoting} style={{ fontSize: 34, fontWeight: 600, lineHeight: 1.2, color: UI.primaryDark, opacity: quoting && totals?.total != null ? 0.45 : 1, transition: "opacity .15s" }}>{quoting && totals?.total == null ? "…" : baht(totals?.total)}</div>
            </div>
            <div className="flex flex-col gap-2">
              {!canPay
                ? <Button type="primary" size="large" block icon={<FileTextOutlined />} disabled={!!payBlock || !canDeliver} onClick={openDelivery}>{withKey(tr("บันทึกใบส่งสินค้า"), "pay")}</Button>
                : deliveryFirst && canDeliver
                ? <Button type="primary" size="large" block icon={<FileTextOutlined />} disabled={!!payBlock} onClick={openDelivery}>{withKey(tr("บันทึกใบส่งสินค้า"), "pay")}</Button>
                : <Button type={deliveryFirst ? "default" : "primary"} size="large" block icon={<WalletOutlined />} disabled={!!payBlock} onClick={() => openPay(false)}>{withKey(tr("ชำระเงิน"), "pay")}</Button>}
              {(deliveryFirst || !canPay) && !canDeliver && bill.lines.length > 0 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{bill.customer ? (canPay ? tr("ลูกค้านี้ไม่ใช่ลูกค้าเครดิต — ออกใบส่งสินค้าไม่ได้ ใช้ชำระเงินแทน") : tr("ลูกค้านี้ไม่ใช่ลูกค้าเครดิต — เครื่องนี้ปิดการรับชำระเงิน ให้ขายที่เครื่องหน้าร้าน")) : tr("เลือกลูกค้าเครดิตเพื่อออกใบส่งสินค้า")}</Typography.Text>}
              {/* ปุ่มกดไม่ได้ต้องบอกเหตุผลข้างปุ่ม */}
              {payBlock && bill.lines.length > 0 && <Typography.Text type={needShift ? "warning" : "danger"} style={{ fontSize: 13 }}>{payBlock}</Typography.Text>}
              {lockedBelowCost && !hasError && !needShift && <Button danger block icon={<UnlockOutlined />} onClick={() => setUnlockOpen(true)}>{tr("ปลดล็อกราคาต่ำกว่าทุน (ผู้มีสิทธิ์)")}</Button>}
              {ticketOk && lockedLines.length > 0 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ปลดล็อกโดย {0}", bill.belowCostTicket!.by)}</Typography.Text>}
              <div className={canPay ? "grid grid-cols-2 gap-2" : "grid grid-cols-1 gap-2"}>
                {canPay && <Button block onClick={() => openPay(true)} disabled={!!payBlock}>{withKey(tr("แยกจ่าย"), "pay.split")}</Button>}
                <Button block icon={<PauseCircleOutlined />} onClick={holdBill} disabled={!bill.lines.length}>{withKey(tr("พักบิล"), "bill.hold")}</Button>
              </div>
              {canPay && canDeliver && !deliveryFirst && <Button block onClick={openDelivery} disabled={!!payBlock}>{tr("บันทึกใบส่งสินค้า (ขายส่ง)")}</Button>}
              {canPay && canDeliver && deliveryFirst && <Button block icon={<WalletOutlined />} onClick={() => openPay(false)} disabled={!!payBlock}>{tr("ชำระเงินแทน (ไม่ออกใบส่งสินค้า)")}</Button>}
            </div>
          </Card>
        </Col>
      </Row>

      {/* เลือกสินค้า/หน่วย */}
      <Modal open={!!picking} focusTriggerAfterClose={false} afterClose={() => { const id = pendingFocus.current; pendingFocus.current = null; if (id) focusEl(id); else backToSearch(); }} onCancel={() => { pendingFocus.current = null; setPicking(null); backToSearch(); }} footer={<Typography.Text type="secondary">{tr("กดเลข 1–9 เลือก · Esc ปิด")}</Typography.Text>} title={picking?.product ? picking.product.nameTh : tr("เลือกสินค้า")} width={640}>
        {picking?.product ? (
          <>
            <div style={{ marginBottom: 8 }}><StockTag proId={picking.product.coreProId || picking.product.code} units={picking.units} big /></div>
            <Space wrap>
              {picking.units.map((u: Unit, i: number) => (
                <Button key={u.id} size="large" autoFocus={i === 0} onClick={() => { addLine(picking.product, picking.units, u.id, picking.qty); setPicking(null); }}>{i < 9 && <Tag>{i + 1}</Tag>}{picking.qty} {u.name}{u.factor > 1 ? ` (×${u.factor})` : ""}</Button>
              ))}
            </Space>
            {picking.units.length > 1 && (
              <div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px dashed #ddd" }}>
                <Typography.Text type="secondary">{tr("หลายหน่วยพร้อมกัน (เช่น 1 กล่อง + 1 แผง) — Tab มาที่ช่องจำนวน แล้ว Enter")}</Typography.Text>
                <Space wrap style={{ marginTop: 6 }}>
                  {picking.units.map((u: Unit) => (
                    <InputNumber key={u.id} min={0} precision={3} controls={false} style={{ width: 150 }} addonAfter={u.name} value={multiQty[u.id] ?? null}
                      onChange={(v) => setMultiQty((m) => ({ ...m, [u.id]: v as number | null }))} onPressEnter={(e) => { e.preventDefault(); addMulti(); }} />
                  ))}
                  <Button type="primary" icon={<PlusOutlined />} onClick={addMulti}>{tr("เพิ่มทุกหน่วย")}</Button>
                </Space>
              </div>
            )}
          </>
        ) : (
          <List dataSource={picking?.list || []} renderItem={(p: any, i: number) => (
            <List.Item actions={[<Button key="a" autoFocus={i === 0} icon={<PlusOutlined />} onClick={() => pickProduct(p, picking.qty)}>{tr("เลือก")}</Button>]}>
              <List.Item.Meta title={<span>{i < 9 && <Tag>{i + 1}</Tag>}{p.nameTh}{p.shelfLocation && <Tag color="blue" style={{ marginLeft: 6 }}>📍 {p.shelfLocation.name}</Tag>}</span>} description={<>{p.code} · {unitsOf(p.units).map((u) => u.name).join(" · ")}<StockTag proId={p.coreProId || p.code} units={unitsOf(p.units)} /></>} />
            </List.Item>
          )} />
        )}
      </Modal>

      {/* ชำระเงิน */}
      <Modal open={paying} onCancel={() => setPaying(false)} title={tr("รับชำระ {0} บาท", baht(totals?.total))} width={620} okText={tr("ยืนยันรับชำระ")} onOk={checkout} okButtonProps={{ disabled: remain > 0.004 || controlMissing(quote?.control, ctl) || (creditAmt > 0 && !creditSt.ok) }}>
        <ControlForm control={quote?.control} lines={bill.lines} value={ctl} onChange={setCtl} />
        <Space wrap style={{ marginBottom: 8 }}>
          {methods.map((m: any) => (
            <Button key={m.code} tabIndex={-1} onClick={() => addMethod(m.code)}>{withKey(m.name, `pay.method:${m.code}`)}</Button>
          ))}
        </Space>
        {pays.map((p, i) => {
          const m = methodOf(p.method);
          return (
            <Row key={i} gutter={6} style={{ marginBottom: 6 }} align="middle">
              <Col span={7}><Select style={{ width: "100%" }} value={p.method} options={methods.map((x: any) => ({ value: x.code, label: x.name }))} onChange={(v) => setPays((all) => all.map((x, j) => (j === i ? { ...x, method: v } : x)))} /></Col>
              <Col span={7}><InputNumber id={`pay-amt-${i}`} autoFocus={i === 0} min={0} style={{ width: "100%" }} value={p.amount} onPressEnter={() => (remain <= 0.004 ? (creditAmt > 0 && !creditSt.ok ? undefined : checkout()) : focusEl(`pay-amt-${i + 1}`))} onChange={(v) => setPays((all) => all.map((x, j) => (j === i ? { ...x, amount: v as number } : x)))} /></Col>
              <Col span={8}>{m?.kind === "credit" ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ลงบัญชีลูกหนี้ — ไม่รับเงิน")}</Typography.Text> : m?.needsRef || m?.kind !== "cash" ? <Input placeholder={m?.needsRef ? tr("เลขอ้างอิง (ต้องกรอก)") : tr("เลขอ้างอิง")} value={p.ref} status={m?.needsRef && !p.ref ? "warning" : undefined} onChange={(e) => setPays((all) => all.map((x, j) => (j === i ? { ...x, ref: e.target.value } : x)))} /> : (
                <Space size={2}>{[100, 500, 1000].map((v) => <Button key={v} size="small" onClick={() => setPays((all) => all.map((x, j) => (j === i ? { ...x, amount: v } : x)))}>{v}</Button>)}</Space>
              )}</Col>
              <Col span={2}>{pays.length > 1 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => setPays((all) => all.filter((_, j) => j !== i))} />}</Col>
            </Row>
          );
        })}
        <CreditPanel api={api} customer={bill.customer} amount={creditAmt} onState={setCreditSt} />
        {pays.some((p) => Number(p.amount) > 0 && !['cash', 'credit'].includes(methodOf(p.method)?.kind)) && (
          <div style={{ margin: "6px 0" }}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("รูปสลิปโอน (ไม่บังคับ)")}</Typography.Text>
            <ProofPicker value={slips} onChange={setSlips} max={5} />
          </div>
        )}
        {qrPayload && (
          <div style={{ display: "flex", gap: 12, alignItems: "center", margin: "8px 0" }}>
            <QRCode value={qrPayload} size={150} bordered={false} />
            <div>
              <div><b>{tr("สแกนจ่ายพร้อมเพย์ {0} บาท", baht(qrRow!.amount))}</b></div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ตรวจเงินเข้าแล้วกรอกเลขอ้างอิง — ระบบไม่ได้เชื่อมธนาคาร")}{eff.customer_display ? ` · ${tr("แสดงบนจอลูกค้าด้วย")}` : ""}</Typography.Text>
            </div>
          </div>
        )}
        <Descriptions size="small" column={1} bordered style={{ marginTop: 8 }}>
          {rounding !== 0 && <Descriptions.Item label={tr("ปัดเศษเงินสด")}>{rounding > 0 ? "+" : ""}{baht(rounding)} → {tr("รับ {0}", baht(payable))}</Descriptions.Item>}
          <Descriptions.Item label={tr("รับมา")}>{baht(received)}</Descriptions.Item>
          <Descriptions.Item label={remain > 0 ? tr("ขาดอีก") : tr("เงินทอน")}><b style={{ fontSize: 22, color: remain > 0 ? "#cf1322" : "#389e0d" }}>{baht(Math.abs(remain))}</b></Descriptions.Item>
        </Descriptions>
        <Form.Item label={tr("พนักงานขาย")} style={{ marginTop: 8, marginBottom: 0 }}>
          <Input value={seller} onChange={(e) => setSeller(e.target.value)} />
        </Form.Item>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{[hk("pay.exact") && tr("{0} = เงินสดพอดียอด", hk("pay.exact")), hk("pay.confirm") && tr("{0} หรือ Enter ในช่องเงิน = ยืนยัน", hk("pay.confirm")), tr("รับเกินยอดได้เฉพาะเงินสด (ทอน)")].filter(Boolean).join(" · ")}</Typography.Text>
      </Modal>

      {/* หลังชำระ */}
      <Modal open={!!done} onCancel={() => { setDone(null); backToSearch(); }} title={tr("ชำระแล้ว")} footer={[
        <Button key="p" type="primary" icon={<PrinterOutlined />} onClick={() => { printReceipt(done.id); setDone(null); backToSearch(); }}>{withKey(tr("พิมพ์ใบเสร็จ"), "done.print")}</Button>,
        ...(done?.hadDrugs ? [<Button key="l" onClick={() => openLabels({ saleId: done.id })}>{tr("พิมพ์ฉลากยา")}</Button>] : []),
        ...(done && done.vatMode !== "none" ? [<Button key="t" onClick={() => setTaxFor(done)}>{tr("ใบกำกับภาษีเต็มรูป")}</Button>] : []),
        <Button key="d" onClick={() => openDeliveryNote(done.id)}>{tr("พิมพ์ใบส่งสินค้า")}</Button>,
        <Button key="c" onClick={() => { setDone(null); backToSearch(); }}>{withKey(tr("ไม่พิมพ์"), "done.skip")}</Button>,
      ]}>
        {done && (
          <Descriptions column={1} size="small">
            <Descriptions.Item label={tr("เลขที่")}><b>{done.docNo}</b></Descriptions.Item>
            <Descriptions.Item label={tr("ยอด")}>{baht(done.total)}</Descriptions.Item>
            {Number(done.rounding) !== 0 && <Descriptions.Item label={tr("ปัดเศษเงินสด")}>{baht(done.rounding)}</Descriptions.Item>}
            <Descriptions.Item label={tr("เงินทอน")}><b style={{ fontSize: 28, color: "#389e0d" }}>{baht(done.change)}</b></Descriptions.Item>
            {(Number(done.pointsEarned) > 0 || Number(done.pointsRedeemed) > 0) && <Descriptions.Item label={tr("แต้ม")}>{[Number(done.pointsEarned) > 0 && tr("ได้ {0}", pts(done.pointsEarned)), Number(done.pointsRedeemed) > 0 && tr("ใช้ {0}", pts(done.pointsRedeemed))].filter(Boolean).join(" · ")}</Descriptions.Item>}
          </Descriptions>
        )}
      </Modal>

      {/* ปลดล็อกราคาต่ำกว่าทุน */}
      <Modal open={unlockOpen} title={tr("ปลดล็อกราคาต่ำกว่าทุน")} okText={tr("ปลดล็อก")} confirmLoading={unlocking} onOk={doUnlock} onCancel={() => { setUnlockOpen(false); unlockForm.resetFields(); }} destroyOnClose>
        <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ผู้มีสิทธิ์ \"ขายต่ำกว่าทุน\" ยืนยันด้วยชื่อผู้ใช้/รหัสผ่านของตัวเอง — ใช้ได้กับบิลนี้ 10 นาที บันทึกชื่อผู้ปลดล็อกในประวัติบิล")} />
        <div style={{ marginBottom: 8 }}>{lockedLines.map((x: any) => <div key={x.idx}>• {x.name} — {baht(x.unitPrice - x.discountPerUnit)}</div>)}</div>
        <Form form={unlockForm} layout="vertical" onFinish={doUnlock}>
          <Form.Item name="username" label={tr("ชื่อผู้ใช้")} rules={[{ required: true }]}><Input autoFocus autoComplete="off" /></Form.Item>
          <Form.Item name="password" label={tr("รหัสผ่าน")} rules={[{ required: true }]}><Input.Password autoComplete="new-password" onPressEnter={doUnlock} /></Form.Item>
        </Form>
      </Modal>

      {/* ปุ่มลัด */}
      <Modal open={keysOpen} onCancel={() => { setKeysOpen(false); backToSearch(); }} width={720} title={tr("ปุ่มลัด — {0}", username || "")}
        footer={[
          <Button key="p" icon={<PrinterOutlined />} onClick={() => window.print()}>{tr("พิมพ์")}</Button>,
          <Button key="e" type="primary" onClick={() => setEditKeys(true)}>{tr("ตั้งปุ่มลัดของฉัน")}</Button>,
        ]}>
        <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
          {km.user ? tr("ใช้ปุ่มที่คุณตั้งเอง") : tr("ใช้ค่าเริ่มของร้าน")}
          {" · "}{tr("↑↓ / Del / Num+− ใช้ได้เมื่อช่องค้นว่าง · Enter ในช่องจำนวน/ราคา/ส่วนลด = กลับช่องค้น · หน้าต่างเลือกหน่วยและบิลที่พัก กดเลข 1–9")}
        </Typography.Paragraph>
        <KeymapSheet km={km} />
      </Modal>
      <KeymapEditor open={editKeys} onClose={() => setEditKeys(false)} mode="me" km={km} />

      <ReturnFromPos api={api} setup={setup.data} open={returnOpen} onClose={() => { setReturnOpen(false); backToSearch(); }}
        onDone={(r) => { setReturnOpen(false); openReturnPrint(r.id); shift.reload(); backToSearch(); }} />
      <TaxInvoiceModal api={api} sale={taxFor} open={!!taxFor} onClose={() => { setTaxFor(null); backToSearch(); }} />

      {/* ร้านยา */}
      <DrugSetPicker api={api} open={setOpen} terminalId={terminalId} onClose={() => { setSetOpen(false); backToSearch(); }} onPick={addSet} />
      <Modal open={!!promoDrop} title={tr("เอาของแถมตามโปรออก — {0}", promoDrop?.name || "")} okText={tr("เอาออก")} okButtonProps={{ danger: true }} destroyOnClose onOk={saveDrop} onCancel={() => setPromoDrop(null)}>
        <Input autoFocus maxLength={300} placeholder={tr("เหตุผล เช่น ลูกค้าไม่รับ / ของแถมหมด")} value={promoDrop?.value} onChange={(e) => setPromoDrop((x) => (x ? { ...x, value: e.target.value } : x))} onPressEnter={saveDrop} />
      </Modal>
      <Modal open={!!freeEdit} title={tr("ให้เป็นของแถม — {0}", freeEdit?.name || "")} okText={tr("บันทึก")} destroyOnClose
        onCancel={() => { setFreeEdit(null); backToSearch(); }} onOk={saveFree}>
        <Input autoFocus maxLength={300} placeholder={tr("เหตุผล เช่น แถมร้านประจำ")} value={freeEdit?.value} onChange={(e) => setFreeEdit((x) => (x ? { ...x, value: e.target.value } : x))} onPressEnter={saveFree} />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ราคา 0 ตัดสต๊อกปกติ · ลงประวัติพร้อมเหตุผล · รายงานแยกเป็นต้นทุนของแถม")}</Typography.Text>
      </Modal>

      <Modal open={!!labelEdit} title={tr("วิธีใช้บนฉลาก — {0}", labelEdit?.name || "")} okText={tr("บันทึก")} destroyOnClose
        onCancel={() => { setLabelEdit(null); backToSearch(); }}
        onOk={() => { if (labelEdit) setLine(labelEdit.key, { labelUsage: labelEdit.value.trim() || null }); setLabelEdit(null); backToSearch(); }}>
        <Input.TextArea autoFocus rows={3} maxLength={500} value={labelEdit?.value} onChange={(e) => setLabelEdit((x) => (x ? { ...x, value: e.target.value } : x))}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (labelEdit) setLine(labelEdit.key, { labelUsage: labelEdit.value.trim() || null }); setLabelEdit(null); backToSearch(); } }} />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("Enter = บันทึก · Shift+Enter = ขึ้นบรรทัดใหม่ · ว่าง = ใช้วิธีใช้จากข้อมูลยา")}</Typography.Text>
      </Modal>

      {/* สมาชิก */}
      <MemberSignup api={api} open={signupOpen} initial={custText} onClose={() => { setSignupOpen(false); backToSearch(); }}
        onDone={(c) => { setSignupOpen(false); setCustomer({ id: c.id, code: c.code, name: c.displayName, legacyCode: c.legacyCode || null }); setCustOpts([]); backToSearch(); }} />
      <CustomerHistory api={api} open={histOpen} customer={bill.customer || null} legacyCode={custInfo.data?.legacyCode} onClose={() => { setHistOpen(false); backToSearch(); }}
        onAdd={(p) => { setHistOpen(false); lookup(p.productCode); }} />
      <DeliveryNoteModal api={api} open={deliveryOpen} customer={bill.customer || null} totals={totals} vatMode={bill.vatMode || eff.vat_mode} quoting={quoting} body={{ ...body, saleId: bill.saleId }} seller={seller}
        onVat={(v) => patch({ vatMode: v })} onClose={() => { setDeliveryOpen(false); backToSearch(); }}
        onDone={(r) => { setDeliveryOpen(false); setLastSaleId(r.id); resetActive(); shift.reload(); held.reload(); backToSearch(); }} />
      <HealthDrawer api={api} customer={bill.customer || null} open={healthOpen} canEdit={can("health.manage")} onClose={() => { setHealthOpen(false); backToSearch(); }} onSaved={requote} />
      <PointsDrawer api={api} customer={bill.customer || null} open={pointsOpen} canAdjust={can("loyalty.adjust")} onClose={() => { setPointsOpen(false); backToSearch(); }} onChanged={requote} />

      {/* บิลที่พัก */}
      <Drawer open={heldOpen} onClose={() => { setHeldOpen(false); backToSearch(); }} title={tr("บิลที่พักไว้ (เครื่องนี้)")} width={460}>
        <List dataSource={held.data || []} loading={held.loading} header={<Typography.Text type="secondary">{tr("กดเลข 1–9 เรียกคืน · Esc ปิด")}</Typography.Text>} renderItem={(s: any, i: number) => (
          <List.Item actions={[<Button key="r" type="primary" size="small" onClick={() => recall(s)}>{tr("เรียกคืน")}</Button>, <Button key="d" size="small" danger onClick={() => dropHeld(s)}>{tr("ลบ")}</Button>]}>
            <List.Item.Meta title={<span>{i < 9 && <Tag>{i + 1}</Tag>}{`${s.heldLabel || s.customerName || tr("ไม่มีชื่อ")} · ${baht(s.total)}`}</span>} description={`${dateTime(s.createdAt)} · ${s.createdBy} · ${tr("{0} รายการ", s.lines.length)}`} />
          </List.Item>
        )} />
      </Drawer>

      {/* กะ */}
      <Modal open={!!shiftModal} onCancel={() => { setShiftModal(null); backToSearch(); }} onOk={submitShift} afterOpenChange={(o) => o && setTimeout(() => (document.querySelector(".pos-shift-form input:not([type=hidden])") as HTMLInputElement | null)?.focus(), 0)} title={shiftModal === "open" ? tr("เปิดกะ — {0}", terminal?.code) : shiftModal === "cash" ? tr("นำเงินเข้า/ออกจากลิ้นชัก") : tr("ปิดกะ")}>
        <Form form={form} layout="vertical" className="pos-shift-form" onKeyDown={(e) => { if (e.key === "Enter" && !(e.target as HTMLElement).closest(".ant-select")) { e.preventDefault(); submitShift(); } }}>
          {shiftModal === "open" && (
            <>
              {eff.shift_mode === "template" && (
                <Form.Item name="templateId" label={tr("ช่วงกะ")} rules={[{ required: true }]}>
                  <Select options={(setup.data?.shiftTemplates || []).filter((t: any) => t.active).map((t: any) => ({ value: t.id, label: `${t.name} ${t.startTime}–${t.endTime}` }))} />
                </Form.Item>
              )}
              <Form.Item name="openingCash" label={tr("เงินทอนตั้งต้นในลิ้นชัก")}><InputNumber min={0} style={{ width: "100%" }} autoFocus /></Form.Item>
            </>
          )}
          {shiftModal === "cash" && (
            <>
              <Form.Item name="kind" label={tr("ประเภท")} rules={[{ required: true }]} initialValue="out">
                <Select options={[{ value: "in", label: tr("นำเงินเข้า (เติมเงินทอน)") }, { value: "out", label: tr("นำเงินออก (เข้าตู้เซฟ/จ่ายค่าใช้จ่าย)") }]} />
              </Form.Item>
              <Form.Item name="amount" label={tr("จำนวนเงิน")} rules={[{ required: true }]}><InputNumber min={0.01} style={{ width: "100%" }} /></Form.Item>
              <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true }]}><Input /></Form.Item>
            </>
          )}
          {shiftModal === "close" && S && (
            <>
              <Descriptions size="small" column={1} bordered style={{ marginBottom: 12 }}>
                <Descriptions.Item label={tr("บิล")}>{S.bills} ({tr("ยกเลิก {0}", S.voided)})</Descriptions.Item>
                <Descriptions.Item label={tr("ยอดขาย")}>{baht(S.total)}</Descriptions.Item>
                <Descriptions.Item label={tr("เงินสดที่ควรมี")}>{baht(S.cash.expected)} <Typography.Text type="secondary">({tr("ตั้งต้น {0} + ขาย {1} + เข้า {2} − ออก {3}", baht(S.cash.opening), baht(S.cash.sales), baht(S.cash.in), baht(S.cash.out))})</Typography.Text></Descriptions.Item>
              </Descriptions>
              <Form.Item name={["counted", "CASH"]} label={tr("เงินสดที่นับได้")} rules={[{ required: !!eff.shift_cash_count }]}><InputNumber min={0} style={{ width: "100%" }} autoFocus /></Form.Item>
              {Object.entries(S.byMethod).filter(([k]) => k !== "CASH").map(([k, v]: any) => (
                <Form.Item key={k} name={["counted", k]} label={tr("{0} (ระบบ {1}) — ว่าง = ตรงกับระบบ", v.name, baht(v.amount))}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
              ))}
              <Form.Item name="note" label={tr("หมายเหตุ")}><Input /></Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </div>
  );
}
