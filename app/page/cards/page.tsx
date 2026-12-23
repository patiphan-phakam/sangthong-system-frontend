"use client";
// Card Data (พี่แจ็ค, SRC-0074): การ์ดข้อมูลหลักรายตัว (ลูกค้า / สินค้า / พนักงาน / บริษัทยา) + ตารางไขว้
// ทุกการ์ดกดลิงก์ข้ามกันได้ (?type=&id=) · ยอดขาย = บิลออนไลน์/สายส่ง (ecommerce ใน core) + บิลหน้าร้าน (POS)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined } from "@ant-design/icons";
import { Button, Card, Checkbox, Col, Descriptions, Empty, Input, Row, Select, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { cardHref, CardFilter, defaultFilter, dimCell, downloadCsv, FilterBar, SalesGroup, SalesLines } from "@/app/lib/pif/cards";
import { CustomerPicker, fmtMoney, fmtQty, MasterProductPicker, PRICE_SOURCE } from "@/app/lib/pif/master";
import { PageCard } from "@/app/lib/pif/page-card";

const TYPES = [
  { key: "customer", label: tr("ลูกค้า") },
  { key: "product", label: tr("สินค้า") },
  { key: "staff", label: tr("พนักงาน") },
  { key: "supplier", label: tr("บริษัทยา / ผู้แทน") },
  { key: "pivot", label: tr("ตารางไขว้") },
];

export default function CardDataPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const type = sp.get("type") || "customer";
  const id = sp.get("id") || undefined;
  const go = (t: string, i?: string) => router.push(i ? cardHref(t, i) : `/page/cards?type=${t}`);
  const [filter, setFilter] = useState<CardFilter>(defaultFilter(90));
  return (
    <PageCard title={tr("Card Data — ข้อมูลไขว้")}>
      <Tabs activeKey={type} onChange={(k) => go(k)} items={TYPES.map((t) => ({ key: t.key, label: tr(t.label) }))} />
      {type !== "pivot" && <FilterBar value={filter} onChange={setFilter} />}
      {type === "customer" && <CustomerCard id={id} filter={filter} onPick={(i) => go("customer", i)} />}
      {type === "product" && <ProductCard id={id} filter={filter} onPick={(i) => go("product", i)} />}
      {type === "staff" && <StaffCard id={id} filter={filter} onPick={(i) => go("staff", i)} />}
      {type === "supplier" && <SupplierCard id={id} filter={filter} onPick={(i) => go("supplier", i)} />}
      {type === "pivot" && <Pivot />}
    </PageCard>
  );
}

const Pick = ({ children }: { children: React.ReactNode }) => <div style={{ marginBottom: 12 }}>{children}</div>;

// ======================= ลูกค้า =======================
function CustomerCard({ id, filter, onPick }: { id?: string; filter: CardFilter; onPick: (id: string) => void }) {
  const api = usePif();
  const c = useLoad<any>(() => (api.ready && id ? api.master.get(`/customers/${id}`) : null), [api, id]);
  const d = c.data;
  const scope = { customerId: id };
  return (
    <>
      <Pick>
        <CustomerPicker value={id} onChange={(v) => v && onPick(v)} style={{ width: 480 }} />
      </Pick>
      {!id ? (
        <Empty description={tr("เลือกลูกค้าเพื่อดูการ์ด")} />
      ) : (
        <>
          {d && (
            <Descriptions size="small" bordered column={{ xs: 1, md: 3 }} style={{ marginBottom: 12 }}>
              <Descriptions.Item label={tr("ลูกค้า")}>{d.code} · {d.displayName}</Descriptions.Item>
              <Descriptions.Item label={tr("รหัส Membersoft")}>{d.legacyCode || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ประเภท")}>{d.customerType?.name}</Descriptions.Item>
              <Descriptions.Item label={tr("ระดับราคา")}>{d.priceLevel?.code} · {d.priceLevel?.name}</Descriptions.Item>
              <Descriptions.Item label={tr("กลุ่ม")}>{(d.groups || []).map((g: any) => <Tag key={g.groupId || g.group?.id}>{g.group?.name}</Tag>)}</Descriptions.Item>
              <Descriptions.Item label={tr("เซลล์ประจำ")}>{d.salesRepUser ? <Link href={cardHref("staff", d.salesRepUser)}>{d.salesRepUser}</Link> : "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("เครดิต")}>
                {d.credit ? `${d.credit.paymentTerm === "credit" ? tr("เครดิต") : tr("เงินสด")} ${d.credit.creditLimit ? fmtMoney(d.credit.creditLimit) : ""} ${d.credit.creditDays ? tr("{0} วัน", d.credit.creditDays) : ""}` : "-"}
                {d.credit?.onHold && <Tag color="red">{tr("ระงับ")}</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label={tr("ช่องทางหลัก")}>{d.defaultChannel?.name || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ข้อมูลหลัก")}><Link href={`/page/master/customers/${id}`}>{tr("เปิดหน้าลูกค้า")}</Link></Descriptions.Item>
            </Descriptions>
          )}
          <Tabs
            items={[
              { key: "products", label: tr("สินค้าที่ซื้อ"), children: <SalesGroup filter={filter} scope={scope} by="product" /> },
              { key: "lines", label: tr("รายการซื้อ (วัน-เวลา)"), children: <SalesLines filter={filter} scope={scope} hide={["customer"]} /> },
              { key: "prices", label: tr("ราคาที่ได้"), children: <CustomerPrices id={id} /> },
              { key: "sellers", label: tr("ใครขายให้"), children: <SalesGroup filter={filter} scope={scope} by="seller" /> },
              { key: "month", label: tr("รายเดือน × ช่องทาง"), children: <SalesGroup filter={filter} scope={scope} by="month,channel" /> },
              { key: "category", label: tr("ตามหมวด"), children: <SalesGroup filter={filter} scope={scope} by="category" /> },
            ]}
          />
        </>
      )}
    </>
  );
}

function CustomerPrices({ id }: { id: string }) {
  const api = usePif();
  const [q, setQ] = useState("");
  const [special, setSpecial] = useState(false);
  const [page, setPage] = useState(1);
  const params = { q: q || undefined, special: special ? "1" : undefined, page, pageSize: 30 };
  const r = useLoad<any>(() => (api.ready ? api.master.get(`/cards/customers/${id}/prices`, { params }) : null), [api, id, JSON.stringify(params)]);
  const d = r.data;
  return (
    <>
      <Space style={{ marginBottom: 8 }} wrap>
        <Input.Search allowClear placeholder={tr("ค้นสินค้า")} onSearch={(v) => { setQ(v); setPage(1); }} style={{ width: 260 }} />
        <Checkbox checked={special} onChange={(e) => { setSpecial(e.target.checked); setPage(1); }}>{tr("เฉพาะที่มีราคาพิเศษ ({0})", d?.specialCount ?? 0)}</Checkbox>
        {d && <span>{tr("ระดับราคาของลูกค้า: {0} · {1}", d.customer.priceLevel.code, d.customer.priceLevel.name)}</span>}
      </Space>
      <Table scroll={{ x: "max-content" }}
        size="small"
        rowKey="productId"
        loading={r.loading}
        dataSource={d?.rows || []}
        pagination={{ current: page, pageSize: 30, total: d?.total || 0, showSizeChanger: false, onChange: setPage }}
        columns={[
          { title: tr("สินค้า"), dataIndex: "name", render: (v: string, x: any) => <><Link href={cardHref("product", x.productId)}>{x.code} · {v}</Link> {x.hasSpecial && <Tag color="gold">{tr("ราคาพิเศษ")}</Tag>}</> },
          {
            title: tr("ราคาที่ได้ต่อหน่วย"),
            dataIndex: "units",
            render: (us: any[]) => (
              <Space wrap>
                {us.map((u) => (
                  <Tag key={u.unitId} color={u.source === "CUSTOMER_SPECIAL" ? "gold" : u.error ? "default" : "blue"} title={u.error || tr(PRICE_SOURCE[u.source] || u.source || "")}>
                    {u.unit}: {u.price !== null ? fmtMoney(u.price) : tr("ไม่มีราคา")}
                    {u.source === "CUSTOMER_SPECIAL" && u.levelPrice !== null ? ` (${tr("ปกติ")} ${fmtMoney(u.levelPrice)})` : ""}
                  </Tag>
                ))}
              </Space>
            ),
          },
        ]}
      />
    </>
  );
}

// ======================= สินค้า =======================
function ProductCard({ id, filter, onPick }: { id?: string; filter: CardFilter; onPick: (id: string) => void }) {
  const api = usePif();
  const p = useLoad<any>(() => (api.ready && id ? api.master.get(`/products/${id}`) : null), [api, id]);
  const d = p.data;
  const scope = { productId: id };
  return (
    <>
      <Pick>
        <MasterProductPicker value={id} onChange={(v) => v && onPick(v)} style={{ width: 480 }} />
      </Pick>
      {!id ? (
        <Empty description={tr("เลือกสินค้าเพื่อดูการ์ด")} />
      ) : (
        <>
          {d && (
            <Descriptions size="small" bordered column={{ xs: 1, md: 3 }} style={{ marginBottom: 12 }}>
              <Descriptions.Item label={tr("สินค้า")}>{d.code} · {d.nameTh}</Descriptions.Item>
              <Descriptions.Item label={tr("รหัส Membersoft / core")}>{d.legacyCode || "-"} / {d.coreProId || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ประเภท")}>{d.productType?.nameTh}</Descriptions.Item>
              <Descriptions.Item label={tr("หมวด")}>{(d.categories || []).map((c: any) => <Tag key={c.categoryId}>{c.category?.nameTh}</Tag>)}</Descriptions.Item>
              <Descriptions.Item label={tr("ยี่ห้อ / ผู้ผลิต")}>{d.brand?.nameTh || "-"} / {d.manufacturer?.nameTh || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ข้อมูลหลัก")}><Link href={`/page/master/products/${id}`}>{tr("เปิดหน้าสินค้า")}</Link></Descriptions.Item>
            </Descriptions>
          )}
          <Tabs
            items={[
              { key: "units", label: tr("หน่วย / ราคาทุกระดับ"), children: d ? <ProductPrices p={d} /> : null },
              { key: "special", label: tr("ราคาพิเศษรายลูกค้า"), children: <ProductSpecials id={id} /> },
              { key: "customers", label: tr("ลูกค้าที่ซื้อ"), children: <SalesGroup filter={filter} scope={scope} by="customer" /> },
              { key: "lines", label: tr("รายการขาย (วัน-เวลา)"), children: <SalesLines filter={filter} scope={scope} hide={["product"]} /> },
              { key: "sellers", label: tr("พนักงานที่ขาย"), children: <SalesGroup filter={filter} scope={scope} by="seller" /> },
              { key: "ctype", label: tr("ตามประเภทลูกค้า × ช่องทาง"), children: <SalesGroup filter={filter} scope={scope} by="customerType,channel" /> },
              { key: "month", label: tr("รายเดือน"), children: <SalesGroup filter={filter} scope={scope} by="month,channel" /> },
              { key: "stock", label: tr("สต๊อก / ล็อต"), children: d?.coreProId ? <ProductStock proId={d.coreProId} /> : <Empty /> },
              { key: "buy", label: tr("ซื้อจากใคร"), children: d?.coreProId ? <ProductBuys proId={d.coreProId} /> : <Empty /> },
            ]}
          />
        </>
      )}
    </>
  );
}

function ProductPrices({ p }: { p: any }) {
  const levels = Array.from(new Set((p.prices || []).map((x: any) => x.priceLevel?.code))) as string[];
  const unitName = (u: any) => u.label || u.uom?.nameTh;
  return (
    <Table scroll={{ x: "max-content" }}
      size="small"
      rowKey="id"
      pagination={false}
      dataSource={p.units || []}
      columns={[
        { title: tr("หน่วย"), render: (_: any, u: any) => <>{unitName(u)} {u.isBase && <Tag>{tr("ฐาน")}</Tag>}</> },
        { title: tr("ตัวคูณ"), dataIndex: "factorToBase", align: "right", render: fmtQty },
        { title: tr("บาร์โค้ด"), render: (_: any, u: any) => (u.barcodes || []).filter((b: any) => b.active !== false).map((b: any) => b.code).join(", ") || "-" },
        ...levels.map((lv) => ({
          title: lv,
          align: "right" as const,
          render: (_: any, u: any) =>
            (p.prices || [])
              .filter((x: any) => x.productUnitId === u.id && x.priceLevel?.code === lv)
              .map((x: any) => `${fmtMoney(x.price)}${Number(x.minQty) > 1 ? ` (≥${fmtQty(x.minQty)})` : ""}`)
              .join(" / ") || "-",
        })),
      ]}
    />
  );
}

function ProductSpecials({ id }: { id: string }) {
  const api = usePif();
  const r = useLoad<any[]>(() => (api.ready ? api.master.get(`/products/${id}/special-prices`) : null), [api, id]);
  return (
    <Table scroll={{ x: "max-content" }}
      size="small"
      rowKey="id"
      loading={r.loading}
      dataSource={r.data || []}
      columns={[
        { title: tr("ลูกค้า"), render: (_: any, x: any) => <Link href={cardHref("customer", x.customer.id)}>{x.customer.code} · {x.customer.displayName}</Link> },
        { title: tr("ราคา"), dataIndex: "price", align: "right", render: (v: any, x: any) => `${fmtMoney(v)} / ${x.priceUnit?.uom?.nameTh || ""}` },
        { title: tr("เงื่อนไข"), render: (_: any, x: any) => (Number(x.minQty) > 1 ? tr("ซื้อ ≥ {0} {1}", fmtQty(x.minQty), x.conditionUnit?.uom?.nameTh || x.priceUnit?.uom?.nameTh || "") : "-") },
        { title: tr("ตั้งโดย"), dataIndex: "setBy" },
        { title: tr("ตั้งเมื่อ"), dataIndex: "createdAt", render: (v: string) => dayjs(v).format("DD/MM/YY") },
        { title: tr("หมายเหตุ"), dataIndex: "note" },
      ]}
    />
  );
}

function ProductStock({ proId }: { proId: string }) {
  const api = usePif();
  const r = useLoad<any>(() => (api.ready ? api.inventory.get(`/stock/${encodeURIComponent(proId)}`) : null), [api, proId]);
  const d = r.data;
  return (
    <>
      {d && <Space style={{ marginBottom: 8 }}><span>{tr("ขายได้ {0} · ทั้งหมด {1} (หน่วยฐาน)", fmtQty(d.sellable), fmtQty(d.total))}</span><span>{tr("ทุนเฉลี่ย/หน่วยฐาน {0}", fmtMoney(d.avgCost))}</span></Space>}
      <Table scroll={{ x: "max-content" }} size="small" rowKey={(x: any, i) => `${x.lotNo}-${x.location}-${i}`} loading={r.loading} dataSource={d?.lots || d?.rows || []} pagination={false}
        columns={[
          { title: tr("ล็อต"), dataIndex: "lotNo" },
          { title: tr("หมดอายุ"), dataIndex: "expDate", render: (v: string) => (v ? dayjs(v).format("DD/MM/YYYY") : "-") },
          { title: tr("จุดวาง"), dataIndex: "location" },
          { title: tr("สถานะ"), dataIndex: "status" },
          { title: tr("จำนวน (หน่วยฐาน)"), dataIndex: "qtyBase", align: "right", render: fmtQty },
        ]} />
    </>
  );
}

function ProductBuys({ proId }: { proId: string }) {
  const api = usePif();
  const r = useLoad<any>(() => (api.ready ? api.purchasing.get(`/reorder/${encodeURIComponent(proId)}/history`) : null), [api, proId]);
  const d = r.data;
  return (
    <>
      <Typography.Text strong>{tr("ผู้ขายที่เคยซื้อ")}</Typography.Text>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={r.loading} dataSource={d?.suppliers || []} pagination={false} style={{ marginBottom: 12 }}
        columns={[
          { title: tr("บริษัท"), render: (_: any, s: any) => <Link href={cardHref("supplier", s.id)}>{s.code} · {s.name}</Link> },
          { title: tr("ผู้ขายหลัก"), dataIndex: "main", render: (v: boolean) => (v ? <Tag color="blue">{tr("หลัก")}</Tag> : "") },
          { title: tr("จำนวนครั้ง"), dataIndex: "times", align: "right" },
          { title: tr("ราคา/หน่วยฐาน"), dataIndex: "perBase", align: "right", render: fmtMoney },
          { title: tr("ล่าสุด"), dataIndex: "lastAt", render: (v: string) => (v ? dayjs(v).format("DD/MM/YY") : "-") },
        ]} />
      <Typography.Text strong>{tr("ประวัติซื้อ")}</Typography.Text>
      <Table scroll={{ x: "max-content" }} size="small" rowKey={(x: any, i) => `${x.poNo}-${i}`} dataSource={d?.rows || d?.purchases || []} pagination={{ pageSize: 10 }}
        columns={[
          { title: tr("วันที่"), dataIndex: "at", render: (v: string) => (v ? dayjs(v).format("DD/MM/YY") : "-") },
          { title: "PO", dataIndex: "poNo" },
          { title: tr("บริษัท"), dataIndex: "supplier" },
          { title: tr("จำนวน"), render: (_: any, x: any) => `${fmtQty(x.qty)} ${x.unitName || ""}` },
          { title: tr("ราคา"), dataIndex: "price", align: "right", render: fmtMoney },
        ]} />
    </>
  );
}

// ======================= พนักงาน =======================
function StaffCard({ id, filter, onPick }: { id?: string; filter: CardFilter; onPick: (id: string) => void }) {
  const api = usePif();
  const list = useLoad<any[]>(() => (api.ready ? api.master.get("/cards/staff") : null), [api]);
  const scope = { seller: id };
  const me = (list.data || []).find((s) => s.username === id);
  return (
    <>
      <Pick>
        <Select
          showSearch
          value={id}
          style={{ width: 480 }}
          placeholder={tr("เลือกพนักงาน (ผู้ขายหน้าร้าน / เซลล์ประจำลูกค้า)")}
          loading={list.loading}
          onChange={(v) => onPick(v)}
          options={(list.data || []).map((s) => ({ value: s.username, label: `${s.username} · ${tr("บิลหน้าร้าน {0}", s.posBills)} · ${tr("ลูกค้าที่ดูแล {0}", s.customers)}` }))}
        />
      </Pick>
      <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
        {tr("บิลออนไลน์/สายส่ง (ecommerce) ยังไม่บอกว่าใครเป็นคนเปิด/ขาย — ยอดพนักงานตอนนี้จึงมาจากบิลหน้าร้าน และลูกค้าที่พนักงานเป็นเซลล์ประจำ")}
      </Typography.Paragraph>
      {!id ? (
        <Empty description={tr("เลือกพนักงานเพื่อดูการ์ด")} />
      ) : (
        <>
          {me && (
            <Descriptions size="small" bordered column={{ xs: 1, md: 4 }} style={{ marginBottom: 12 }}>
              <Descriptions.Item label={tr("พนักงาน")}>{me.username}</Descriptions.Item>
              <Descriptions.Item label={tr("บิลหน้าร้าน 1 ปี")}>{me.posBills}</Descriptions.Item>
              <Descriptions.Item label={tr("ยอดหน้าร้าน 1 ปี")}>{fmtMoney(me.posAmount)}</Descriptions.Item>
              <Descriptions.Item label={tr("ลูกค้าที่ดูแล")}>{me.customers}</Descriptions.Item>
            </Descriptions>
          )}
          <Tabs
            items={[
              { key: "products", label: tr("สินค้าที่ขาย"), children: <SalesGroup filter={filter} scope={scope} by="product" /> },
              { key: "customers", label: tr("ลูกค้าที่ขายให้"), children: <SalesGroup filter={filter} scope={scope} by="customer" /> },
              { key: "lines", label: tr("บิล/รายการ (วัน-เวลา)"), children: <SalesLines filter={filter} scope={scope} hide={["seller"]} /> },
              { key: "day", label: tr("รายวัน"), children: <SalesGroup filter={filter} scope={scope} by="day" /> },
              { key: "mine", label: tr("ลูกค้าที่ดูแล (เซลล์ประจำ)"), children: <StaffCustomers username={id} filter={filter} /> },
            ]}
          />
        </>
      )}
    </>
  );
}

function StaffCustomers({ username, filter }: { username: string; filter: CardFilter }) {
  const api = usePif();
  const r = useLoad<any[]>(() => (api.ready ? api.master.get(`/cards/staff/${encodeURIComponent(username)}/customers`) : null), [api, username]);
  const ids = (r.data || []).slice(0, 200).map((c) => c.id).join(",");
  return (
    <>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={r.loading} dataSource={r.data || []} pagination={{ pageSize: 20 }} style={{ marginBottom: 12 }}
        columns={[
          { title: tr("ลูกค้า"), render: (_: any, c: any) => <Link href={cardHref("customer", c.id)}>{c.code} · {c.displayName}</Link> },
          { title: tr("ประเภท"), render: (_: any, c: any) => c.customerType?.name },
          { title: tr("ระดับราคา"), render: (_: any, c: any) => c.priceLevel?.name },
        ]} />
      {ids && <SalesGroup title={tr("ยอดซื้อของลูกค้าที่ดูแล (ทุกช่องทาง)")} filter={filter} scope={{ customerId: ids }} by="customer" />}
    </>
  );
}

// ======================= บริษัทยา / ผู้แทน =======================
function SupplierCard({ id, filter, onPick }: { id?: string; filter: CardFilter; onPick: (id: string) => void }) {
  const api = usePif();
  const sups = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/suppliers") : null), [api]);
  const s = (sups.data || []).find((x) => x.id === id);
  const sets = useLoad<any[]>(() => (api.ready && id ? api.purchasing.get("/product-settings", { params: { supplierId: id } }) : null), [api, id]);
  const pos = useLoad<any[]>(() => (api.ready && id ? api.purchasing.get("/pos", { params: { supplierId: id } }) : null), [api, id]);
  const pays = useLoad<any[]>(() => (api.ready && id ? api.finance.get("/payables", { params: { supplierId: id } }) : null), [api, id]);
  const scope = { supplierId: id };
  const deptName = (dId?: string) => s?.departments?.find((d: any) => d.id === dId)?.name || "-";
  return (
    <>
      <Pick>
        <Select showSearch optionFilterProp="label" value={id} style={{ width: 480 }} placeholder={tr("เลือกบริษัทยา")} loading={sups.loading} onChange={(v) => onPick(v)}
          options={(sups.data || []).map((x) => ({ value: x.id, label: `${x.code} · ${x.name}` }))} />
      </Pick>
      {!id ? (
        <Empty description={tr("เลือกบริษัทยาเพื่อดูการ์ด")} />
      ) : (
        <>
          {s && (
            <Descriptions size="small" bordered column={{ xs: 1, md: 3 }} style={{ marginBottom: 12 }}>
              <Descriptions.Item label={tr("บริษัท")}>{s.code} · {s.name}</Descriptions.Item>
              <Descriptions.Item label={tr("เครดิต")}>{tr("{0} วัน", s.creditDays ?? "-")} · {s.payMode}</Descriptions.Item>
              <Descriptions.Item label={tr("อายุขั้นต่ำรับของ")}>{tr("{0} เดือน", s.minExpiryMonths ?? "-")}</Descriptions.Item>
              <Descriptions.Item label={tr("สินค้าที่ตั้งเป็นผู้ขายหลัก")}>{sets.data?.length ?? "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("PO ล่าสุด")}>{pos.data?.length ?? "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("หนี้ค้าง")}>{fmtMoney((pays.data || []).reduce((t, p) => t + Number(p.remaining ?? p.total ?? 0), 0))}</Descriptions.Item>
            </Descriptions>
          )}
          <Tabs
            items={[
              {
                key: "reps",
                label: tr("แผนก / ผู้แทน"),
                children: (
                  <Row gutter={[12, 12]}>
                    {(s?.departments || []).map((d: any) => (
                      <Col xs={24} md={8} key={d.id}>
                        <Card size="small" title={d.name}>
                          {(d.reps || []).map((r: any) => <div key={r.id}>{r.name} · {r.phone || "-"} {r.active === false && <Tag>{tr("ปิด")}</Tag>}</div>)}
                          <Typography.Text type="secondary">{tr("สินค้า {0} รายการ", (sets.data || []).filter((x) => x.departmentId === d.id).length)}</Typography.Text>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                ),
              },
              { key: "sales", label: tr("ยอดขายสินค้าของบริษัท"), children: <SalesGroup filter={filter} scope={scope} by="product" /> },
              { key: "cust", label: tr("ลูกค้าที่ซื้อสินค้าของบริษัท"), children: <SalesGroup filter={filter} scope={scope} by="customer" /> },
              { key: "month", label: tr("รายเดือน × ช่องทาง"), children: <SalesGroup filter={filter} scope={scope} by="month,channel" /> },
              {
                key: "pos",
                label: tr("PO"),
                children: (
                  <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={pos.loading} dataSource={pos.data || []} pagination={{ pageSize: 20 }}
                    columns={[
                      { title: tr("เลขที่"), dataIndex: "no", render: (v: string, x: any) => <Link href={`/page/purchasing/pos/${x.id}`}>{v}</Link> },
                      { title: tr("สถานะ"), dataIndex: "status", render: (v: string) => <Tag>{v}</Tag> },
                      { title: tr("แผนก"), dataIndex: "departmentId", render: deptName },
                      { title: tr("รายการ"), render: (_: any, x: any) => x.lines?.length },
                      { title: tr("ยอด"), align: "right", render: (_: any, x: any) => fmtMoney((x.lines || []).reduce((t: number, l: any) => t + Number(l.qtyBase) * Number(l.netPrice), 0)) },
                      { title: tr("สร้างเมื่อ"), dataIndex: "createdAt", render: (v: string) => dayjs(v).format("DD/MM/YY") },
                    ]} />
                ),
              },
              {
                key: "pay",
                label: tr("เจ้าหนี้ค้าง"),
                children: (
                  <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={pays.loading} dataSource={pays.data || []} pagination={{ pageSize: 20 }}
                    columns={[
                      { title: tr("เลขบิล"), dataIndex: "invoiceNo" },
                      { title: tr("วันที่บิล"), dataIndex: "invoiceDate", render: (v: string) => (v ? dayjs(v).format("DD/MM/YY") : "-") },
                      { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: (v: string) => (v ? <span style={{ color: dayjs(v).isBefore(dayjs(), "day") ? "#cf1322" : undefined }}>{dayjs(v).format("DD/MM/YY")}</span> : "-") },
                      { title: tr("ยอด"), dataIndex: "total", align: "right", render: fmtMoney },
                      { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: fmtMoney },
                      { title: tr("สถานะ"), dataIndex: "status", render: (v: string) => <Tag>{v}</Tag> },
                    ]} />
                ),
              },
            ]}
          />
        </>
      )}
    </>
  );
}

// ======================= ตารางไขว้ =======================
const MEASURES = [
  { key: "amount", label: tr("ยอดขาย (บาท)") },
  { key: "qtyBase", label: tr("จำนวน (หน่วยย่อย)") },
  { key: "bills", label: tr("จำนวนบิล") },
];
function Pivot() {
  const api = usePif();
  const dims = useLoad<any[]>(() => (api.ready ? api.master.get("/cards/dims") : null), [api]);
  const [rows, setRows] = useState("seller");
  const [cols, setCols] = useState("customer");
  const [measure, setMeasure] = useState("amount");
  const [filter, setFilter] = useState<CardFilter>(defaultFilter(30));
  const [scope, setScope] = useState<{ customerId?: string; productId?: string }>({});
  const by = cols && cols !== rows ? `${rows},${cols}` : rows;
  const params = { ...filter, ...scope, by };
  const res = useLoad<any>(() => (api.ready ? api.master.get("/cards/sales/group", { params }) : null), [api, JSON.stringify(params)]);
  const m = useMemo(() => {
    const data: any[] = res.data?.rows || [];
    const tot = (pick: (r: any) => string) => {
      const t = new Map<string, { v: any; sum: number }>();
      for (const r of data) { const k = pick(r); const cur = t.get(k) || { v: null, sum: 0 }; cur.sum += r[measure] || 0; t.set(k, cur); }
      return t;
    };
    const rk = (r: any) => r[rows]?.key, ck = (r: any) => (cols && cols !== rows ? r[cols]?.key : "_");
    const rt = tot(rk), ct = tot(ck);
    data.forEach((r) => { rt.get(rk(r))!.v = r[rows]; if (cols && cols !== rows) ct.get(ck(r))!.v = r[cols]; });
    const rowKeys = Array.from(rt.entries()).sort((a, b) => b[1].sum - a[1].sum).slice(0, 200);
    const colKeys = Array.from(ct.entries()).sort((a, b) => (cols === "month" || cols === "day" ? String(a[0]).localeCompare(String(b[0])) : b[1].sum - a[1].sum)).slice(0, 24);
    const cell = new Map(data.map((r) => [`${rk(r)}|${ck(r)}`, r[measure] || 0]));
    return { rowKeys, colKeys, cell };
  }, [res.data, rows, cols, measure]);
  const fmt = measure === "amount" ? fmtMoney : (v: any) => fmtQty(v);
  const dimLabel = (k: string) => tr(dims.data?.find((d) => d.key === k)?.label || k);
  const colKeyLabel = (e: any) => (cols && cols !== rows ? (e[1].v?.code && e[1].v.code !== e[1].v.label ? `${e[1].v.code} ${e[1].v.label}` : e[1].v?.label) : tr("รวม"));
  const columns: any[] = [
    { title: dimLabel(rows), fixed: "left", width: 260, render: (_: any, r: any) => dimCell(rows, r.v) },
    ...(cols && cols !== rows ? m.colKeys.map((c) => ({ title: <span style={{ whiteSpace: "nowrap" }}>{colKeyLabel(c)}</span>, align: "right", width: 120, render: (_: any, r: any) => { const v = m.cell.get(`${r.key}|${c[0]}`); return v ? fmt(v) : ""; } })) : []),
    { title: tr("รวม"), align: "right", width: 130, fixed: "right", render: (_: any, r: any) => <b>{fmt(r.sum)}</b> },
  ];
  return (
    <>
      <Space wrap style={{ marginBottom: 8 }}>
        <span>{tr("แถว")}</span>
        <Select value={rows} onChange={setRows} style={{ width: 200 }} options={(dims.data || []).map((d) => ({ value: d.key, label: tr(d.label) }))} />
        <span>{tr("× คอลัมน์")}</span>
        <Select value={cols} onChange={setCols} allowClear style={{ width: 200 }} options={(dims.data || []).filter((d) => d.key !== rows).map((d) => ({ value: d.key, label: tr(d.label) }))} />
        <span>{tr("ค่า")}</span>
        <Select value={measure} onChange={setMeasure} style={{ width: 170 }} options={MEASURES.map((x) => ({ value: x.key, label: tr(x.label) }))} />
      </Space>
      <FilterBar
        value={filter}
        onChange={setFilter}
        extra={
          <>
            <CustomerPicker value={scope.customerId} onChange={(v) => setScope({ ...scope, customerId: v || undefined })} style={{ width: 260 }} placeholder={tr("เฉพาะลูกค้า (ไม่บังคับ)")} />
            <MasterProductPicker value={scope.productId} onChange={(v) => setScope({ ...scope, productId: v || undefined })} style={{ width: 260 }} />
          </>
        }
      />
      {(res.data?.warnings || []).length > 0 && <Typography.Paragraph type="warning">{res.data.warnings.join(" · ")}</Typography.Paragraph>}
      <Space style={{ marginBottom: 8 }}>
        <span>{tr("{0} แถว (แสดง 200 แถวแรก, 24 คอลัมน์แรก) · รวม {1}", m.rowKeys.length, fmt(m.rowKeys.reduce((t, r) => t + r[1].sum, 0)))}</span>
        <Button size="small" icon={<DownloadOutlined />} disabled={!m.rowKeys.length}
          onClick={() => downloadCsv(`pivot-${rows}-${cols || "total"}.csv`, [[dimLabel(rows), ...(cols && cols !== rows ? m.colKeys.map(colKeyLabel) : []), tr("รวม")], ...m.rowKeys.map(([k, r]) => [r.v?.code && r.v.code !== r.v.label ? `${r.v.code} ${r.v.label}` : r.v?.label, ...(cols && cols !== rows ? m.colKeys.map((c) => m.cell.get(`${k}|${c[0]}`) || 0) : []), r.sum])])}>
          CSV
        </Button>
      </Space>
      <Table size="small" loading={res.loading} rowKey="key" dataSource={m.rowKeys.map(([key, r]) => ({ key, ...r }))} columns={columns} scroll={{ x: 400 + 120 * m.colKeys.length }} pagination={{ pageSize: 50, showSizeChanger: false }} />
    </>
  );
}
