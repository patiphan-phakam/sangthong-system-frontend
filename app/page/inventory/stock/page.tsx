"use client";
// สต๊อกรายสินค้า: ยอดตามล็อต/จุดวาง (หมดอายุก่อนอยู่บน) + ความเคลื่อนไหว + วิธีคิดต้นทุน
import { Descriptions, Empty, Select, Space, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { COST_METHOD, dateTime, day, money, MOVEMENT, qty, STOCK_STATUS } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductPicker, useProductNames } from "@/app/lib/pif/pickers";

export default function StockPage() {
  const api = usePif();
  const { can } = usePerms("inventory");
  const [proId, setProId] = useState<string>();
  const names = useProductNames(proId ? [proId] : []);
  const stock = useLoad<any>(() => (api.ready && proId ? api.inventory.get(`/stock/${encodeURIComponent(proId)}`) : null), [api, proId]);
  const moves = useLoad<any[]>(() => (api.ready && proId ? api.inventory.get(`/stock/${encodeURIComponent(proId)}/movements`) : null), [api, proId]);
  const s = stock.data;

  const setMethod = async (method: string) => {
    if (await run(api.inventory.put(`/cost-settings/${encodeURIComponent(proId!)}`, { method }), "บันทึกวิธีคิดต้นทุนแล้ว")) stock.reload();
  };

  return (
    <div>
      <PageCard title="สต๊อกสินค้า">
        <ProductPicker value={proId} onChange={setProId} style={{ width: 480 }} />
      </PageCard>
      {!proId ? (
        <PageCard title=" "><Empty description="เลือกสินค้าเพื่อดูสต๊อก" /></PageCard>
      ) : (
        <>
          <PageCard title={names[proId] || proId}>
            <Descriptions size="small" column={{ xs: 1, md: 4 }}>
              <Descriptions.Item label="ขายได้">{qty(s?.sellable)}</Descriptions.Item>
              <Descriptions.Item label="ทั้งหมด">{qty(s?.total)}</Descriptions.Item>
              <Descriptions.Item label="ต้นทุนเฉลี่ย/หน่วยย่อย">{money(s?.avgCost)}</Descriptions.Item>
              <Descriptions.Item label="วิธีคิดต้นทุน">
                {can("cost.manage") ? (
                  <Select
                    size="small"
                    style={{ width: 220 }}
                    value={s?.costMethod}
                    onChange={setMethod}
                    options={Object.entries(COST_METHOD).map(([k, v]) => ({ value: k, label: v }))}
                  />
                ) : (
                  COST_METHOD[s?.costMethod] || s?.costMethod
                )}
              </Descriptions.Item>
            </Descriptions>
            <Typography.Text type="secondary">จำนวนทั้งหมดเป็นหน่วยย่อยที่สุด</Typography.Text>
          </PageCard>
          <PageCard title="ตามล็อต / จุดวาง (หมดอายุก่อน อยู่บน — หยิบก่อน)">
            <Table
              rowKey={(r: any) => `${r.lotNo}|${r.location}|${r.status}`}
              size="small"
              loading={stock.loading}
              pagination={false}
              dataSource={s?.lots || []}
              columns={[
                { title: "ล็อต", dataIndex: "lotNo" },
                { title: "หมดอายุ", dataIndex: "expDate", render: day },
                { title: "จุดวาง", dataIndex: "location" },
                { title: "สถานะ", dataIndex: "status", render: (v) => <Tag color={v === "sellable" ? "green" : "orange"}>{STOCK_STATUS[v] || v}</Tag> },
                { title: "จำนวน", dataIndex: "qtyBase", align: "right", render: qty },
              ]}
            />
          </PageCard>
          <PageCard title="ความเคลื่อนไหวล่าสุด">
            <Table
              rowKey="id"
              size="small"
              loading={moves.loading}
              dataSource={moves.data || []}
              pagination={{ pageSize: 20 }}
              columns={[
                { title: "เมื่อ", dataIndex: "at", render: dateTime },
                { title: "ประเภท", dataIndex: "type", render: (v) => MOVEMENT[v] || v },
                { title: "จำนวน", dataIndex: "qtyBase", align: "right", render: qty },
                { title: "ต้นทุน/หน่วย", dataIndex: "unitCost", align: "right", render: money },
                { title: "อ้างอิง", render: (_, m: any) => `${m.refType || ""} ${m.refNo || ""}` },
                { title: "โดย", dataIndex: "by" },
              ]}
            />
          </PageCard>
        </>
      )}
    </div>
  );
}
