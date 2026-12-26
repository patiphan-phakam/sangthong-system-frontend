"use client";
// สรุปรับสินค้ารายวัน + ค้นย้อนหลังตามสินค้า/บริษัท พร้อมรูป (กดดูเป็นป๊อปอัป) และพิมพ์ได้ — พี่แจ็ค 2026-11-21/26
import { tr } from "@/app/lib/pif/i18n";
import { PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Modal, Space, Statistic, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { ProductPicker, SupplierSelect, useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { Photos, PhotoUpload } from "@/app/lib/pif/returns-ui";
import { ReceiptDrawer } from "./receipt-drawer";

const KINDS: [string, string][] = [["product", tr("ของที่รับ")], ["invoice", tr("บิล")], ["location", tr("ที่เก็บ")]];

const REVIEW: Record<string, [string, string]> = { wait_check: [tr("รอตรวจ"), "orange"], wait_approve: [tr("รออนุมัติราคา"), "gold"], checked: [tr("ตรวจแล้ว"), "green"], approved: [tr("อนุมัติแล้ว"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"] };

export function ReceiptReport() {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const { byId } = useSuppliers();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs(), dayjs()]);
  const [supplierId, setSupplierId] = useState<string>();
  const [proId, setProId] = useState<string>();
  const [adding, setAdding] = useState<any>(null);
  const [files, setFiles] = useState<string[]>([]);
  const [printing, setPrinting] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const from = range[0].format("YYYY-MM-DD"), to = range[1].format("YYYY-MM-DD");
  const list = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/receipts", { params: { from, to, supplierId, proId } }) : null),
    [api, from, to, supplierId, proId]
  );
  // 1 แถว = 1 รายการสินค้า; รูปแสดงที่แถวแรกของใบรับ
  const rows = useMemo(
    () => (list.data || []).flatMap((g: any) => g.lines.filter((l: any) => !proId || l.proId === proId).map((l: any, i: number) => ({ ...l, g, first: i === 0 }))),
    [list.data, proId]
  );
  const names = useProductNames(rows.map((r: any) => r.proId));
  const total = rows.reduce((t: number, r: any) => t + Number(r.amount || 0), 0);

  // พิมพ์ทุกแถว (ปิดการแบ่งหน้า) รอรูปโหลดก่อน
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done, { once: true });
    const t = setTimeout(() => window.print(), 2000);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); };
  }, [printing]);

  const saveFiles = async () => {
    if (!files.length) return;
    if (await run(api.purchasing.post(`/receipts/${adding.id}/location-photos`, { fileIds: files }), tr("แนบรูปที่จัดเก็บแล้ว"))) {
      setAdding(null);
      setFiles([]);
      list.reload();
    }
  };

  return (
    <>
      <style>{`@media print { .ant-layout-sider, .ant-layout-header, .ant-tabs-nav, .no-print, .ant-pagination { display: none !important; } .ant-layout-content { margin: 0 !important; } .ant-table-content { overflow: visible !important; } .ant-table table { width: 100% !important; font-size: 10px; } @page { size: A4 landscape; margin: 8mm; } }`}</style>
      <Space wrap className="no-print" style={{ marginBottom: 12 }}>
        <DatePicker.RangePicker
          format="DD/MM/YYYY"
          allowClear={false}
          value={range}
          onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])}
          presets={[
            { label: tr("วันนี้"), value: [dayjs(), dayjs()] },
            { label: tr("เมื่อวาน"), value: [dayjs().subtract(1, "day"), dayjs().subtract(1, "day")] },
            { label: tr("30 วัน"), value: [dayjs().subtract(30, "day"), dayjs()] },
            { label: tr("1 ปี"), value: [dayjs().subtract(1, "year"), dayjs()] },
            { label: tr("2 ปี"), value: [dayjs().subtract(2, "year"), dayjs()] },
          ]}
        />
        <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 300 }} />
        <ProductPicker value={proId} onChange={setProId} style={{ width: 340 }} placeholder={tr("ค้นตามสินค้า")} />
        {proId && <a onClick={() => setProId(undefined)}>{tr("ล้างสินค้า")}</a>}
        <Button icon={<PrinterOutlined />} loading={printing} onClick={() => setPrinting(true)}>{tr("พิมพ์ / PDF")}</Button>
      </Space>
      <Typography.Title level={5} style={{ marginTop: 0 }}>{tr("รายงานรับสินค้าเข้าคลัง")}{" "}{day(from)}{from === to ? "" : ` – ${day(to)}`}{supplierId ? ` · ${byId[supplierId]?.name || ""}` : ""}
      </Typography.Title>
      {(list.data?.length || 0) >= 1000 && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("แสดงได้สูงสุด 1,000 ใบรับ — เลือกช่วงวันที่ให้แคบลง หรือกรองบริษัท/สินค้า")} />}
      <Space size={32} style={{ marginBottom: 8 }}>
        <Statistic title={tr("ใบรับ")} value={list.data?.length || 0} />
        <Statistic title={tr("รายการ")} value={rows.length} />
        <Statistic title={tr("มูลค่าตาม Invoice (ก่อน VAT)")} value={total} precision={2} />
      </Space>
      <Table
        rowKey="id"
        size="small"
        loading={list.loading}
        dataSource={rows}
        scroll={printing ? undefined : { x: 1500 }}
        pagination={printing ? false : { pageSize: 30 }}
        columns={[
          { title: tr("เวลา / ใบรับ"), width: 150, render: (_, r: any) => <>{dateTime(r.g.receivedAt)}<div><a className="no-print-link" onClick={() => setOpenId(r.g.id)}>{r.g.no}</a></div>{r.first && r.g.editCount > 0 && <Tag color="orange">{tr("แก้ {0} ครั้ง", r.g.editCount)}</Tag>}</> },
          { title: tr("บริษัท"), width: 180, render: (_, r: any) => byId[r.g.supplierId]?.name || "-" },
          { title: tr("PO / บิล"), width: 140, render: (_, r: any) => <><Link href={`/page/purchasing/pos/${r.g.poId}`}>{r.g.po?.no}</Link><div>{r.g.invoiceNo || "-"}</div></> },
          { title: tr("สินค้า"), width: 220, render: (_, r: any) => <>{names[r.proId] || r.proId}<div style={{ fontSize: 12, color: "#888" }}>{r.proId} · {tr("ล็อต")}{" "}{r.lotNo}{" "}{tr("· หมดอายุ")}{" "}{day(r.expDate)}</div></> },
          { title: tr("จำนวน"), width: 110, align: "right", render: (_, r: any) => <>{qty(Number(r.qtyBase) / (r.unitNum || 1))} {r.unitName}{r.unitNum > 1 && <div style={{ fontSize: 12, color: "#888" }}>{qty(r.qtyBase)}{" "}{tr("ชิ้น")}</div>}</> },
          { title: tr("มูลค่า"), width: 100, align: "right", render: (_, r: any) => money(r.amount) },
          { title: tr("ที่จัดเก็บ"), width: 90, dataIndex: "locationCode" },
          { title: tr("ผู้รับ / อนุมัติ"), width: 120, render: (_, r: any) => <>{r.g.receivedBy}{r.g.approvedBy && <div style={{ fontSize: 12, color: "#888" }}>{tr("อนุมัติ")}{" "}{r.g.approvedBy}</div>}{r.g.checkedBy && <div style={{ fontSize: 12, color: "#888" }}>{tr("ตรวจ")}{" "}{r.g.checkedBy}</div>}{REVIEW[r.g.reviewStatus] && <Tag color={REVIEW[r.g.reviewStatus][1]}>{REVIEW[r.g.reviewStatus][0]}</Tag>}</> },
          {
            title: tr("รูป (กดเพื่อขยาย)"),
            width: 330,
            render: (_, r: any) =>
              !r.first ? <Typography.Text type="secondary">{tr("ใบเดียวกัน")}</Typography.Text> : (
                <Space direction="vertical" size={4}>
                  {KINDS.map(([k, label]) => {
                    const ids = r.g.photos.filter((p: any) => p.kind === k).map((p: any) => p.fileId);
                    return <Space key={k} align="start"><Tag color={ids.length ? "green" : "default"}>{label}</Tag>{ids.length ? <Photos ids={ids} size={48} service="purchasing" /> : <Typography.Text type="secondary">{tr("ไม่มี")}</Typography.Text>}</Space>;
                  })}
                  {can("receipt.location_photo") && <Button size="small" className="no-print" onClick={() => { setFiles([]); setAdding(r.g); }}>{tr("+ รูปที่จัดเก็บ")}</Button>}
                </Space>
              ),
          },
        ]}
      />
      <ReceiptDrawer id={openId} open={!!openId} onClose={() => setOpenId(undefined)} onChanged={list.reload} />
      <Modal title={tr("แนบรูปที่จัดเก็บ {0}", adding?.no || "")} open={!!adding} onCancel={() => setAdding(null)} onOk={saveFiles} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} okButtonProps={{ disabled: !files.length }} destroyOnClose>
        <PhotoUpload service="purchasing" value={files} onChange={setFiles} />
      </Modal>
    </>
  );
}
