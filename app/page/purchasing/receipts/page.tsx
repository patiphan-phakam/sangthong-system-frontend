"use client";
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
    <PageCard title="ประวัติรับสินค้า / ไม่รับ-ตีกลับ">
      <Tabs
        items={[
          { key: "receipts", label: "สรุปรับสินค้า / ค้นย้อนหลัง", children: <ReceiptReport /> },
          {
            key: "rejections",
            label: "ไม่รับ / ตีกลับ",
            children: (
              <>
                <Space style={{ marginBottom: 12 }}>
                  <DatePicker.RangePicker format="DD/MM/YYYY" value={range} onChange={setRange} />
                </Space>
                <Table
                  rowKey="id"
                  loading={rejections.loading}
                  dataSource={(rejections.data || []).flatMap((r) => r.lines.map((x: any) => ({ ...x, rj: r })))}
                  columns={[
                    { title: "เลขที่", render: (_, x: any) => x.rj.no },
                    { title: "PO", render: (_, x: any) => <Link href={`/page/purchasing/pos/${x.rj.poId}`}>{x.rj.po?.no}</Link> },
                    { title: "ผู้ขาย", render: (_, x: any) => byId[x.rj.po?.supplierId]?.name || "-" },
                    { title: "สินค้า", render: (_, x: any) => names[x.proId] || x.proId },
                    { title: "จำนวน (หน่วยย่อย)", dataIndex: "qtyBase", align: "right", render: qty },
                    { title: "เหตุผล", dataIndex: "reasonCode" },
                    { title: "หลังจากนี้", dataIndex: "after", render: (v) => (v === "close" ? "ปิดยอดค้าง" : "ให้ส่งใหม่") },
                    { title: "หมายเหตุ", dataIndex: "note" },
                    { title: "โดย", render: (_, x: any) => x.rj.by },
                    { title: "เมื่อ", render: (_, x: any) => dateTime(x.rj.at) },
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
