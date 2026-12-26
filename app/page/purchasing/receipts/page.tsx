"use client";
import { tr } from "@/app/lib/pif/i18n";
import { DatePicker, Space, Table, Tabs, Tag } from "antd";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, isoDay, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { ReceiptReport } from "./receipt-report";

export default function ReceiptsPage() {
  const api = usePif();
  const { byId } = useSuppliers();
  const [range, setRange] = useState<any>(null);
  const rejections = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/rejections", { params: { from: isoDay(range?.[0]), to: isoDay(range?.[1]) } }) : null),
    [api, range]
  );
  const names = useProductNames([
    ...(rejections.data || []).flatMap((r) => r.lines.map((l: any) => l.proId)),
  ]);

  return (
    <PageCard title={tr("ประวัติรับสินค้า / ไม่รับ-ตีกลับ")}>
      <Tabs
        items={[
          { key: "receipts", label: tr("สรุปรับสินค้า / ค้นย้อนหลัง"), children: <ReceiptReport /> },
          {
            key: "rejections",
            label: tr("ไม่รับ / ตีกลับ"),
            children: (
              <>
                <Space style={{ marginBottom: 12 }}>
                  <DatePicker.RangePicker format="DD/MM/YYYY" value={range} onChange={setRange} />
                </Space>
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  loading={rejections.loading}
                  dataSource={(rejections.data || []).flatMap((r) => r.lines.map((x: any) => ({ ...x, rj: r })))}
                  columns={[
                    { title: tr("เลขที่"), render: (_, x: any) => x.rj.no },
                    { title: "PO", render: (_, x: any) => <Link href={`/page/purchasing/pos/${x.rj.poId}`}>{x.rj.po?.no}</Link> },
                    { title: tr("ผู้ขาย"), render: (_, x: any) => byId[x.rj.po?.supplierId]?.name || "-" },
                    { title: tr("สินค้า"), render: (_, x: any) => <>{names[x.proId] || x.proId}<div style={{ fontSize: 12, color: "#888" }}>{x.proId}</div></> },
                    { title: tr("จำนวน (หน่วยย่อย)"), dataIndex: "qtyBase", align: "right", render: qty },
                    { title: tr("เหตุผล"), dataIndex: "reasonCode" },
                    { title: tr("หลังจากนี้"), dataIndex: "after", render: (v) => (v === "close" ? tr("ปิดยอดค้าง") : tr("ให้ส่งใหม่")) },
                    { title: tr("หมายเหตุ"), dataIndex: "note" },
                    { title: tr("โดย"), render: (_, x: any) => x.rj.by },
                    { title: tr("เมื่อ"), render: (_, x: any) => dateTime(x.rj.at) },
                  ]}
                />
              </>
            ),
          },
        ]}
      />
    </PageCard>
  );
}
