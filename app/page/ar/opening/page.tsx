"use client";
// ยอดยกมาลูกหนี้จาก MemberSoft (VAL-0012 D-02: รายใบ ณ วันก่อนเปิดใช้) — เลือกไฟล์ ar-open.csv (เครื่องมือ import-membersoft ของข้อมูลหลัก)
// → ดูผลก่อน (POST /ar/opening) → นำเข้า (apply) · นำเข้าซ้ำ = ข้ามใบที่มีแล้ว
import { tr } from "@/app/lib/pif/i18n";
import { UploadOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Descriptions, Popconfirm, Progress, Space, Steps, Table, Typography, Upload, message } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, usePif, usePerms } from "@/app/lib/pif/api";
import { money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { UI } from "@/config/theme";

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
  const [sent, setSent] = useState(0); // แถวที่ส่งแล้วในรอบนี้ (แสดงความคืบหน้าตอนไฟล์ใหญ่)

  const load = async (f: File) => {
    const grid = parseCsv(await f.text());
    const head = (grid[0] || []).map((h) => COLS[h.trim()] || "");
    if (!head.includes("no") || !head.includes("customer") || !head.includes("balance")) { message.error(tr("ไฟล์ {0} ไม่ใช่ ar-open.csv — ต้องมีคอลัมน์ เลขที่ / ลูกค้า / ค้าง ในแถวแรก", f.name)); return false; }
    const data = grid.slice(1).map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? "").trim()]).filter(([k]) => k)));
    setFile(f.name); setRows(data); setResult(undefined);
    return false;
  };
  const send = async (apply: boolean) => {
    setBusy(true);
    setSent(0);
    const all: any = { rows: 0, toImport: 0, bills: 0, billAmount: 0, credits: 0, creditAmount: 0, noMaster: 0, issues: [] as any[], apply };
    // ส่งทีละ 400 แถว (ขนาดคำขอไม่เกินที่ finance รับ — ไฟล์จริงแถวยาว)
    for (let i = 0; i < rows.length; i += 400) {
      const r = await run<any>(api.finance.post("/ar/opening", { rows: rows.slice(i, i + 400), apply, cutoff: cutoff?.format("YYYY-MM-DD") }));
      if (!r) { setBusy(false); return; }
      for (const k of ["rows", "toImport", "bills", "billAmount", "credits", "creditAmount", "noMaster"]) all[k] = Math.round((all[k] + r[k]) * 100) / 100;
      all.issues.push(...r.issues.map((x: any) => ({ ...x, row: x.row + i })));
      setSent(Math.min(i + 400, rows.length));
    }
    setBusy(false);
    setResult(all);
    if (apply) message.success(tr("นำเข้าแล้ว {0} ใบ", all.toImport));
  };

  // ขั้นที่ทำถึง: 0 เลือกไฟล์ · 1 ดูผลก่อน · 2 นำเข้า · 3 เสร็จ
  const step = !rows.length ? 0 : !result ? 1 : result.apply ? 3 : 2;
  const canApply = !!result && !result.apply && result.toImport > 0;

  return (
    <div>
      <PageCard title={tr("ยอดยกมาลูกหนี้ (MemberSoft)")}>
        <Steps
          size="small" current={step} style={{ marginBottom: 16 }} responsive
          items={[{ title: tr("เลือกไฟล์") }, { title: tr("ดูผลก่อน"), description: tr("ยังไม่บันทึก") }, { title: tr("นำเข้า") }]}
        />
        <Alert
          type="info" showIcon style={{ marginBottom: 16 }}
          message={tr("ใช้ไฟล์ ar-open.csv จากการตรวจไฟล์ MemberSoft (ตัดยอด ณ วันก่อนเปิดใช้จริง)")}
          description={
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>{tr("ชนิด I-CN/X-CN หรือยอดค้างติดลบ = ใบลดหนี้ยกมา")}</li>
              <li>{tr("ลูกค้าที่ยังไม่มีในข้อมูลหลัก จะนำเข้าด้วยรหัส MemberSoft และขึ้นในรายการปัญหา")}</li>
              <li>{tr("นำเข้าซ้ำได้ — ใบที่นำเข้าแล้วจะถูกข้าม")}</li>
            </ul>
          }
        />
        <Space wrap align="center" style={{ display: "flex" }}>
          <Upload accept=".csv,text/csv" showUploadList={false} beforeUpload={load} disabled={busy}><Button icon={<UploadOutlined />} disabled={busy}>{file ? tr("เปลี่ยนไฟล์") : tr("เลือกไฟล์ ar-open.csv")}</Button></Upload>
          {file && <Typography.Text>{file} · {tr("{0} แถว", rows.length.toLocaleString())}</Typography.Text>}
        </Space>
        <Space wrap align="center" style={{ display: "flex", marginTop: 12 }}>
          <Typography.Text>{tr("วันตัดยอด")}</Typography.Text>
          <DatePicker placeholder={tr("ไม่บังคับ — เก็บไว้ในประวัติ")} value={cutoff} onChange={setCutoff} format="DD/MM/YYYY" style={{ width: 200 }} />
          <Button type={step === 1 ? "primary" : "default"} disabled={!rows.length} loading={busy && !result?.apply} onClick={() => send(false)}>{result && !result.apply ? tr("ตรวจอีกครั้ง") : tr("ดูผลก่อน")}</Button>
          {can("ar.import") ? (
            <Popconfirm
              title={tr("นำเข้ายอดยกมา {0} ใบ?", (result?.toImport ?? 0).toLocaleString())}
              description={tr("บันทึกเข้าระบบลูกหนี้จริง — นำเข้าซ้ำภายหลังจะข้ามใบที่มีแล้ว")}
              okText={tr("นำเข้า")} disabled={!canApply} onConfirm={() => send(true)}
            >
              <Button type="primary" disabled={!canApply} loading={busy && !!result && !result.apply}>{tr("นำเข้า")}</Button>
            </Popconfirm>
          ) : (
            <Typography.Text type="secondary">{tr("ต้องใช้สิทธิ์ ar.import จึงจะนำเข้าได้")}</Typography.Text>
          )}
        </Space>
        {busy && rows.length > 400 && <Progress percent={Math.round((sent / rows.length) * 100)} size="small" style={{ marginTop: 12, maxWidth: 360 }} format={() => tr("{0} / {1} แถว", sent.toLocaleString(), rows.length.toLocaleString())} />}
        {result && !result.apply && result.toImport === 0 && <Alert type="warning" showIcon style={{ marginTop: 12 }} message={tr("ไม่มีใบที่ต้องนำเข้า — ทุกใบในไฟล์นำเข้าไว้แล้ว หรือมีปัญหาทั้งหมด (ดูรายการปัญหาด้านล่าง)")} />}
        {result?.apply && <Alert type="success" showIcon style={{ marginTop: 12 }} message={tr("นำเข้าแล้ว {0} ใบ", result.toImport.toLocaleString())} description={tr("ดูยอดได้ที่หน้าลูกหนี้ต่อร้าน")} />}
      </PageCard>
      {result && (
        <PageCard title={result.apply ? tr("ผลการนำเข้า") : tr("ผลตรวจ (ยังไม่นำเข้า)")}>
          <Descriptions size="small" bordered column={{ xs: 1, sm: 2, lg: 3 }}>
            <Descriptions.Item label={tr("แถวในไฟล์")}>{result.rows.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label={result.apply ? tr("นำเข้าแล้ว") : tr("จะนำเข้า")}><b>{result.toImport.toLocaleString()}</b></Descriptions.Item>
            <Descriptions.Item label={tr("ไม่พบลูกค้าในข้อมูลหลัก")}><span style={{ color: result.noMaster > 0 ? UI.warning : undefined }}>{result.noMaster.toLocaleString()}</span></Descriptions.Item>
            <Descriptions.Item label={tr("บิล")}>{tr("{0} ใบ", result.bills.toLocaleString())} · {money(result.billAmount)}</Descriptions.Item>
            <Descriptions.Item label={tr("ใบลดหนี้")}>{tr("{0} ใบ", result.credits.toLocaleString())} · {money(result.creditAmount)}</Descriptions.Item>
            <Descriptions.Item label={tr("ยอดสุทธิ")}><b>{money(result.billAmount - result.creditAmount)}</b></Descriptions.Item>
          </Descriptions>
          <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("รายการปัญหา ({0})", result.issues.length.toLocaleString())}</Typography.Title>
          <Table scroll={{ x: "max-content" }} size="small" rowKey={(r: any) => `${r.row}-${r.ref}`} dataSource={result.issues} pagination={{ pageSize: 50, hideOnSinglePage: true }}
            locale={{ emptyText: tr("ไม่มีปัญหา — ทุกแถวนำเข้าได้") }}
            columns={[{ title: tr("แถว"), dataIndex: "row", width: 80 }, { title: tr("ชนิด:เลขที่"), dataIndex: "ref" }, { title: tr("ปัญหา"), dataIndex: "issue" }]} />
        </PageCard>
      )}
    </div>
  );
}
