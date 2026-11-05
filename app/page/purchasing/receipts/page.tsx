"use client";
import { DatePicker, Space, Table, Tabs, Tag } from "antd";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, day, isoDay, money, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductPicker, useProductNames, useSuppliers } from "@/app/lib/pif/pickers";

export default function ReceiptsPage() {
  const api = usePif();
  const { byId } = useSuppliers();
  const [proId, setProId] = useState<string>();
  const [range, setRange] = useState<any>(null);
  const receipts = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/receipts", { params: { proId } }) : null), [api, proId]);
  const rejections = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/rejections", { params: { from: isoDay(range?.[0]), to: isoDay(range?.[1]) } }) : null),
    [api, range]
  );
  const names = useProductNames([
    ...(receipts.data || []).flatMap((g) => g.lines.map((l: any) => l.proId)),
    ...(rejections.data || []).flatMap((r) => r.lines.map((l: any) => l.proId)),
  ]);

  return (
    <PageCard title="ประวัติรับสินค้า / ไม่รับ-ตีกลับ">
      <Tabs
        items={[
          {
            key: "receipts",
            label: "ใบรับสินค้า",
            children: (
              <>
                <Space style={{ marginBottom: 12 }}>
                  <ProductPicker value={proId} onChange={setProId} style={{ width: 380 }} placeholder="กรองตามสินค้า" />
                  {proId && <a onClick={() => setProId(undefined)}>ล้าง</a>}
                </Space>
                <Table
                  rowKey="id"
                  loading={receipts.loading}
                  dataSource={receipts.data || []}
                  expandable={{
                    expandedRowRender: (g: any) => (
                      <Table
                        rowKey="id"
                        size="small"
                        pagination={false}
                        dataSource={g.lines}
                        columns={[
                          { title: "สินค้า", render: (_, x: any) => names[x.proId] || x.proId },
                          { title: "จำนวน (หน่วยย่อย)", dataIndex: "qtyBase", align: "right", render: qty },
                          { title: "ราคา/หน่วยย่อย", dataIndex: "unitPrice", align: "right", render: money },
                          { title: "ล็อต", dataIndex: "lotNo" },
                          { title: "หมดอายุ", dataIndex: "expDate", render: day },
                          { title: "จุดวาง", dataIndex: "locationCode" },
                          { title: "ความต่าง", render: (_, x: any) => (x.exceptions || []).map((e: string) => <Tag key={e}>{e}</Tag>) },
                          { title: "เหตุผล", dataIndex: "reason" },
                        ]}
                      />
                    ),
                  }}
                  columns={[
                    { title: "เลขที่", dataIndex: "no" },
                    { title: "PO", render: (_, g: any) => <Link href={`/page/purchasing/pos/${g.poId}`}>{g.po?.no}</Link> },
                    { title: "ผู้ขาย", render: (_, g: any) => byId[g.supplierId]?.name || "-" },
                    { title: "Invoice", dataIndex: "invoiceNo" },
                    { title: "รายการ", align: "right", render: (_, g: any) => g.lines.length },
                    { title: "รับโดย", dataIndex: "receivedBy" },
                    { title: "อนุมัติโดย", dataIndex: "approvedBy" },
                    { title: "เมื่อ", dataIndex: "receivedAt", render: dateTime },
                  ]}
                />
              </>
            ),
          },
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
