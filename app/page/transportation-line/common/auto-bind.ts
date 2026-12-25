// ผูกร้านเข้าสายจากเลขขึ้นต้นรหัสลูกค้า MemberSoft (VAL-0027 R26-M2 / Q-0401)
// ระบบเก่าแบ่งสายด้วยรหัสลูกค้า เช่น ลำนารายณ์ขึ้นต้น 3, ปทุมขึ้นต้น 21 — ลำดับส่งในสายมาจาก ZONE ของ MemberSoft (เช่น "12.3")
// ไฟล์นี้คิดอย่างเดียว ไม่เรียก API

export type BindLine = { tptlId: string; name: string };
export type BindCustomer = { cusId: string; code: string; name: string };
export type BindMember = { cusId: string; cusName?: string };

// ค่าเริ่มจากเลขในวงเล็บท้ายชื่อสาย เช่น "ลำนารายณ์(30)" → ["3"], "ปทุม(21)" → ["21"]
// เลขลงท้าย 0 ตั้งแต่ 30 = สายใช้ทั้งหลักแรก (30–39 → 3) ตามที่ผู้ใช้บอก · 10–19, 21–23 = ใช้ทั้งสองหลัก
export function defaultPrefixes(name: string): string[] {
  const m = name.match(/\((\d{1,3})\)\s*$/) || name.match(/\((\d{1,3})\)/);
  if (!m) return [];
  const n = m[1];
  if (n.length === 2 && n.endsWith("0") && Number(n) >= 30) return [n[0]];
  return [n];
}

export function parsePrefixes(text: string): string[] {
  return Array.from(new Set(text.split(/[\s,]+/).map((x) => x.trim()).filter((x) => /^[0-9A-Za-zก-๙]{1,6}$/.test(x))));
}

// เลขขึ้นต้นที่ยาวที่สุดชนะ (3 กับ 31 → รหัส 31xxx ไปสาย 31) · ซ้ำกันสองสาย = กำกวม
export function matchLine(code: string, prefixes: Map<string, string[]>): { tptlId: string | null; ambiguous: string[] } {
  let best = -1;
  let hits: string[] = [];
  for (const [tptlId, list] of Array.from(prefixes.entries())) {
    for (const p of list) {
      if (!code.startsWith(p)) continue;
      if (p.length > best) {
        best = p.length;
        hits = [tptlId];
      } else if (p.length === best && !hits.includes(tptlId)) hits.push(tptlId);
    }
  }
  if (hits.length === 1) return { tptlId: hits[0], ambiguous: [] };
  return { tptlId: null, ambiguous: hits };
}

// เทียบ ZONE แบบเลขหลายช่อง: "2" < "2.1" < "2.10" < "10" · ไม่มี ZONE ไปท้าย
export function compareZone(a: string | undefined, b: string | undefined): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  const pa = a.split(".").map((x) => Number(x));
  const pb = b.split(".").map((x) => Number(x));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i];
    const y = pb[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (Number.isNaN(x) || Number.isNaN(y)) {
      const c = String(a).localeCompare(String(b));
      if (c) return c;
      continue;
    }
    if (x !== y) return x - y;
  }
  return 0;
}

// อ่านไฟล์ CSV ที่มีคอลัมน์รหัสลูกค้า + ZONE (mcust.csv ของ MemberSoft หรือรายงานลูกค้าจากตัวนำเข้า) — อ่านในเบราว์เซอร์ ไม่ส่งขึ้นที่ไหน
export function parseZoneCsv(text: string): { zones: Map<string, string>; error: string | null } {
  const rows = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (rows.length < 2) return { zones: new Map(), error: "ไฟล์ว่าง" };
  const split = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out.map((x) => x.trim());
  };
  const head = split(rows[0]).map((h) => h.toUpperCase());
  const zi = head.findIndex((h) => h.includes("ZONE"));
  let ci = head.findIndex((h) => h === "ID" || h === "รหัส" || h === "รหัสลูกค้า" || h === "CODE");
  if (ci < 0) ci = head.findIndex((h) => h.includes("รหัส"));
  if (zi < 0 || ci < 0) return { zones: new Map(), error: "ไม่พบคอลัมน์รหัสลูกค้า (ID/รหัส) หรือ ZONE ในแถวหัว" };
  const zones = new Map<string, string>();
  for (const r of rows.slice(1)) {
    const c = split(r);
    const code = (c[ci] || "").trim();
    const z = (c[zi] || "").trim();
    if (code && z) zones.set(codeKey(code), z);
  }
  return { zones, error: null };
}

// รหัสตัด 0 หน้า (ระบบใหม่เก็บแบบนี้ ไฟล์ MemberSoft อาจมี 0 หน้า)
export const codeKey = (c: string) => c.trim().replace(/^0+(?=.)/, "");

export type LinePlan = {
  tptlId: string;
  name: string;
  before: BindMember[];
  after: BindMember[];
  added: BindCustomer[];
  movedIn: BindCustomer[];
  movedOut: BindMember[];
  notMatching: BindMember[]; // อยู่ในสายนี้แต่รหัสไม่ตรงเลขขึ้นต้นของสาย (คงไว้)
  changed: boolean;
};

export type BindPlan = {
  lines: LinePlan[];
  unmatched: BindCustomer[]; // ยังไม่อยู่สายไหน และรหัสไม่ตรงเลขขึ้นต้นใดเลย
  ambiguous: { customer: BindCustomer; lines: string[] }[];
  inManyLines: { customer: BindCustomer | { cusId: string; code: string; name: string }; lines: string[] }[];
  withZone: number;
};

export function planBinding(input: {
  lines: BindLine[];
  prefixes: Map<string, string[]>;
  customers: BindCustomer[];
  members: Map<string, BindMember[]>; // tptlId → ร้านในสายตอนนี้ (ตามลำดับ)
  zones?: Map<string, string>;
  move: boolean; // ย้ายร้านที่อยู่สายอื่นแต่รหัสตรงสายนี้
  resort: boolean; // เรียงลำดับใหม่ทั้งสายตาม ZONE (ไม่ติ๊ก = คงลำดับเดิม ต่อท้ายร้านใหม่)
}): BindPlan {
  const { lines, prefixes, customers, members, zones, move, resort } = input;
  const byId = new Map(customers.map((c) => [c.cusId, c]));
  const name = new Map(lines.map((l) => [l.tptlId, l.name]));
  const where = new Map<string, string[]>();
  for (const l of lines) for (const m of members.get(l.tptlId) || []) where.set(m.cusId, [...(where.get(m.cusId) || []), l.tptlId]);

  const zoneOf = (cusId: string) => {
    const c = byId.get(cusId);
    return c && zones ? zones.get(codeKey(c.code)) : undefined;
  };
  const codeOf = (cusId: string) => byId.get(cusId)?.code || "";
  const order = (a: string, b: string) => compareZone(zoneOf(a), zoneOf(b)) || codeOf(a).localeCompare(codeOf(b), undefined, { numeric: true });

  const target = new Map<string, string>(); // cusId → สายที่ควรอยู่
  const unmatched: BindCustomer[] = [];
  const ambiguous: BindPlan["ambiguous"] = [];
  for (const c of customers) {
    if (!c.code) continue;
    const m = matchLine(c.code, prefixes);
    if (m.tptlId) target.set(c.cusId, m.tptlId);
    else if (m.ambiguous.length) ambiguous.push({ customer: c, lines: m.ambiguous.map((t) => name.get(t) || t) });
    else if (!where.has(c.cusId)) unmatched.push(c);
  }

  const out: LinePlan[] = [];
  const moving = new Map<string, string>(); // cusId → สายใหม่ (เฉพาะกรณีย้าย)
  if (move) {
    for (const [cusId, t] of Array.from(target.entries())) {
      const cur = where.get(cusId);
      if (cur && !cur.includes(t)) moving.set(cusId, t);
    }
  }
  for (const l of lines) {
    const before = members.get(l.tptlId) || [];
    const has = new Set(before.map((m) => m.cusId));
    const movedOut = before.filter((m) => moving.has(m.cusId));
    const kept = before.filter((m) => !moving.has(m.cusId));
    const added: BindCustomer[] = [];
    const movedIn: BindCustomer[] = [];
    for (const [cusId, t] of Array.from(target.entries())) {
      if (t !== l.tptlId || has.has(cusId)) continue;
      const c = byId.get(cusId)!;
      if (!where.has(cusId)) added.push(c);
      else if (moving.get(cusId) === l.tptlId) movedIn.push(c);
    }
    const fresh = [...added, ...movedIn].sort((a, b) => order(a.cusId, b.cusId)).map((c) => ({ cusId: c.cusId, cusName: c.name }));
    let after = [...kept, ...fresh];
    if (resort) after = [...after].sort((a, b) => order(a.cusId, b.cusId));
    const notMatching = kept.filter((m) => {
      const t = target.get(m.cusId);
      return t !== l.tptlId;
    });
    const changed = after.length !== before.length || after.some((m, i) => m.cusId !== before[i]?.cusId);
    out.push({ tptlId: l.tptlId, name: l.name, before, after, added, movedIn, movedOut, notMatching, changed });
  }

  const inManyLines = Array.from(where.entries())
    .filter(([, ts]) => ts.length > 1)
    .map(([cusId, ts]: [string, string[]]) => ({ customer: byId.get(cusId) || { cusId, code: "", name: cusId }, lines: ts.map((t) => name.get(t) || t) }));
  const withZone = zones ? customers.filter((c) => zones.has(codeKey(c.code))).length : 0;
  return { lines: out, unmatched, ambiguous, inManyLines, withZone };
}
