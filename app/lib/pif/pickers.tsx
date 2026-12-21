"use client";
// ตัวเลือกสินค้า (จาก core) และผู้ขาย (จาก purchasing) ที่ใช้ร่วมกันหลายหน้า
import { tr } from "@/app/lib/pif/i18n";
import { Select, Spin } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePif } from "./api";

export interface ProductOption {
  proId: string;
  nameThai: string;
  barcode?: string | null;
}

// ค้นสินค้าจาก core: ชื่อไทย / รหัส / บาร์โค้ด
export async function searchProducts(core: any, text: string): Promise<ProductOption[]> {
  const q = new URLSearchParams();
  q.set("query[OR][0][nameThai][contains]", text);
  q.set("query[OR][1][proId]", text);
  q.set("query[OR][2][barcode]", text);
  q.set("take", "20");
  const r = await core.get(`/api/product?${q.toString()}`);
  return (r.data?.data || []).map((p: any) => ({ proId: p.proId, nameThai: p.nameThai, barcode: p.barcode }));
}

export function ProductPicker({
  value,
  onChange,
  placeholder = tr("พิมพ์ชื่อ / รหัส / บาร์โค้ดสินค้า"),
  style,
}: {
  value?: string;
  onChange?: (proId: string, product?: ProductOption) => void;
  placeholder?: string;
  style?: React.CSSProperties;
}) {
  const api = usePif();
  const [opts, setOpts] = useState<ProductOption[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<any>(null);
  const names = useProductNames(value ? [value] : []);

  const onSearch = (text: string) => {
    clearTimeout(timer.current);
    if (!text || text.trim().length < 2) return;
    timer.current = setTimeout(async () => {
      setBusy(true);
      try {
        setOpts(await searchProducts(api.core, text.trim()));
      } catch {
        setOpts([]);
      }
      setBusy(false);
    }, 300);
  };

  const options = useMemo(() => {
    const list = opts.map((p) => ({ value: p.proId, label: `${p.proId} · ${p.nameThai}` }));
    if (value && !list.some((o) => o.value === value)) list.unshift({ value, label: `${value} · ${names[value] || ""}` });
    return list;
  }, [opts, value, names]);

  return (
    <Select
      showSearch
      value={value}
      placeholder={placeholder}
      filterOption={false}
      onSearch={onSearch}
      notFoundContent={busy ? <Spin size="small" /> : tr("พิมพ์อย่างน้อย 2 ตัวอักษร")}
      options={options}
      style={style || { width: "100%" }}
      onChange={(v) => onChange?.(v, opts.find((p) => p.proId === v))}
    />
  );
}

// เลือกสินค้าหลายตัว (เช่น สินค้าในโปร)
export function ProductMultiPicker({ value = [], onChange, style }: { value?: string[]; onChange?: (ids: string[]) => void; style?: React.CSSProperties }) {
  const api = usePif();
  const [opts, setOpts] = useState<ProductOption[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<any>(null);
  const names = useProductNames(value);
  const onSearch = (text: string) => {
    clearTimeout(timer.current);
    if (!text || text.trim().length < 2) return;
    timer.current = setTimeout(async () => {
      setBusy(true);
      try {
        setOpts(await searchProducts(api.core, text.trim()));
      } catch {
        setOpts([]);
      }
      setBusy(false);
    }, 300);
  };
  const options = useMemo(() => {
    const list = opts.map((p) => ({ value: p.proId, label: `${p.proId} · ${p.nameThai}` }));
    for (const v of value) if (!list.some((o) => o.value === v)) list.push({ value: v, label: `${v} · ${names[v] || ""}` });
    return list;
  }, [opts, value, names]);
  return (
    <Select mode="multiple" showSearch value={value} filterOption={false} onSearch={onSearch} placeholder={tr("พิมพ์ชื่อ / รหัส / บาร์โค้ดสินค้า")}
      notFoundContent={busy ? <Spin size="small" /> : tr("พิมพ์อย่างน้อย 2 ตัวอักษร")} options={options} style={style || { width: "100%" }} onChange={(v) => onChange?.(v)} />
  );
}

// หน่วยของสินค้า (จาก core) — ใช้เลือกหน่วยซื้อ + ตัวคูณเป็นหน่วยย่อย
export function useProductUnits(proId?: string) {
  const api = usePif();
  const [units, setUnits] = useState<{ unitName: string; unitNum: number }[]>([]);
  useEffect(() => {
    if (!proId) return setUnits([]); // ข้อมูลสินค้าของ core เปิดอ่านได้ไม่ต้อง login (หน้าผู้แทนใช้ด้วย)
    api.core
      .get(`/api/product-unit/products/${encodeURIComponent(proId)}`)
      .then((r) => setUnits((r.data || []).map((u: any) => ({ unitName: u.unitName, unitNum: Number(u.unitNum) || 1 }))))
      .catch(() => setUnits([]));
  }, [proId, api]);
  return units;
}

// ชื่อสินค้าตามรหัส (cache ทั้งหน้า)
const nameCache: Record<string, string> = {};
const groupCache: Record<string, string> = {}; // หมวดสินค้า (product.group ของ core) — โหลดพร้อมชื่อ
export function useProductNames(proIds: string[]) {
  const api = usePif();
  const key = Array.from(new Set(proIds.filter(Boolean))).sort().join("|");
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!key) return;
    const ids = key.split("|");
    const missing = ids.filter((id) => !(id in nameCache));
    Promise.all(
      missing.map((id) =>
        api.core
          .get(`/api/product/${encodeURIComponent(id)}`)
          .then((r) => { groupCache[id] = r.data?.group || ""; return (nameCache[id] = r.data?.nameThai || ""); })
          .catch(() => (nameCache[id] = ""))
      )
    ).then(() => setNames(Object.fromEntries(ids.map((id) => [id, nameCache[id] || ""]))));
  }, [key, api]);
  return names;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  creditDays: number;
  payMode: string;
  vat: boolean;
  minExpiryMonths: number;
  active: boolean;
  departments: { id: string; name: string; code?: string; parentId?: string | null; reps: { id: string; name: string; phone?: string; lineId?: string }[] }[];
}

export function useSuppliers() {
  const api = usePif();
  const [list, setList] = useState<Supplier[]>([]);
  const reload = async () => {
    if (!api.ready) return;
    try {
      setList((await api.purchasing.get("/suppliers")).data || []);
    } catch {
      setList([]);
    }
  };
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  const byId = useMemo(() => Object.fromEntries(list.map((s) => [s.id, s])), [list]);
  return { list, byId, reload };
}

export function SupplierSelect({
  value,
  onChange,
  allowClear,
  activeOnly = true,
  style,
}: {
  value?: string;
  onChange?: (id: string) => void;
  allowClear?: boolean;
  activeOnly?: boolean;
  style?: React.CSSProperties;
}) {
  const { list } = useSuppliers();
  return (
    <Select
      showSearch
      allowClear={allowClear}
      value={value}
      placeholder={tr("เลือกผู้ขาย")}
      optionFilterProp="label"
      style={style || { width: "100%" }}
      options={list.filter((s) => !activeOnly || s.active).map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }))}
      onChange={(v) => onChange?.(v)}
    />
  );
}

// หมวดสินค้าของ core (ใช้จัดกลุ่มในหน้าจุดสั่งซื้อ) — อ่านจาก cache ที่ useProductNames โหลดไว้
export function productGroupOf(proId: string): string {
  return groupCache[proId] || "";
}
