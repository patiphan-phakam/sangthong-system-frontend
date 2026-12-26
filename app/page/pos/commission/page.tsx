"use client";
// ค่าเชียร์ (คอมมิชชั่นคนขาย) — VAL-0021 R20-P8, VAL-0022 R21-P1, VAL-0028, VAL-0029
// แท็บรายงาน: รายเดือนต่อคนเปิดบิล (ร้าน / ผู้แทนส่วนคนขาย / ผู้แทนส่วนร้าน / หักคืน / สุทธิ) → กดดูรายบรรทัด · ไม่มีสิทธิ์ commission.report = เห็นของตัวเอง
// เดือนที่ล็อก (จ่ายแล้ว) = แสดงยอด ณ ตอนล็อก ไม่คิดใหม่ · ปลดล็อกต้องมีเหตุผล · แท็บ "ล็อกยอดรายเดือน" ดูสถานะทั้งปี
// แท็บอัตรา: ตั้งต่อสินค้า × หน่วย × ช่วงวัน (ร้าน หรือ ผู้แทนบริษัท + % คนขาย) · อัตราที่เริ่มแล้วแก้ยอดไม่ได้ ปิดแล้วตั้งใหม่ (ยอดเดือนที่ผ่านมาไม่เปลี่ยน)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined, LockOutlined, PlusOutlined, UnlockOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, DatePicker, Drawer, Form, Input, InputNumber, Modal, Radio, Select, Space, Table, Tabs, Tag, Typography, message } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useRef, useState } from "react";
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { baht } from "@/app/lib/pif/pos";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";
import { StatRow } from "@/app/lib/pif/stat-row";
import { tableEmpty } from "@/app/lib/pif/table-ui";
import { NoAccess } from "@/app/lib/pif/load-state";
import { UI } from "@/config/theme";

const csvCell = (v: any) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const downloadCsv = (name: string, head: string[], rows: any[][]) => {
  const blob = new Blob(["\uFEFF" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
};
const day = (v: any) => (v ? dayjs(v).format("DD/MM/YYYY") : "-");
const STATE: Record<string, { label: string; color: string }> = {
  active: { label: tr("ใช้อยู่"), color: "green" },
  future: { label: tr("ยังไม่เริ่ม"), color: "blue" },
  ended: { label: tr("จบแล้ว"), color: "default" },
};
const money = (v: any) => <span className="tnum" style={{ color: Number(v) < 0 ? UI.danger : undefined }}>{baht(v ?? 0)}</span>;

// ล็อก / ปลดล็อกเดือน — คืน true เมื่อสำเร็จ
function askLock(api: any, month: string, net: number | null, done: () => void) {
  let note = "";
  Modal.confirm({
    title: tr("ล็อกยอดค่าเชียร์ {0} (จ่ายแล้ว)", dayjs(month + "-01").format("MM/YYYY")),
    content: (
      <div>
        <p>{tr("ยอดของเดือนนี้จะถูกเก็บไว้ตามที่เห็นตอนนี้ — บิลยกเลิก/แก้ไขภายหลังจะไม่เปลี่ยนยอดที่ล็อก")}</p>
        {net !== null && <p>{tr("สุทธิรวม")}: <b>{baht(net)}</b> {tr("บาท")}</p>}
        <Input.TextArea rows={2} maxLength={300} placeholder={tr("หมายเหตุ (ไม่บังคับ) เช่น จ่ายพร้อมเงินเดือน 30/11")} onChange={(e) => (note = e.target.value)} />
      </div>
    ),
    okText: tr("ล็อก"),
    onOk: async () => { if (await run(api.sales.post(`/commissions/periods/${month}/lock`, { note: note.trim() || undefined }), tr("ล็อกแล้ว"))) done(); },
  });
}
function askUnlock(api: any, month: string, done: () => void) {
  let reason = "";
  Modal.confirm({
    title: tr("ปลดล็อกยอดค่าเชียร์ {0}", dayjs(month + "-01").format("MM/YYYY")),
    content: (
      <div>
        <p>{tr("ปลดแล้วยอดจะคิดใหม่จากบิลปัจจุบัน — ประวัติการล็อกเดิมยังเก็บไว้")}</p>
        <Input.TextArea rows={2} maxLength={300} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />
      </div>
    ),
    okText: tr("ปลดล็อก"),
    okButtonProps: { danger: true },
    onOk: async () => {
      if (!reason.trim()) { message.error(tr("ใส่เหตุผลที่ปลดล็อก")); throw new Error("reason"); }
      if (await run(api.sales.post(`/commissions/periods/${month}/unlock`, { reason: reason.trim() }), tr("ปลดล็อกแล้ว"))) done();
    },
  });
}

function Report({ api, canAll, canManage }: { api: any; canAll: boolean; canManage: boolean }) {
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [docKind, setDocKind] = useState<string>("");
  const [seller, setSeller] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const params = { month: month.format("YYYY-MM"), docKind: docKind || undefined, seller: seller.trim() || undefined };
  const rep = useLoad<any>(() => (api.ready ? api.sales.get("/commissions/report", { params }) : null), [api, month, docKind, seller]);
  const lines = useLoad<any>(() => (api.ready && open ? api.sales.get("/commissions/lines", { params: { ...params, seller: open } }) : null), [api, open, month, docKind]);
  const d = rep.data;
  const t = d?.totals || {};
  const lk = d?.lock;
  const ym = month.format("YYYY-MM");
  const ended = ym < dayjs().format("YYYY-MM");
  const hasRep = !!(t.repSeller || t.repShop || d?.sellers?.some((s: any) => s.repSeller || s.repShop));
  const cols: any[] = [
    { title: tr("คนเปิดบิล"), dataIndex: "seller", render: (v: string) => <a onClick={() => setOpen(v)}>{v}</a> },
    { title: tr("บิล"), dataIndex: "bills", align: "right", width: 70 },
    { title: tr("ค่าเชียร์ร้าน"), dataIndex: "shop", align: "right", render: money },
    ...(hasRep ? [{ title: tr("ผู้แทน (ส่วนคนขาย)"), dataIndex: "repSeller", align: "right", render: money }, { title: tr("ผู้แทน (ส่วนร้าน)"), dataIndex: "repShop", align: "right", render: money }] : []),
    { title: tr("หักคืน"), dataIndex: "returnSeller", align: "right", render: money },
    { title: tr("สุทธิ (จ่ายคนขาย)"), dataIndex: "net", align: "right", render: (v: any) => <b>{money(v)}</b> },
  ];
  const exportCsv = () => {
    const name = `commission-${d.from}_${d.to}.csv`;
    if (canAll) downloadCsv(name, [tr("คนเปิดบิล"), tr("รหัสสินค้า"), tr("สินค้า"), tr("หน่วย"), tr("จำนวนขาย"), tr("จำนวนคืน"), tr("ค่าเชียร์ร้าน"), tr("ผู้แทน (ส่วนคนขาย)"), tr("ผู้แทน (ส่วนร้าน)"), tr("หักคืน"), tr("สุทธิ (จ่ายคนขาย)")],
      (d.products || []).map((p: any) => [p.seller, p.productCode, p.name, p.unitName, p.qtySold, p.qtyReturned, p.shop, p.repSeller, p.repShop, p.returnSeller, p.net]));
    else downloadCsv(name, [tr("คนเปิดบิล"), tr("บิล"), tr("ค่าเชียร์ร้าน"), tr("ผู้แทน (ส่วนคนขาย)"), tr("หักคืน"), tr("สุทธิ (จ่ายคนขาย)")], (d.sellers || []).map((s: any) => [s.seller, s.bills, s.shop, s.repSeller, s.returnSeller, s.net]));
  };
  const myProducts = (d?.products || []).filter((p: any) => p.seller === open);
  return (
    <div>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker picker="month" value={month} allowClear={false} format="MM/YYYY" onChange={(v) => v && setMonth(v)} />
        <Radio.Group optionType="button" disabled={!!lk} value={lk ? "" : docKind} onChange={(e) => setDocKind(e.target.value)} options={[{ value: "", label: tr("ทุกเอกสาร") }, { value: "pos", label: tr("ขายหน้าร้าน") }, { value: "delivery", label: tr("ใบส่งสินค้า") }]} />
        {canAll && <Input.Search allowClear placeholder={tr("พนักงาน (ชื่อผู้ใช้)")} style={{ width: 200 }} onSearch={setSeller} />}
        <Button icon={<DownloadOutlined />} disabled={!d?.sellers?.length} onClick={exportCsv}>{tr("ส่งออก CSV")}</Button>
        {canManage && d && !seller && (lk
          ? <Button icon={<UnlockOutlined />} onClick={() => askUnlock(api, ym, rep.reload)}>{tr("ปลดล็อก")}</Button>
          : ended && <Button type="primary" icon={<LockOutlined />} onClick={() => askLock(api, ym, docKind ? null : t.net ?? 0, rep.reload)}>{tr("ล็อกยอดเดือนนี้ (จ่ายแล้ว)")}</Button>)}
      </Space>
      {lk && <Alert type="success" showIcon icon={<LockOutlined />} style={{ marginBottom: 8 }}
        message={tr("ล็อกแล้ว (จ่ายแล้ว) โดย {0} เมื่อ {1} — ยอดในหน้านี้เป็นยอด ณ ตอนล็อก", lk.by, dateTime(lk.at))}
        description={lk.note || undefined} />}
      {lk?.changed && canAll && !seller && <Alert type="warning" showIcon style={{ marginBottom: 8 }}
        message={tr("ยอดคิดจากบิลตอนนี้ = {0} บาท (ต่างจากที่ล็อก {1}) — มีบิลยกเลิก/แก้ไขหลังล็อก ยอดที่ล็อกไม่เปลี่ยน", baht(lk.liveNet), baht(lk.liveNet - lk.net))} />}
      {d?.ownOnly && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("แสดงเฉพาะค่าเชียร์ของคุณ")} />}
      {d && !d.ratesCount && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("ยังไม่มีอัตราค่าเชียร์ที่มีผลในเดือนนี้ — ตั้งที่แท็บ อัตราค่าเชียร์")} />}
      <div style={{ marginBottom: 16 }}>
        <StatRow loading={rep.loading} items={[
          { title: tr("สุทธิจ่ายคนขาย (บาท)"), value: baht(t.net ?? 0), major: true },
          { title: tr("ค่าเชียร์ร้าน"), value: baht(t.shop ?? 0) },
          ...(hasRep ? [{ title: tr("ผู้แทน (ส่วนคนขาย)"), value: baht(t.repSeller ?? 0) }, { title: tr("ผู้แทน (ส่วนร้าน)"), value: baht(t.repShop ?? 0), hint: tr("ไม่จ่ายคนขาย") }] : []),
          { title: tr("หักคืน"), value: baht(t.returnSeller ?? 0), tone: (t.returnSeller ?? 0) < 0 ? "danger" : undefined },
        ]} />
      </div>
      <Table size="small" rowKey="seller" loading={rep.loading} dataSource={d?.sellers || []} columns={cols} pagination={{ pageSize: 100, hideOnSinglePage: true }} scroll={{ x: "max-content" }}
        locale={tableEmpty(rep, tr("ไม่มีค่าเชียร์ในเดือนนี้"))}
        summary={() => d?.sellers?.length > 1 ? (
          <Table.Summary.Row style={{ fontWeight: 600 }}>
            {cols.map((c, i) => <Table.Summary.Cell key={i} index={i} align={c.align}>{i === 0 ? tr("รวม") : c.dataIndex === "bills" ? "" : c.dataIndex ? baht(t[c.dataIndex] ?? 0) : ""}</Table.Summary.Cell>)}
          </Table.Summary.Row>
        ) : null} />
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
        {tr("ผู้ได้ค่าเชียร์ = คนเปิดบิล · นับบิลที่ชำระแล้วตามวันชำระ (ไม่นับของแถม บิลยกเลิก) · รับคืน = หักตามวันออกใบคืน ด้วยอัตรา ณ วันที่ขาย · ขายหน่วยที่ไม่มีอัตรา = คิดจากอัตราหน่วยเล็กสุดตามสัดส่วน")}
      </Typography.Paragraph>
      <Drawer open={!!open} onClose={() => setOpen(null)} width={980} title={tr("ค่าเชียร์ของ {0} · {1}", open || "", month.format("MM/YYYY"))}
        extra={<Button icon={<DownloadOutlined />} disabled={!lines.data?.rows?.length} onClick={() => downloadCsv(`commission-${open}-${month.format("YYYY-MM")}.csv`, [tr("วันที่"), tr("เลขที่บิล"), tr("ใบคืน"), tr("รหัสสินค้า"), tr("สินค้า"), tr("หน่วย"), tr("จำนวน"), tr("ค่าเชียร์ร้าน"), tr("ผู้แทน (ส่วนคนขาย)"), tr("สุทธิ")], lines.data.rows.map((r: any) => [r.day, r.docNo, r.returnNo || "", r.productCode, r.name, r.unitName, r.qty, r.shop, r.repSeller, r.net]))}>{tr("ส่งออก CSV")}</Button>}>
        {lines.data?.locked && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("เดือนนี้ล็อกแล้ว — รายบรรทัดด้านล่างคิดจากบิลตอนนี้ ยอดที่จ่ายดูที่ตารางหลัก")} />}
        {myProducts.length > 0 && (
          <Table size="small" rowKey="productId" style={{ marginBottom: 16 }} dataSource={myProducts} pagination={false} scroll={{ x: "max-content" }}
            title={() => <b>{tr("สรุปต่อสินค้า")}</b>}
            columns={[
              { title: tr("สินค้า"), render: (_: any, p: any) => <span>{p.name} <Typography.Text type="secondary">{p.productCode}</Typography.Text></span> },
              { title: tr("หน่วย"), dataIndex: "unitName", width: 80 },
              { title: tr("ขาย"), dataIndex: "qtySold", align: "right", width: 70 },
              { title: tr("คืน"), dataIndex: "qtyReturned", align: "right", width: 70, render: (v: any) => (v ? v : "-") },
              { title: tr("สุทธิ"), dataIndex: "net", align: "right", render: money },
            ]} />
        )}
        <Table size="small" rowKey={(r: any) => `${r.kind}|${r.saleId}|${r.returnNo}|${r.productCode}|${r.day}|${r.qty}`} loading={lines.loading} dataSource={lines.data?.rows || []} pagination={{ pageSize: 50, hideOnSinglePage: true }} scroll={{ x: "max-content" }}
          title={() => <b>{tr("รายบรรทัด")}</b>}
          columns={[
            { title: tr("วันที่"), dataIndex: "day", width: 100, render: day },
            { title: tr("เอกสาร"), render: (_: any, r: any) => (r.kind === "return" ? <span><Tag color="red">{tr("คืน")}</Tag>{r.returnNo} <Typography.Text type="secondary">({r.docNo})</Typography.Text></span> : <a onClick={() => window.open(`/page/pos/sales?q=${encodeURIComponent(r.docNo)}`, "_blank")}>{r.docNo}</a>) },
            { title: tr("สินค้า"), render: (_: any, r: any) => <span>{r.name} <Typography.Text type="secondary">{r.productCode}</Typography.Text></span> },
            { title: tr("จำนวน"), render: (_: any, r: any) => `${r.qty} ${r.unitName}`, align: "right" },
            { title: tr("ร้าน"), dataIndex: "shop", align: "right", render: money },
            { title: tr("ผู้แทน"), dataIndex: "repSeller", align: "right", render: money },
            { title: tr("สุทธิ"), dataIndex: "net", align: "right", render: money },
          ]} />
        {lines.data?.total > (lines.data?.rows?.length || 0) && <Typography.Text type="secondary">{tr("แสดง {0} จาก {1} บรรทัด — ส่งออก CSV ได้เฉพาะที่แสดง", lines.data.rows.length, lines.data.total)}</Typography.Text>}
      </Drawer>
    </div>
  );
}

function Rates({ api, canEdit }: { api: any; canEdit: boolean }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("current");
  const [kind, setKind] = useState<string | undefined>();
  const rates = useLoad<any[]>(() => (api.ready ? api.sales.get("/commission-rates", { params: { q: q.trim() || undefined, state, kind } }) : null), [api, q, state, kind]);
  const { byId } = useSuppliers();
  const [edit, setEdit] = useState<any>(null);
  const [opts, setOpts] = useState<any[]>([]);
  const timer = useRef<any>(null);
  const search = (text: string) => {
    clearTimeout(timer.current);
    if (text.trim().length < 2) return setOpts([]);
    timer.current = setTimeout(async () => {
      const r = await api.master.get("/products", { params: { q: text.trim(), take: 15, status: "active" } }).catch(() => null);
      setOpts((r?.data?.rows || r?.data || []).map((p: any) => ({ value: `${p.code} ${p.nameTh}`, label: `${p.code} ${p.nameTh}`, p }))); // value = ข้อความที่แสดงในช่อง (ไม่ใช่ id)
    }, 250);
  };
  const today = dayjs().format("YYYY-MM-DD");
  const started = !!edit?.id && edit.startDate <= today;
  const save = async () => {
    const e = edit;
    const body = started
      ? { endDate: e.endDate || null, note: e.note || null }
      : { productId: e.productId, unitId: e.unitId, amount: e.amount, kind: e.kind, supplierId: e.kind === "rep" ? e.supplierId : null, supplierName: e.kind === "rep" ? byId[e.supplierId]?.name || e.supplierName : null, sellerPct: e.kind === "rep" ? e.sellerPct : 100, startDate: e.startDate, endDate: e.endDate || null, note: e.note || null };
    const r = e.id ? await run(api.sales.put(`/commission-rates/${e.id}`, body), tr("บันทึกแล้ว")) : await run(api.sales.post("/commission-rates", body), tr("ตั้งค่าเชียร์แล้ว"));
    if (r) { setEdit(null); rates.reload(); }
  };
  const close = (r: any) => Modal.confirm({
    title: tr("ปิดอัตรานี้"), content: tr("{0} · {1} บาท/{2} — สิ้นสุดวันนี้ ({3}) ยอดก่อนหน้าไม่เปลี่ยน", r.productName, baht(r.amount), r.unitName, day(today)),
    onOk: async () => { if (await run(api.sales.put(`/commission-rates/${r.id}`, { endDate: today }), tr("ปิดแล้ว"))) rates.reload(); },
  });
  const units = (edit?.units || []).filter((u: any) => u.status !== "inactive" && u.canSell !== false);
  const exportCsv = () => downloadCsv(`commission-rates-${today}.csv`, [tr("รหัสสินค้า"), tr("สินค้า"), tr("หน่วย"), tr("ตัวคูณ"), tr("บาท/หน่วย"), tr("ชนิด"), tr("บริษัท"), tr("% คนขาย"), tr("เริ่ม"), tr("สิ้นสุด"), tr("สถานะ"), tr("ที่มา"), tr("หมายเหตุ")],
    (rates.data || []).map((r: any) => [r.productCode, r.productName, r.unitName, r.factor, r.amount, r.kind === "rep" ? tr("ผู้แทน") : tr("ร้าน"), r.supplierName || "", r.sellerPct, r.startDate, r.endDate || "", STATE[r.state]?.label || r.state, r.source === "membersoft" ? "MemberSoft" : tr("ตั้งในระบบ"), r.note || ""]));
  return (
    <div>
      <Space wrap style={{ marginBottom: 12 }}>
        {canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({ kind: "shop", sellerPct: 100, startDate: today, endDate: null, amount: null })}>{tr("ตั้งค่าเชียร์")}</Button>}
        <Input.Search allowClear placeholder={tr("ค้นรหัส/ชื่อสินค้า")} style={{ width: 220 }} onSearch={setQ} />
        <Radio.Group optionType="button" value={state} onChange={(e) => setState(e.target.value)} options={[{ value: "current", label: tr("ใช้อยู่ + ยังไม่เริ่ม") }, { value: "ended", label: tr("จบแล้ว") }, { value: "all", label: tr("ทั้งหมด") }]} />
        <Select allowClear placeholder={tr("ทุกชนิด")} style={{ width: 140 }} value={kind} onChange={setKind} options={[{ value: "shop", label: tr("ร้าน") }, { value: "rep", label: tr("ผู้แทนบริษัท") }]} />
        <Button icon={<DownloadOutlined />} disabled={!rates.data?.length} onClick={exportCsv}>{tr("ส่งออก CSV")}</Button>
      </Space>
      <Table size="small" rowKey="id" loading={rates.loading} dataSource={rates.data || []} pagination={{ pageSize: 50, hideOnSinglePage: true }} scroll={{ x: "max-content" }}
        locale={tableEmpty(rates, tr("ยังไม่มีอัตราค่าเชียร์"))}
        columns={[
          { title: tr("สินค้า"), render: (_: any, r: any) => <span>{r.productName} <Typography.Text type="secondary">{r.productCode}</Typography.Text></span> },
          { title: tr("ค่าเชียร์"), align: "right", render: (_: any, r: any) => <span className="tnum">{baht(r.amount)} / {r.unitName}</span> },
          { title: tr("ชนิด"), render: (_: any, r: any) => (r.kind === "rep" ? <span><Tag color="purple">{tr("ผู้แทน")}</Tag>{r.supplierName} · {tr("คนขาย {0}%", Number(r.sellerPct))}</span> : <Tag>{tr("ร้าน")}</Tag>) },
          { title: tr("ช่วงวัน"), render: (_: any, r: any) => `${day(r.startDate)} – ${r.endDate ? day(r.endDate) : tr("ไม่มีวันหมด")}` },
          { title: tr("สถานะ"), render: (_: any, r: any) => <span><Tag color={STATE[r.state]?.color}>{STATE[r.state]?.label || r.state}</Tag>{r.source === "membersoft" && <Tag color="gold">MemberSoft</Tag>}</span> },
          { title: tr("หมายเหตุ"), dataIndex: "note", ellipsis: true, width: 200 },
          { title: tr("แก้ล่าสุด"), render: (_: any, r: any) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.updatedBy || r.createdBy} · {dateTime(r.updatedAt || r.createdAt)}</Typography.Text> },
          ...(canEdit ? [{ title: "", width: 120, render: (_: any, r: any) => r.state !== "ended" && (
            <Space size={4}>
              <Button size="small" onClick={() => setEdit({ ...r, amount: Number(r.amount), sellerPct: Number(r.sellerPct), unitId: undefined })}>{tr("แก้")}</Button>
              {r.state === "active" && <Button size="small" danger onClick={() => close(r)}>{tr("ปิด")}</Button>}
            </Space>
          ) }] : []),
        ]} />
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} okButtonProps={{ disabled: !edit || (!started && (!edit.productId || (!edit.id && !edit.unitId) || !(edit.amount > 0) || (edit.kind === "rep" && !edit.supplierId))) }} width={620}
        title={edit?.id ? (started ? tr("ปิด / แก้วันสิ้นสุด") : tr("แก้ค่าเชียร์ (ยังไม่เริ่ม)")) : tr("ตั้งค่าเชียร์")}>
        {edit && (
          <Form layout="vertical">
            {started && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("อัตรานี้เริ่มมีผลแล้ว แก้ได้แค่วันสิ้นสุดและหมายเหตุ — ต้องการเปลี่ยนยอด ให้ปิดอัตรานี้แล้วตั้งใหม่")} />}
            <Form.Item label={tr("สินค้า")} required>
              {edit.id ? <span>{edit.productName} <Typography.Text type="secondary">{edit.productCode}</Typography.Text></span> : (
                <AutoComplete style={{ width: "100%" }} options={opts} onSearch={search} placeholder={tr("พิมพ์รหัสหรือชื่อสินค้า อย่างน้อย 2 ตัว")}
                  value={edit.productText ?? ""}
                  // พิมพ์ใหม่ = ยกเลิกสินค้าที่เลือกไว้ (กันบันทึกสินค้าเดิมทั้งที่ช่องแสดงคำอื่น)
                  onChange={(v: string) => setEdit((e: any) => (v === e.productText ? e : { ...e, productText: v, productId: undefined, unitId: undefined, units: [] }))}
                  onSelect={(_: any, o: any) => {
                    const us = (o.p.units || []).filter((u: any) => u.status !== "inactive" && u.canSell !== false);
                    const unitId = (us.find((u: any) => u.isDefaultSale) || (us.length === 1 ? us[0] : null))?.id;
                    setEdit((e: any) => ({ ...e, productText: o.label, productId: o.p.id, productName: o.p.nameTh, productCode: o.p.code, units: o.p.units || [], unitId }));
                  }} />
              )}
            </Form.Item>
            <Space wrap align="start">
              <Form.Item label={tr("หน่วย")} required>
                {started || (edit.id && !edit.units) ? <span>{edit.unitName}</span> : (
                  <Select style={{ width: 180 }} value={edit.unitId} placeholder={edit.id ? edit.unitName : undefined} onChange={(v) => setEdit({ ...edit, unitId: v })}
                    options={units.map((u: any) => ({ value: u.id, label: `${u.label || u.name || u.uom?.nameTh} (×${Number(u.factorToBase)})` }))} />
                )}
              </Form.Item>
              <Form.Item label={tr("บาทต่อหน่วย")} required>
                <InputNumber min={0.01} max={100000} step={1} disabled={started} value={edit.amount} onChange={(v) => setEdit({ ...edit, amount: v })} style={{ width: 140 }} />
              </Form.Item>
            </Space>
            {edit.id && !started && !edit.units && <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: -12 }}>{tr("เปลี่ยนหน่วยไม่ได้ในหน้าแก้ — ตั้งใหม่แทน")}</Typography.Paragraph>}
            <Form.Item label={tr("ใครให้ค่าเชียร์")}>
              <Radio.Group disabled={started} value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })} options={[{ value: "shop", label: tr("ร้าน (คนขายได้เต็ม)") }, { value: "rep", label: tr("ผู้แทนบริษัท (แบ่งคนขาย/ร้าน)") }]} />
            </Form.Item>
            {edit.kind === "rep" && (
              <Space wrap align="start">
                <Form.Item label={tr("บริษัท")} required><SupplierSelect value={edit.supplierId} onChange={(v) => setEdit({ ...edit, supplierId: v })} style={{ width: 280 }} /></Form.Item>
                <Form.Item label={tr("% ให้คนขาย")} extra={tr("ที่เหลือเป็นของร้าน")}><InputNumber min={0} max={100} disabled={started} value={edit.sellerPct} onChange={(v) => setEdit({ ...edit, sellerPct: v ?? 0 })} style={{ width: 100 }} /></Form.Item>
              </Space>
            )}
            <Space wrap align="start">
              <Form.Item label={tr("เริ่ม")} extra={!started ? tr("ย้อนหลังไม่ได้") : undefined}>
                <DatePicker format="DD/MM/YYYY" disabled={started} allowClear={false} value={dayjs(edit.startDate)} disabledDate={(d) => d.isBefore(dayjs(), "day")} onChange={(v) => v && setEdit({ ...edit, startDate: v.format("YYYY-MM-DD") })} />
              </Form.Item>
              <Form.Item label={tr("สิ้นสุด (รวมวันนั้น)")} extra={tr("ว่าง = ไม่มีวันหมด")}>
                <DatePicker format="DD/MM/YYYY" value={edit.endDate ? dayjs(edit.endDate) : null} disabledDate={(d) => d.isBefore(started ? dayjs().subtract(1, "day") : dayjs(edit.startDate), "day")} onChange={(v) => setEdit({ ...edit, endDate: v ? v.format("YYYY-MM-DD") : null })} />
              </Form.Item>
            </Space>
            <Form.Item label={tr("หมายเหตุ")}><Input maxLength={300} value={edit.note || ""} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}

function Periods({ api, canManage }: { api: any; canManage: boolean }) {
  const [year, setYear] = useState<Dayjs>(dayjs());
  const per = useLoad<any>(() => (api.ready ? api.sales.get("/commissions/periods", { params: { year: year.format("YYYY") } }) : null), [api, year]);
  const cols: any[] = [
    { title: tr("เดือน"), dataIndex: "month", width: 100, render: (v: string) => dayjs(v + "-01").format("MM/YYYY") },
    { title: tr("สถานะ"), dataIndex: "locked", width: 150, render: (v: boolean, r: any) => v ? <Tag color="green" icon={<LockOutlined />}>{tr("ล็อกแล้ว (จ่ายแล้ว)")}</Tag> : r.history.length ? <Tag color="orange">{tr("ปลดล็อกแล้ว")}</Tag> : <Tag>{tr("ยังไม่ล็อก")}</Tag> },
    { title: tr("สุทธิที่ล็อก"), dataIndex: "net", align: "right", width: 130, render: (v: any) => (v === null ? "-" : money(v)) },
    { title: tr("โดย"), dataIndex: "by", width: 120, render: (v: any) => v || "-" },
    { title: tr("เมื่อ"), dataIndex: "at", width: 150, render: (v: any) => (v ? dateTime(v) : "-") },
    { title: tr("หมายเหตุ / เหตุผล"), dataIndex: "note", ellipsis: true, render: (v: any) => v || "" },
    ...(canManage ? [{ title: "", key: "act", width: 120, render: (_: any, r: any) => r.locked
      ? <Button size="small" icon={<UnlockOutlined />} onClick={() => askUnlock(api, r.month, per.reload)}>{tr("ปลดล็อก")}</Button>
      : r.canLock ? <Button size="small" type="primary" icon={<LockOutlined />} onClick={() => askLock(api, r.month, null, per.reload)}>{tr("ล็อก")}</Button> : null }] : []),
  ];
  return (
    <div>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker picker="year" value={year} allowClear={false} onChange={(v) => v && setYear(v)} />
      </Space>
      <Table size="small" rowKey="month" loading={per.loading} dataSource={per.data?.months || []} columns={cols} pagination={false} scroll={{ x: "max-content" }} locale={tableEmpty(per, tr("ไม่มีข้อมูล"))}
        expandable={{ rowExpandable: (r: any) => r.history.length > 0, expandedRowRender: (r: any) => (
          <Table size="small" rowKey={(h: any) => h.at} pagination={false} dataSource={r.history} columns={[
            { title: tr("การทำ"), dataIndex: "action", width: 110, render: (v: string) => (v === "lock" ? <Tag color="green">{tr("ล็อก")}</Tag> : <Tag color="orange">{tr("ปลดล็อก")}</Tag>) },
            { title: tr("สุทธิ"), dataIndex: "net", align: "right", width: 120, render: (v: any) => (v === null ? "-" : money(v)) },
            { title: tr("โดย"), dataIndex: "by", width: 120 },
            { title: tr("เมื่อ"), dataIndex: "at", width: 150, render: (v: any) => dateTime(v) },
            { title: tr("หมายเหตุ / เหตุผล"), dataIndex: "note", render: (v: any) => v || "" },
          ]} />
        ) }} />
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
        {tr("ล็อกได้เฉพาะเดือนที่จบแล้ว · เดือนที่ล็อกแสดงยอด ณ ตอนล็อกทุกที่ (รวมที่พนักงานเห็นของตัวเอง) · ปลดล็อกต้องใส่เหตุผล ประวัติเก็บไว้ทั้งหมด")}
      </Typography.Paragraph>
    </div>
  );
}

export default function CommissionPage() {
  const api = usePif();
  const { can, loaded } = usePerms("sales");
  if (loaded && !can("pos.sell")) return <PageCard title={tr("ค่าเชียร์")}><NoAccess what={tr("ค่าเชียร์")} perm="pos.sell" /></PageCard>;
  return (
    <PageCard title={tr("ค่าเชียร์")}>
      <Tabs items={[
        { key: "report", label: tr("ค่าเชียร์รายเดือน"), children: <Report api={api} canAll={can("commission.report")} canManage={can("commission.manage")} /> },
        { key: "rates", label: tr("อัตราค่าเชียร์"), children: <Rates api={api} canEdit={can("commission.manage")} /> },
        ...(can("commission.report") ? [{ key: "periods", label: tr("ล็อกยอดรายเดือน"), children: <Periods api={api} canManage={can("commission.manage")} /> }] : []),
      ]} />
    </PageCard>
  );
}
