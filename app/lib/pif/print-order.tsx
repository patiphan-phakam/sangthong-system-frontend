// ลำดับรายการตอนพิมพ์ (SRC-0115): ตั้งรายผู้ใช้ — ค่าเริ่ม "ตามชั้นวาง" (จุดวางขายของสินค้า) · ใช้ในหน้าพิมพ์ใบเสร็จ / ใบกำกับภาษี / ใบส่งสินค้า
// API: GET/PUT /svc/sales/keymap/print-order {order: shelf | entry | name | code} · บรรทัดมี shelf {code, name, sortOrder, slot} จาก GET /sales/:id, /tax-invoices/:id
import { tr } from "@/app/lib/pif/i18n";
import { useEffect, useState } from "react";

export type PrintOrder = "shelf" | "entry" | "name" | "code";
export const PRINT_ORDER_LABEL: Record<PrintOrder, string> = { shelf: tr("ตามชั้นวาง"), entry: tr("ตามลำดับที่คีย์"), name: tr("ตามชื่อสินค้า"), code: tr("ตามรหัสสินค้า") };

export function usePrintOrder(api: any) {
  const [order, setOrder] = useState<PrintOrder>("shelf");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!api.ready) return;
    api.sales.get("/keymap/print-order").then((r: any) => setOrder(r.data?.order || "shelf")).catch(() => null).finally(() => setReady(true));
  }, [api]);
  const change = (o: PrintOrder) => {
    setOrder(o);
    api.sales.put("/keymap/print-order", { order: o }).catch(() => null);
  };
  return { order, ready, change };
}

const cmp = (a: string, b: string) => a.localeCompare(b, "th", { numeric: true });
// ไม่มีจุดวาง = ต่อท้าย (ตามลำดับที่คีย์) · ของแถมคงอยู่ติดกับลำดับเดิมของมัน
export function sortLines<T extends { idx?: number; name?: string; productCode?: string; shelf?: { code?: string; name?: string; sortOrder?: number | null; slot?: number | null } | null }>(lines: T[], order: PrintOrder): T[] {
  const withPos = lines.map((l, i) => ({ l, i }));
  if (order === "entry") return lines;
  withPos.sort((x, y) => {
    if (order === "name") return cmp(x.l.name || "", y.l.name || "") || x.i - y.i;
    if (order === "code") return cmp(x.l.productCode || "", y.l.productCode || "") || x.i - y.i;
    const a = x.l.shelf, b = y.l.shelf;
    if (!a && !b) return x.i - y.i;
    if (!a) return 1;
    if (!b) return -1;
    return (a.sortOrder ?? 1e9) - (b.sortOrder ?? 1e9) || cmp(a.code || "", b.code || "") || (a.slot ?? 1e9) - (b.slot ?? 1e9) || x.i - y.i;
  });
  return withPos.map((x) => x.l);
}

export function PrintOrderPicker({ order, onChange }: { order: PrintOrder; onChange: (o: PrintOrder) => void }) {
  return (
    <label style={{ marginLeft: 12 }}>
      {tr("เรียงรายการ")}{" "}
      <select value={order} onChange={(e) => onChange(e.target.value as PrintOrder)}>
        {(Object.keys(PRINT_ORDER_LABEL) as PrintOrder[]).map((k) => <option key={k} value={k}>{PRINT_ORDER_LABEL[k]}</option>)}
      </select>
    </label>
  );
}
