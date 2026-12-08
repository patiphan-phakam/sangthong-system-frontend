// ห่อข้อความภาษาไทยในไฟล์หน้าเว็บด้วย tr("…") อัตโนมัติ (ระบบ 2 ภาษา) แล้วดึงข้อความทั้งหมดไปไว้ใน app/lib/pif/i18n-en.json
// ใช้: node scripts/i18n-wrap.mjs <ไฟล์หรือโฟลเดอร์...>   (รันซ้ำได้ — ข้ามข้อความที่ห่อแล้ว)
//      node scripts/i18n-wrap.mjs --extract-only <...>   (ไม่แก้ไฟล์ แค่อัปเดตรายการคำ)
// ไม่ห่อ: key ของ object, ค่าที่ใช้เปรียบเทียบ (=== / case), property ชื่อ value/key/code/id/dataIndex/reason/kind/channel, import
import fs from 'fs';
import path from 'path';
import ts from 'typescript';

const THAI = /[฀-๿]/;
const SKIP_PROPS = new Set(['value', 'key', 'code', 'id', 'dataIndex', 'reason', 'kind', 'channel', 'rowKey', 'name']);
const args = process.argv.slice(2);
const extractOnly = args.includes('--extract-only');
const targets = args.filter((a) => !a.startsWith('--'));
const DICT = path.resolve('app/lib/pif/i18n-en.json');

function files(p) {
  const st = fs.statSync(p);
  if (st.isFile()) return /\.(tsx?|mjs)$/.test(p) ? [p] : [];
  return fs.readdirSync(p).flatMap((f) => files(path.join(p, f)));
}

const isTrCall = (n) => n && ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'tr';

// ข้อความ JSX ตามกฎของ React: ตัดบรรทัด/ช่องว่างหัวท้ายบรรทัด แล้วต่อด้วยช่องว่าง
function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  let out = '';
  lines.forEach((line, i) => {
    let l = line.replace(/\t/g, ' ');
    if (i !== 0) l = l.replace(/^[ ]+/, '');
    if (i !== lines.length - 1) l = l.replace(/[ ]+$/, '');
    if (l) out += (out && i !== 0 ? ' ' : '') + l;
  });
  return out;
}

function skipLiteral(node) {
  const p = node.parent;
  if (!p) return true;
  if (isTrCall(p)) return true;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p)) return true;
  if (ts.isPropertyAssignment(p) && p.name === node) return true;
  if (ts.isPropertyAssignment(p) && p.initializer === node && ts.isIdentifier(p.name) && SKIP_PROPS.has(p.name.text)) return true;
  if (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken].includes(p.operatorToken.kind)) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === node) return true;
  if (ts.isJsxAttribute(p) && SKIP_PROPS.has(p.name.getText())) return true;
  if (ts.isLiteralTypeNode(p)) return true;
  // includes("…") / indexOf("…") — มักเป็นการเทียบค่า
  if (ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression) && ['includes', 'indexOf', 'startsWith', 'endsWith', 'get', 'has'].includes(p.expression.name.text)) return true;
  return false;
}

// โหนดที่ต้องห่อและยังไม่มีลูกที่ต้องห่อ (ทำจากในออกนอก รันหลายรอบ)
function needs(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return THAI.test(node.text) && !skipLiteral(node);
  if (ts.isJsxText(node)) return THAI.test(node.text);
  if (ts.isTemplateExpression(node)) {
    if (isTrCall(node.parent) || skipLiteral(node)) return false;
    return THAI.test(node.head.text) || node.templateSpans.some((s) => THAI.test(s.literal.text));
  }
  return false;
}
function hasPendingChild(node) {
  let found = false;
  node.forEachChild((c) => {
    if (found) return;
    if (needs(c) || hasPendingChild(c)) found = true;
  });
  return found;
}

const keys = new Set();
const q = (s) => JSON.stringify(s);
function collectKeys(src, file) {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (n) => {
    if (isTrCall(n) && n.arguments[0] && (ts.isStringLiteral(n.arguments[0]) || ts.isNoSubstitutionTemplateLiteral(n.arguments[0]))) keys.add(n.arguments[0].text);
    n.forEachChild(visit);
  };
  visit(sf);
}

function transform(src, file) {
  for (let round = 0; round < 8; round++) {
    const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const edits = [];
    const visit = (n) => {
      if (needs(n) && !hasPendingChild(n)) {
        const start = n.getStart(sf), end = n.getEnd();
        if (ts.isJsxText(n)) {
          const raw = n.text;
          const norm = jsxText(raw);
          if (!norm.trim()) return;
          const lead = /^\s/.test(norm) ? '{" "}' : '';
          const trail = /\s$/.test(norm) ? '{" "}' : '';
          edits.push({ start: n.pos, end, text: `${lead}{tr(${q(norm.trim())})}${trail}` });
        } else if (ts.isTemplateExpression(n)) {
          let s = n.head.text;
          const exprs = [];
          n.templateSpans.forEach((sp, i) => { s += `{${i}}` + sp.literal.text; exprs.push(sp.expression.getText(sf)); });
          edits.push({ start, end, text: `tr(${q(s)}, ${exprs.join(', ')})` });
        } else {
          const inAttr = ts.isJsxAttribute(n.parent);
          edits.push({ start, end, text: inAttr ? `{tr(${q(n.text)})}` : `tr(${q(n.text)})` });
        }
        return;
      }
      n.forEachChild(visit);
    };
    visit(sf);
    if (!edits.length) break;
    edits.sort((a, b) => b.start - a.start);
    for (const e of edits) src = src.slice(0, e.start) + e.text + src.slice(e.end);
  }
  if (/\btr\(/.test(src) && !/import \{[^}]*\btr\b[^}]*\} from ["']@\/app\/lib\/pif\/i18n["']/.test(src) && !file.endsWith('i18n.ts')) {
    // แทรก import หลัง "use client" / คอมเมนต์หัวไฟล์
    const m = src.match(/^(\s*["']use client["'];?\s*\n)?((?:\/\/[^\n]*\n)*)/);
    const at = m ? m[0].length : 0;
    src = src.slice(0, at) + `import { tr } from "@/app/lib/pif/i18n";\n` + src.slice(at);
  }
  return src;
}

const changed = [];
const conflicts = [];
for (const f of targets.flatMap(files).filter((f) => !/(i18n.ts|lang-switch.tsx)$/.test(f))) {
  let src = fs.readFileSync(f, 'utf8');
  if (!extractOnly && THAI.test(src)) {
    if (/\b(const|let|var|function)\s+tr\b|\(\s*tr\s*[,)]/.test(src)) { conflicts.push(f); continue; }
    const out = transform(src, f);
    if (out !== src) { fs.writeFileSync(f, out); changed.push(f); src = out; }
  }
  collectKeys(src, f);
}
const dict = fs.existsSync(DICT) ? JSON.parse(fs.readFileSync(DICT, 'utf8')) : {};
let added = 0;
for (const k of keys) if (!(k in dict)) { dict[k] = ''; added++; }
const sorted = Object.fromEntries(Object.keys(dict).sort().map((k) => [k, dict[k]]));
fs.writeFileSync(DICT, JSON.stringify(sorted, null, 1) + '\n');
console.log(`แก้ ${changed.length} ไฟล์ · คำในพจนานุกรม ${Object.keys(sorted).length} (ใหม่ ${added}) · ยังไม่แปล ${Object.values(sorted).filter((v) => !v).length}`);
if (conflicts.length) console.log('ข้าม (มีตัวแปรชื่อ tr):', conflicts.join(', '));
