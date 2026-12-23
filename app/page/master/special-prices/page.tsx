"use client";
// ราคาพิเศษลูกค้า: เลือกลูกค้า → ดู/ตั้ง/reset ราคาที่ตกลงกันไว้ (ใช้จนกว่าจะ reset) + ประวัติการ reset
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Button, Descriptions, Space, Switch, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { CustomerPicker, fmtMoney, fmtQty } from "@/app/lib/pif/master";
import { PageCard } from "@/app/lib/pif/page-card";
import { confirmReset, SpecialPriceModal } from "@/app/lib/pif/special-price";

export default function SpecialPricesPage() {
  const api = usePif();
  const router = useRouter();
  const params = useSearchParams();
  const { can } = usePerms("master");
  const canEdit = can("customer_price.manage");
  const [customerId, setCustomerId] = useState<string | undefined>(params.get("customer") || undefined);
  const [history, setHistory] = useState(false);
  const [open, setOpen] = useState(false);
  const customer = useLoad<any>(() => (api.ready && customerId ? api.master.get(`/customers/${customerId}`) : null), [api, customerId]);
  const list = useLoad<any[]>(() => (api.ready && customerId ? api.master.get(`/customers/${customerId}/special-prices`, { params: { history: history ? "true" : undefined } }) : null), [api, customerId, history]);
  const resets = useLoad<any[]>(() => (api.ready ? api.master.get("/customer-prices/resets") : null), [api]);

  useEffect(() => {
    router.replace(customerId ? `/page/master/special-prices?customer=${customerId}` : "/page/master/special-prices");
  }, [customerId, router]);

  const c = customerId ? customer.data : null;
  const afterReset = () => {
    list.reload();
    resets.reload();
  };

  return (
    <div>
      <PageCard
        title={tr("ราคาพิเศษลูกค้า")}
        extra={canEdit && <Button danger onClick={() => confirmReset(api, { all: true }, tr("Reset ราคาพิเศษของลูกค้าทุกคน ทุกสินค้า"), afterReset)}>{tr("Reset ทั้งหมด")}</Button>}
      >
        <Space wrap>
          <CustomerPicker value={customerId} onChange={(v) => setCustomerId(v || undefined)} style={{ width: 460 }} />
          {!canEdit && <Typography.Text type="secondary">{tr("ดูได้อย่างเดียว — ตั้ง/reset ราคาพิเศษได้เฉพาะผู้มีสิทธิ์")}</Typography.Text>}
        </Space>
        {c && (
          <Descriptions size="small" style={{ marginTop: 12 }} column={4}>
            <Descriptions.Item label={tr("รหัส")}>{c.code}</Descriptions.Item>
            <Descriptions.Item label={tr("ชื่อ")}>{c.displayName}</Descriptions.Item>
            <Descriptions.Item label={tr("ระดับราคาปกติ")}>{c.priceLevel ? `${c.priceLevel.code} · ${c.priceLevel.name}` : "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("รหัส Membersoft")}>{c.legacyCode || "-"}</Descriptions.Item>
          </Descriptions>
        )}
      </PageCard>

      {customerId && (
        <PageCard
          title={tr("ราคาพิเศษ {0} รายการ", (list.data || []).filter((r) => !r.endedAt).length)}
          extra={
            <Space>
              <Switch size="small" checked={history} onChange={setHistory} /> <Typography.Text type="secondary">{tr("รวมที่ reset แล้ว")}</Typography.Text>
              {canEdit && <Button danger onClick={() => confirmReset(api, { customerId }, tr("Reset ราคาพิเศษทุกสินค้าของ {0}", c?.displayName || ""), afterReset)}>{tr("Reset ลูกค้านี้")}</Button>}
              {canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>{tr("ตั้งราคาพิเศษ")}</Button>}
            </Space>
          }
        >
          <Table scroll={{ x: "max-content" }}
            rowKey="id"
            size="small"
            loading={list.loading}
            dataSource={list.data || []}
            pagination={{ pageSize: 20 }}
            columns={[
              { title: tr("สินค้า"), render: (_, r: any) => <Link href={`/page/master/products/${r.product?.id}`}>{r.product?.code} · {r.product?.nameTh}</Link> },
              { title: tr("รหัส Membersoft"), render: (_, r: any) => r.product?.legacyCode || "-" },
              { title: tr("ราคาพิเศษ"), align: "right", render: (_, r: any) => <b>{fmtMoney(r.price)} / {r.priceUnit?.uom?.nameTh}</b> },
              { title: tr("เงื่อนไข"), render: (_, r: any) => (r.conditionUnit ? tr("ซื้อเป็น{0} ≥ {1}", r.conditionUnit.uom?.nameTh, fmtQty(r.minQty)) : Number(r.minQty) > 1 ? tr("≥ {0}", fmtQty(r.minQty)) : "-") },
              { title: tr("ตั้งโดย"), render: (_, r: any) => `${r.setBy} · ${dateTime(r.createdAt)}` },
              { title: tr("หมายเหตุ"), dataIndex: "note" },
              { title: tr("สถานะ"), render: (_, r: any) => (r.endedAt ? <Tag title={r.endReason}>{tr("สิ้นสุด {0}", dateTime(r.endedAt))}</Tag> : <Tag color="green">{tr("ใช้อยู่")}</Tag>) },
              { title: "", render: (_, r: any) => canEdit && !r.endedAt && <Button size="small" danger onClick={() => confirmReset(api, { customerId, productId: r.product?.id }, tr("Reset ราคาพิเศษ {0}", r.product?.nameTh), afterReset)}>{tr("Reset")}</Button> },
            ]}
          />
        </PageCard>
      )}

      <PageCard title={tr("ประวัติการ reset")}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="small"
          loading={resets.loading}
          dataSource={resets.data || []}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: tr("เมื่อ"), render: (_, r: any) => dateTime(r.at) },
            { title: tr("ขอบเขต"), render: (_, r: any) => (r.customerId && r.productId ? tr("ลูกค้า × สินค้า") : r.customerId ? tr("รายลูกค้า") : r.productId ? tr("รายสินค้า") : tr("ทั้งหมด")) },
            { title: tr("จำนวนที่ถูก reset"), align: "right", dataIndex: "affected" },
            { title: tr("เหตุผล"), dataIndex: "reason" },
            { title: tr("โดย"), dataIndex: "by" },
          ]}
        />
      </PageCard>

      <SpecialPriceModal open={open} customerId={customerId} onClose={() => setOpen(false)} onSaved={list.reload} />
    </div>
  );
}
