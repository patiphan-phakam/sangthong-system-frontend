"use client";
// ยอดยกมาลูกหนี้จาก MemberSoft (VAL-0012 D-02: รายใบ ณ วันก่อนเปิดใช้) — เลือกไฟล์ ar-open.csv (เครื่องมือ import-membersoft ของข้อมูลหลัก)
// → ดูผลก่อน (POST /ar/opening) → นำเข้า (apply) · นำเข้าซ้ำ = ข้ามใบที่มีแล้ว
import { tr } from "@/app/lib/pif/i18n";
import { UploadOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Descriptions, Popconfirm, Space, Table, Typography, Upload, message } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, usePif, usePerms } from "@/app/lib/pif/api";
import { money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";

// CSV แบบ RFC 4180 (มีเครื่องหมายคำพูด/คอมมาในช่อง) + ตัด BOM
function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c !== "")) out.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) out.push(row);
  return out;
}
const COLS: Record<string, string> = { ชนิด: "type", เลขที่: "no", ลูกค้า: "customer", เลขอ้างอิง: "ref", วันที่: "date", ครบกำหนด: "due", ยอดเอกสาร: "billAmt", ลดหนี้: "cnAmt", ค้าง: "balance", พนักงานขาย: "salesRep" };

export default function ArOpeningPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const [file, setFile] = useState<string>();
  const [rows, setRows] = useState<any[]>([]);
  const [cutoff, setCutoff] = useState<dayjs.Dayjs | null>(null);
  const [result, setResult] = useState<any>();
  const [busy, setBusy] = useState(false);

  const load = async (f: File) => {
    const grid = parseCsv(await f.text());
    const head = (grid[0] || []).map((h) => COLS[h.trim()] || "");
    if (!head.includes("no") || !head.includes("customer") || !head.includes("balance")) { message.error(tr("ไม่ใช่ไฟล์ ar-open.csv (ต้องมีคอลัมน์ เลขที่ / ลูกค้า / ค้าง)")); return false; }
    const data = grid.slice(1).map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? "").trim()]).filter(([k]) => k)));
    setFile(f.name); setRows(data); setResult(undefined);
    return false;
  };
  const send = async (apply: boolean) => {
    setBusy(true);
    const all: any = { rows: 0, toImport: 0, bills: 0, billAmount: 0, credits: 0, creditAmount: 0, noMaster: 0, issues: [] as any[], apply };
    // ส่งทีละ 3,000 แถว (ขีดจำกัด API)
    for (let i = 0; i < rows.length; i += 3000) {
      const r = await run<any>(api.finance.post("/ar/opening", { rows: rows.slice(i, i + 3000), apply, cutoff: cutoff?.format("YYYY-MM-DD") }));
      if (!r) { setBusy(false); return; }
      for (const k of ["rows", "toImport", "bills", "billAmount", "credits", "creditAmount", "noMaster"]) all[k] = Math.round((all[k] + r[k]) * 100) / 100;
      all.issues.push(...r.issues.map((x: any) => ({ ...x, row: x.row + i })));
    }
    setBusy(false);
    setResult(all);
    if (apply) message.success(tr("นำเข้าแล้ว {0} ใบ", all.toImport));
  };

  return (
    <div>
      <PageCard title={tr("ยอดยกมาลูกหนี้ (MemberSoft)")}>
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ใช้ไฟล์ ar-open.csv ที่ได้จากการตรวจไฟล์ MemberSoft (ตัดยอด ณ วันก่อนเปิดใช้จริง) — ชนิด I-CN/X-CN หรือยอดค้างติดลบ = ใบลดหนี้ยกมา · ลูกค้าที่ยังไม่มีในข้อมูลหลัก จะนำเข้าด้วยรหัส MemberSoft และขึ้นในรายการปัญหา")} />
        <Space wrap>
          <Upload accept=".csv,text/csv" showUploadList={false} beforeUpload={load}><Button icon={<UploadOutlined />}>{tr("เลือกไฟล์ ar-open.csv")}</Button></Upload>
          {file && <Typography.Text>{file} · {tr("{0} แถว", rows.length)}</Typography.Text>}
          <DatePicker placeholder={tr("วันตัดยอด (บันทึกไว้ในประวัติ)")} value={cutoff} onChange={setCutoff} format="DD/MM/YYYY" />
          <Button disabled={!rows.length} loading={busy} onClick={() => send(false)}>{tr("ดูผลก่อน")}</Button>
          {can("ar.import") && (
            <Popconfirm title={tr("นำเข้ายอดยกมา {0} ใบ?", result?.toImport ?? 0)} disabled={!result || result.apply || !result.toImport} onConfirm={() => send(true)}>
              <Button type="primary" danger disabled={!result || result.apply || !result.toImport} loading={busy}>{tr("นำเข้า")}</Button>
            </Popconfirm>
          )}
        </Space>
      </PageCard>
      {result && (
        <PageCard title={result.apply ? tr("ผลการนำเข้า") : tr("ผลตรวจ (ยังไม่นำเข้า)")}>
          <Descriptions size="small" bordered column={3}>
            <Descriptions.Item label={tr("แถวในไฟล์")}>{result.rows}</Descriptions.Item>
            <Descriptions.Item label={tr("จะนำเข้า / นำเข้า")}>{result.toImport}</Descriptions.Item>
            <Descriptions.Item label={tr("ไม่พบลูกค้าในข้อมูลหลัก")}>{result.noMaster}</Descriptions.Item>
            <Descriptions.Item label={tr("บิล")}>{result.bills} · {money(result.billAmount)}</Descriptions.Item>
            <Descriptions.Item label={tr("ใบลดหนี้")}>{result.credits} · {money(result.creditAmount)}</Descriptions.Item>
            <Descriptions.Item label={tr("สุทธิ")}>{money(result.billAmount - result.creditAmount)}</Descriptions.Item>
          </Descriptions>
          <Table scroll={{ x: "max-content" }} size="small" style={{ marginTop: 12 }} rowKey={(r: any) => `${r.row}-${r.ref}`} dataSource={result.issues} pagination={{ pageSize: 50 }}
            columns={[{ title: tr("แถว"), dataIndex: "row", width: 80 }, { title: tr("ชนิด:เลขที่"), dataIndex: "ref" }, { title: tr("ปัญหา"), dataIndex: "issue" }]} />
        </PageCard>
      )}
    </div>
  );
}
