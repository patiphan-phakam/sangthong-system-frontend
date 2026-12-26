"use client";
// ปุ่มลัดหน้าขาย — รายการคำสั่ง + ปุ่มเริ่มต้น, แปลงปุ่มที่กด → ข้อความ ("Alt+Q", "F12", "NumpadAdd"),
// โหลด/บันทึกของแต่ละคน (service sales `/keymap`) และหน้าตั้งปุ่ม (KeymapEditor)
// ลำดับที่ใช้: ของผู้ใช้ → ค่าเริ่มของร้าน → DEFAULTS ในไฟล์นี้ — เก็บแค่คำสั่งที่เปลี่ยน
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Input, Modal, Space, Table, Tabs, Tag, Tooltip, Typography, message } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";

export type Scope = "main" | "pay" | "done";
export interface ActionDef { id: string; scope: Scope; group: string; label: string; keys: string[] }
export type Keymap = Record<string, string[]>;

// ---------- รายการคำสั่ง ----------
// หมายเหตุปุ่มเริ่มต้น: เลี่ยงปุ่มที่เบราว์เซอร์ไม่ยอมให้หน้าเว็บใช้ (Ctrl+N/T/W, Ctrl+Tab, Alt+F4) และ F5 (รีโหลด เสี่ยงบิลหาย)
export const ACTIONS: ActionDef[] = [
  { id: "help", scope: "main", group: tr("ทั่วไป"), label: tr("ดู/ตั้งปุ่มลัด"), keys: ["F1"] },
  { id: "search.focus", scope: "main", group: tr("ทั่วไป"), label: tr("ไปช่องยิงบาร์โค้ด/ค้นสินค้า"), keys: ["F3", "Escape"] },
  { id: "customer.focus", scope: "main", group: tr("ทั่วไป"), label: tr("ค้นลูกค้า"), keys: ["F2"] },
  { id: "customer.general", scope: "main", group: tr("ทั่วไป"), label: tr("เปลี่ยนเป็นลูกค้าทั่วไป"), keys: ["Alt+G"] },
  { id: "priceLevel.focus", scope: "main", group: tr("ทั่วไป"), label: tr("เลือกระดับราคา"), keys: ["Alt+K"] },
  { id: "vat.cycle", scope: "main", group: tr("ทั่วไป"), label: tr("สลับ VAT ใน/นอก/ไม่มี"), keys: ["Alt+V"] },
  { id: "bill.discount", scope: "main", group: tr("ทั่วไป"), label: tr("ส่วนลดท้ายบิล"), keys: ["Alt+B"] },
  { id: "drugset.open", scope: "main", group: tr("ร้านยา"), label: tr("ชุดยา (ใส่ทั้งชุด)"), keys: ["Alt+S"] },
  { id: "label.edit", scope: "main", group: tr("ร้านยา"), label: tr("แก้วิธีใช้บนฉลาก (รายการที่เลือก)"), keys: ["Alt+E"] },
  { id: "label.print", scope: "main", group: tr("ร้านยา"), label: tr("พิมพ์ฉลากยาของบิลนี้"), keys: ["F11"] },
  { id: "label.last", scope: "main", group: tr("ร้านยา"), label: tr("พิมพ์ฉลากยาของบิลล่าสุด"), keys: [] },
  { id: "display.open", scope: "main", group: tr("ร้านยา"), label: tr("เปิดจอลูกค้า"), keys: ["F9"] },
  { id: "member.new", scope: "main", group: tr("สมาชิก"), label: tr("เพิ่มลูกค้า / สมัครสมาชิก"), keys: ["Alt+M"] },
  { id: "points.redeem", scope: "main", group: tr("สมาชิก"), label: tr("ใช้แต้มเป็นส่วนลด"), keys: ["Alt+R"] },
  { id: "customer.history", scope: "main", group: tr("สมาชิก"), label: tr("ประวัติซื้อของลูกค้า"), keys: ["Alt+O"] },
  { id: "points.open", scope: "main", group: tr("สมาชิก"), label: tr("ดูแต้ม/ประวัติแต้มของลูกค้า"), keys: ["Alt+T"] },
  { id: "health.open", scope: "main", group: tr("สมาชิก"), label: tr("ข้อมูลสุขภาพ (แพ้ยา/โรคประจำตัว)"), keys: ["Alt+Y"] },

  { id: "line.up", scope: "main", group: tr("รายการ"), label: tr("เลือกรายการก่อนหน้า"), keys: ["ArrowUp"] },
  { id: "line.down", scope: "main", group: tr("รายการ"), label: tr("เลือกรายการถัดไป"), keys: ["ArrowDown"] },
  { id: "line.qtyInc", scope: "main", group: tr("รายการ"), label: tr("เพิ่มจำนวน +1"), keys: ["NumpadAdd"] },
  { id: "line.qtyDec", scope: "main", group: tr("รายการ"), label: tr("ลดจำนวน −1"), keys: ["NumpadSubtract"] },
  { id: "line.qty", scope: "main", group: tr("รายการ"), label: tr("แก้จำนวน"), keys: ["Alt+Q"] },
  { id: "line.unit", scope: "main", group: tr("รายการ"), label: tr("เปลี่ยนหน่วย"), keys: ["Alt+U"] },
  { id: "line.price", scope: "main", group: tr("รายการ"), label: tr("แก้ราคา"), keys: ["Alt+P"] },
  { id: "line.discount", scope: "main", group: tr("รายการ"), label: tr("ส่วนลดต่อหน่วย"), keys: ["Alt+L"] },
  { id: "line.delete", scope: "main", group: tr("รายการ"), label: tr("ลบรายการที่เลือก"), keys: ["Delete"] },

  { id: "pay", scope: "main", group: tr("บิล"), label: tr("ชำระเงิน"), keys: ["F12"] },
  { id: "pay.split", scope: "main", group: tr("บิล"), label: tr("แยกจ่าย"), keys: ["F7"] },
  { id: "bill.hold", scope: "main", group: tr("บิล"), label: tr("พักบิล"), keys: ["F4"] },
  { id: "held.open", scope: "main", group: tr("บิล"), label: tr("เปิดบิลที่พัก"), keys: ["Alt+H"] },
  { id: "bill.new", scope: "main", group: tr("บิล"), label: tr("เปิดบิลใหม่ (แท็บ)"), keys: ["Alt+N"] },
  { id: "bill.prev", scope: "main", group: tr("บิล"), label: tr("ไปบิลก่อนหน้า"), keys: ["Alt+PageUp"] },
  { id: "bill.next", scope: "main", group: tr("บิล"), label: tr("ไปบิลถัดไป"), keys: ["Alt+PageDown"] },
  { id: "bill.close", scope: "main", group: tr("บิล"), label: tr("ปิด/ล้างบิลนี้"), keys: ["Alt+X"] },
  { id: "receipt.last", scope: "main", group: tr("บิล"), label: tr("พิมพ์ใบเสร็จบิลล่าสุดซ้ำ"), keys: ["Ctrl+P"] },
  { id: "return.open", scope: "main", group: tr("บิล"), label: tr("รับคืนสินค้า (ยิง/พิมพ์เลขที่บิล)"), keys: ["Alt+J"] },

  { id: "shift.cash", scope: "main", group: tr("กะ"), label: tr("นำเงินเข้า/ออก"), keys: [] },
  { id: "shift.close", scope: "main", group: tr("กะ"), label: tr("ปิดกะ"), keys: [] },

  { id: "pay.confirm", scope: "pay", group: tr("หน้าชำระ"), label: tr("ยืนยันรับชำระ"), keys: ["F12"] },
  { id: "pay.exact", scope: "pay", group: tr("หน้าชำระ"), label: tr("เงินสดพอดียอด"), keys: ["F8"] },
  { id: "pay.cash100", scope: "pay", group: tr("หน้าชำระ"), label: tr("รับเงินสด 100"), keys: [] },
  { id: "pay.cash500", scope: "pay", group: tr("หน้าชำระ"), label: tr("รับเงินสด 500"), keys: [] },
  { id: "pay.cash1000", scope: "pay", group: tr("หน้าชำระ"), label: tr("รับเงินสด 1,000"), keys: [] },

  { id: "done.print", scope: "done", group: tr("หลังชำระ"), label: tr("พิมพ์ใบเสร็จ"), keys: ["Enter"] },
  { id: "done.skip", scope: "done", group: tr("หลังชำระ"), label: tr("ไม่พิมพ์ ขายต่อ"), keys: ["Escape"] },
];
// ช่องทางชำระ: สร้างคำสั่งตามช่องทางที่เปิดใช้ — ค่าเริ่ม Alt+1, Alt+2 … ตามลำดับ
export const methodActions = (methods: { code: string; name: string }[]): ActionDef[] =>
  methods.map((m, i) => ({ id: `pay.method:${m.code}`, scope: "pay", group: tr("ช่องทางชำระ"), label: m.name, keys: i < 9 ? [`Alt+${i + 1}`] : [] }));

// ---------- ปุ่ม ----------
// ใช้ตำแหน่งปุ่ม (e.code) — แป้นไทย/อังกฤษได้ผลเหมือนกัน
export function chordOf(e: KeyboardEvent | React.KeyboardEvent): string | null {
  const code = e.code || "";
  if (!code || /^(Control|Alt|Shift|Meta|OS)(Left|Right)?$/.test(code) || code === "CapsLock") return null;
  const key = code.replace(/^Key/, "").replace(/^Digit/, "");
  const mods = [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta"].filter(Boolean);
  return [...mods, key].join("+");
}
const NICE: Record<string, string> = {
  NumpadAdd: "Num +", NumpadSubtract: "Num −", NumpadMultiply: "Num *", NumpadDivide: "Num /", NumpadEnter: "Num Enter", NumpadDecimal: "Num .",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Escape: "Esc", Delete: "Del", Backspace: "⌫", PageUp: "PgUp", PageDown: "PgDn", Space: "Space",
  Minus: "-", Equal: "=", Slash: "/", Backslash: "\\", Period: ".", Comma: ",", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Backquote: "`",
};
export const niceChord = (c: string) => c.split("+").map((p) => NICE[p] || p.replace(/^Numpad(\d)$/, "Num $1")).join(" + ");
// ปุ่มที่เบราว์เซอร์ไม่ส่งให้หน้าเว็บ
const RESERVED = new Set(["Ctrl+N", "Ctrl+T", "Ctrl+W", "Ctrl+Shift+N", "Ctrl+Shift+T", "Ctrl+Tab", "Ctrl+Shift+Tab", "Alt+F4", "Meta+Q", "Meta+W", "Meta+T", "Meta+N", "Meta+Tab"]);
// ปุ่ม "เบา" = ไม่มี Ctrl/Alt/Meta และไม่ใช่ F1–F24/Esc — ใช้ได้เฉพาะตอนไม่ได้พิมพ์อยู่ในช่อง (หรือช่องค้นสินค้าว่าง)
export const isSoft = (c: string) => !/(^|\+)(Ctrl|Alt|Meta)\+/.test(c) && !/^(Shift\+)?(F\d{1,2}|Escape)$/.test(c);
// ห้ามตั้ง: ตัวอักษร/ตัวเลขเดี่ยวและ Enter/Tab ในหน้าขาย (ชนกับการพิมพ์ค้นหา/ยิงบาร์โค้ด)
export function chordProblem(c: string, scope: Scope): string | null {
  if (RESERVED.has(c)) return tr("เบราว์เซอร์จองปุ่มนี้ไว้ หน้าเว็บใช้ไม่ได้");
  if (c === "F5" || c === "Ctrl+R" || c === "Meta+R") return tr("ปุ่มนี้รีโหลดหน้า เสี่ยงบิลหาย");
  if (scope !== "done" && /^(Shift\+)?([A-Z0-9]|Enter|Tab|Space|Backspace|Minus|Equal|Slash|Period|Comma|Semicolon|Quote|Backquote|BracketLeft|BracketRight|Backslash|NumpadMultiply|NumpadDecimal|Numpad\d|NumpadEnter)$/.test(c))
    return tr("ปุ่มนี้ใช้พิมพ์/ยิงบาร์โค้ด — ใช้ร่วมกับ Ctrl หรือ Alt หรือใช้ปุ่ม F แทน");
  return null;
}

export const effectiveKeymap = (actions: ActionDef[], store?: Keymap | null, user?: Keymap | null): Keymap =>
  Object.fromEntries(actions.map((a) => [a.id, user?.[a.id] ?? store?.[a.id] ?? a.keys]));
// คำสั่งที่ใช้ปุ่มเดียวกันใน scope เดียวกัน
export function conflicts(actions: ActionDef[], map: Keymap): Map<string, string[]> {
  const seen = new Map<string, string[]>();
  for (const a of actions) for (const k of map[a.id] || []) {
    const id = `${a.scope}|${k}`;
    seen.set(id, [...(seen.get(id) || []), a.id]);
  }
  const out = new Map<string, string[]>();
  for (const [id, ids] of Array.from(seen.entries())) if (ids.length > 1) for (const x of ids) out.set(x, [...(out.get(x) || []), id.split("|")[1]]);
  return out;
}
// เก็บเฉพาะที่ต่างจาก base
const diff = (actions: ActionDef[], map: Keymap, base: Keymap): Keymap =>
  Object.fromEntries(actions.filter((a) => (map[a.id] || []).join(" ") !== (base[a.id] || []).join(" ")).map((a) => [a.id, map[a.id] || []]));

// ---------- โหลด/บันทึก ----------
const cacheKey = (u?: string) => `pos.keymap.${u || "_"}`;
export function useKeymap(methods: { code: string; name: string }[], username?: string) {
  const api = usePif();
  const actions = useMemo(() => [...ACTIONS, ...methodActions(methods)], [methods]);
  const [data, setData] = useState<{ user: Keymap | null; store: Keymap | null } | null>(null);
  // ใช้ค่าที่จำไว้ในเครื่องก่อน (ปุ่มใช้ได้ทันทีตอนเปิดหน้า) แล้วค่อยโหลดจาก server
  useEffect(() => {
    if (!username) return;
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey(username)) || "null");
      if (c) setData(c);
    } catch {}
  }, [username]);
  const reload = useCallback(async () => {
    if (!api.ready) return;
    const r = await api.sales.get("/keymap").catch(() => null);
    if (!r) return;
    const d = { user: r.data.user, store: r.data.store };
    setData(d);
    localStorage.setItem(cacheKey(r.data.username), JSON.stringify(d));
  }, [api]);
  useEffect(() => { reload(); }, [reload]);
  const map = useMemo(() => effectiveKeymap(actions, data?.store, data?.user), [actions, data]);
  const storeMap = useMemo(() => effectiveKeymap(actions, data?.store, null), [actions, data]);
  const systemMap = useMemo(() => effectiveKeymap(actions, null, null), [actions]);
  return { actions, map, storeMap, systemMap, user: data?.user || null, store: data?.store || null, reload };
}

// ตัวรับปุ่ม: คืน action id ที่ตรงกับปุ่มที่กดใน scope นี้
export function matchAction(e: KeyboardEvent, scope: Scope, actions: ActionDef[], map: Keymap): string | null {
  const c = chordOf(e);
  if (!c) return null;
  const a = actions.find((x) => x.scope === scope && (map[x.id] || []).includes(c));
  return a?.id || null;
}

// ---------- หน้าตั้งปุ่ม ----------
// mode "me" = ของตัวเอง (base = ค่าเริ่มของร้าน), "store" = ค่าเริ่มของร้าน (base = ค่าของระบบ)
export function KeymapEditor(props: { open: boolean; onClose: () => void; mode: "me" | "store"; km: ReturnType<typeof useKeymap> }) {
  const { open, onClose, mode, km } = props;
  const api = usePif();
  const base = mode === "me" ? km.storeMap : km.systemMap;
  const start = mode === "me" ? km.map : km.storeMap;
  const [draft, setDraft] = useState<Keymap>(start);
  const [rec, setRec] = useState<{ id: string; slot: number } | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { if (open) { setDraft(start); setRec(null); setWarn(null); setQ(""); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const scopeOf = (id: string) => km.actions.find((a) => a.id === id)?.scope || "main";

  // กำลังรอรับปุ่ม: ดักทุกปุ่ม (capture) ไม่ให้ไปทำงานอื่น
  const recRef = useRef(rec);
  recRef.current = rec;
  useEffect(() => {
    if (!rec) return;
    const h = (e: KeyboardEvent) => {
      const r = recRef.current;
      if (!r) return;
      e.preventDefault();
      e.stopPropagation();
      const c = chordOf(e);
      if (!c) return;
      const bad = chordProblem(c, scopeOf(r.id));
      if (bad) return setWarn(`${niceChord(c)}: ${bad}`);
      setWarn(null);
      setDraft((d) => {
        const cur = [...(d[r.id] || [])];
        cur[r.slot] = c;
        return { ...d, [r.id]: Array.from(new Set(cur.filter(Boolean))) };
      });
      setRec(null);
    };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, [rec]); // eslint-disable-line react-hooks/exhaustive-deps

  const clash = conflicts(km.actions, draft);
  const save = async () => {
    if (clash.size) return message.error(tr("มีปุ่มซ้ำกัน — แก้รายการสีแดงก่อน"));
    const keys = diff(km.actions, draft, base);
    const r = await run(api.sales.put(mode === "me" ? "/keymap/me" : "/keymap/default", { keys: Object.keys(keys).length ? keys : null }), tr("บันทึกปุ่มลัดแล้ว"));
    if (r) {
      await km.reload();
      onClose();
    }
  };
  const groups = Array.from(new Set(km.actions.map((a) => a.group)));
  const rows = km.actions.filter((a) => !q || tr(a.label).toLowerCase().includes(q.toLowerCase()) || (draft[a.id] || []).some((k) => niceChord(k).toLowerCase().includes(q.toLowerCase())));

  const keyCell = (a: ActionDef, slot: number) => {
    const k = (draft[a.id] || [])[slot];
    const recording = rec?.id === a.id && rec.slot === slot;
    if (recording) return <Tag color="processing" style={{ fontSize: 13, padding: "2px 8px" }}>{tr("กดปุ่มที่ต้องการ… (คลิกที่อื่น = ยกเลิก)")}</Tag>;
    return (
      <Space size={2}>
        <Button size="small" style={{ minWidth: 96, fontFamily: "monospace", ...(clash.get(a.id)?.includes(k || "") ? { borderColor: "#ff4d4f", color: "#cf1322" } : {}) }} onClick={() => { setWarn(null); setRec({ id: a.id, slot }); }}>
          {k ? niceChord(k) : <Typography.Text type="secondary">{tr("+ ตั้งปุ่ม")}</Typography.Text>}
        </Button>
        {k && <Button size="small" type="text" onClick={() => setDraft((d) => ({ ...d, [a.id]: (d[a.id] || []).filter((_, i) => i !== slot) }))}>×</Button>}
      </Space>
    );
  };

  return (
    <Modal open={open} onCancel={() => { setRec(null); onClose(); }} width={760} title={mode === "me" ? tr("ปุ่มลัดของฉัน") : tr("ปุ่มลัดค่าเริ่มของร้าน (ทุกคนที่ยังไม่ได้ตั้งเอง)")}
      footer={[
        <Button key="r" onClick={() => setDraft(base)}>{mode === "me" ? tr("คืนค่าเริ่มของร้านทั้งหมด") : tr("คืนค่าของระบบทั้งหมด")}</Button>,
        <Button key="c" onClick={onClose}>{tr("ยกเลิก")}</Button>,
        <Button key="s" type="primary" onClick={save}>{tr("บันทึก")}</Button>,
      ]}
      // คลิกที่อื่นระหว่างรอรับปุ่ม = ยกเลิกการรับ
      modalRender={(n) => <div onMouseDown={(e) => { if (rec && !(e.target as HTMLElement).closest("button")) setRec(null); }}>{n}</div>}
    >
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
        {tr("กดปุ่มในช่องแล้วกดแป้นที่ต้องการ (ใช้ร่วม Ctrl/Alt/Shift ได้) — ตั้งได้ 2 ปุ่มต่อคำสั่ง · ปุ่มเดียวกันห้ามซ้ำในหน้าเดียวกัน · ใช้ตำแหน่งแป้น แป้นไทย/อังกฤษได้ผลเหมือนกัน")}
      </Typography.Paragraph>
      {warn && <Alert type="warning" showIcon message={warn} style={{ marginBottom: 8 }} />}
      {clash.size > 0 && <Alert type="error" showIcon message={tr("ปุ่มซ้ำ: {0}", Array.from(new Set(Array.from(clash.values()).flat())).map(niceChord).join(", "))} style={{ marginBottom: 8 }} />}
      <Input.Search allowClear placeholder={tr("ค้นคำสั่ง / ปุ่ม")} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} />
      <Tabs size="small" items={groups.map((g) => ({
        key: g, label: tr(g),
        children: (
          <Table size="small" rowKey="id" pagination={false} dataSource={rows.filter((a) => a.group === g)} columns={[
            { title: tr("คำสั่ง"), render: (_: any, a: ActionDef) => <span>{tr(a.label)}{(draft[a.id] || []).join() !== (base[a.id] || []).join() && <Tooltip title={tr("ต่างจากค่าเริ่ม: {0}", (base[a.id] || []).map(niceChord).join(", ") || "-")}><Tag color="gold" style={{ marginLeft: 6 }}>{tr("แก้แล้ว")}</Tag></Tooltip>}</span> },
            { title: tr("ปุ่ม 1"), width: 210, render: (_: any, a: ActionDef) => keyCell(a, 0) },
            { title: tr("ปุ่ม 2"), width: 210, render: (_: any, a: ActionDef) => keyCell(a, 1) },
          ]} />
        ),
      }))} />
    </Modal>
  );
}

// แผ่นสรุปปุ่ม (แสดงในหน้าขาย / พิมพ์แปะเครื่อง)
export function KeymapSheet({ km }: { km: ReturnType<typeof useKeymap> }) {
  const groups = Array.from(new Set(km.actions.filter((a) => (km.map[a.id] || []).length).map((a) => a.group)));
  return (
    <div style={{ columns: 2, columnGap: 24 }}>
      {groups.map((g) => (
        <div key={g} style={{ breakInside: "avoid", marginBottom: 10 }}>
          <b>{tr(g)}</b>
          {km.actions.filter((a) => a.group === g && (km.map[a.id] || []).length).map((a) => (
            <div key={a.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}>
              <span>{tr(a.label)}</span>
              <span style={{ fontFamily: "monospace", whiteSpace: "nowrap" }}>{km.map[a.id].map(niceChord).join(" / ")}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
