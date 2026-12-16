"use client";
// แท็บหมวดของสินค้า: เลือกหมวดแยกตามประเภทหมวด (กลุ่มการรักษา / ระบบร่างกาย / อาการ ...)
// - ประเภทที่ allowMultiple=false เลือกได้หมวดเดียว, ทุกประเภทมีหมวดหลักได้ 1 หมวด
// - ประเภทที่ requiresVerification (เช่น อาการ) ต้องมีคนกด "ยืนยัน" ก่อนนำไปแสดง
// API: PUT /products/:id/categories ส่งทั้งชุด (คงผลยืนยันเดิมของหมวดที่ยังอยู่), POST .../categories/:cid/verify
import { tr } from "@/app/lib/pif/i18n";
import { CheckCircleOutlined, StarFilled, StarOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Empty, Popconfirm, Space, Spin, Tag, Tooltip, TreeSelect, Typography } from "antd";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { useRefs } from "@/app/lib/pif/master";

type Pick = { categoryId: string; isPrimary: boolean };

function buildTree(rows: any[]) {
  const byParent: Record<string, any[]> = {};
  for (const c of rows) (byParent[c.parentId || ""] ||= []).push(c);
  const make = (pid: string): any[] =>
    (byParent[pid] || [])
      .sort((a, b) => a.sort - b.sort || String(a.code).localeCompare(String(b.code)))
      .map((c) => ({
        value: c.id,
        title: `${c.nameTh}${c.status !== "active" ? ` (${tr("พักใช้")})` : ""}`,
        disabled: c.status !== "active",
        children: make(c.id),
      }));
  return make("");
}

export function CategoriesTab({ product, canEdit, onSaved }: { product: any; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const refs = useRefs(["category-type"]);
  const { data: cats, loading } = useLoad<any[]>(() => (api.ready ? api.master.get("/categories") : null), [api]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [saving, setSaving] = useState(false);

  const current: any[] = product.categories || [];
  useEffect(() => setPicks(current.map((x) => ({ categoryId: x.categoryId, isPrimary: !!x.isPrimary }))), [product]); // eslint-disable-line react-hooks/exhaustive-deps

  const types = useMemo(() => ((refs["category-type"] || []) as any[]).filter((t) => t.active !== false), [refs]);
  const catById = useMemo(() => Object.fromEntries((cats || []).map((c) => [c.id, c])), [cats]);
  const dirty = JSON.stringify([...picks].sort((a, b) => a.categoryId.localeCompare(b.categoryId))) !== JSON.stringify(current.map((x) => ({ categoryId: x.categoryId, isPrimary: !!x.isPrimary })).sort((a, b) => a.categoryId.localeCompare(b.categoryId)));

  if (loading || !cats) return <Spin />;

  const pathName = (id: string) => {
    const names: string[] = [];
    let c = catById[id];
    while (c) {
      names.unshift(c.nameTh);
      c = c.parentId ? catById[c.parentId] : null;
    }
    return names.join(" › ");
  };

  const setForType = (typeId: string, ids: string[]) => {
    const others = picks.filter((p) => catById[p.categoryId]?.categoryTypeId !== typeId);
    const prev = picks.filter((p) => catById[p.categoryId]?.categoryTypeId === typeId);
    let mine = ids.map((id) => ({ categoryId: id, isPrimary: !!prev.find((p) => p.categoryId === id)?.isPrimary }));
    if (mine.length === 1) mine = [{ ...mine[0], isPrimary: true }]; // หมวดเดียว = หมวดหลัก
    setPicks([...others, ...mine]);
  };
  const setPrimary = (typeId: string, id: string) =>
    setPicks(picks.map((p) => (catById[p.categoryId]?.categoryTypeId === typeId ? { ...p, isPrimary: p.categoryId === id && !p.isPrimary } : p)));

  const save = async () => {
    setSaving(true);
    const ok = await run(api.master.put(`/products/${product.id}/categories`, { categories: picks }), tr("บันทึกหมวดแล้ว"));
    setSaving(false);
    if (ok) onSaved();
  };
  const verify = async (categoryId: string) => {
    if (await run(api.master.post(`/products/${product.id}/categories/${categoryId}/verify`, {}), tr("ยืนยันหมวดแล้ว"))) onSaved();
  };

  return (
    <div style={{ maxWidth: 960 }}>
      <Typography.Paragraph type="secondary">
        {tr("เลือกหมวดของสินค้าแยกตามประเภท — กด ☆ เพื่อตั้งหมวดหลัก (ใช้จัดหน้าร้าน/รายงาน) · สร้างหรือแก้หมวดได้ที่")} <Link href="/page/master/reference">{tr("ข้อมูลอ้างอิง / หมวด")}</Link>
      </Typography.Paragraph>
      {types.length === 0 && <Empty description={tr("ยังไม่มีประเภทหมวด")} />}
      <Space direction="vertical" style={{ width: "100%" }}>
        {types.map((t) => {
          const typeCats = cats.filter((c) => c.categoryTypeId === t.id);
          const mine = picks.filter((p) => catById[p.categoryId]?.categoryTypeId === t.id);
          return (
            <Card
              key={t.id}
              size="small"
              title={
                <Space>
                  {t.nameTh}
                  {!t.allowMultiple && <Tag>{tr("เลือกได้หมวดเดียว")}</Tag>}
                  {t.requiresVerification && <Tag color="orange">{tr("ต้องมีคนยืนยัน")}</Tag>}
                </Space>
              }
            >
              {typeCats.length === 0 ? (
                <Typography.Text type="secondary">{tr("ยังไม่มีหมวดในประเภทนี้")}</Typography.Text>
              ) : (
                <TreeSelect
                  style={{ width: "100%" }}
                  treeData={buildTree(typeCats)}
                  value={t.allowMultiple ? mine.map((p) => p.categoryId) : mine[0]?.categoryId}
                  multiple={t.allowMultiple}
                  allowClear
                  showSearch
                  treeNodeFilterProp="title"
                  treeDefaultExpandAll
                  disabled={!canEdit}
                  placeholder={tr("เลือกหมวด")}
                  onChange={(v: any) => setForType(t.id, v == null ? [] : Array.isArray(v) ? v : [v])}
                />
              )}
              {mine.length > 0 && (
                <Space direction="vertical" size={2} style={{ marginTop: 8, width: "100%" }}>
                  {mine.map((p) => {
                    const saved = current.find((x) => x.categoryId === p.categoryId);
                    return (
                      <Space key={p.categoryId} wrap>
                        <Tooltip title={p.isPrimary ? tr("หมวดหลัก") : tr("ตั้งเป็นหมวดหลัก")}>
                          <Button size="small" type="text" disabled={!canEdit} icon={p.isPrimary ? <StarFilled style={{ color: "#faad14" }} /> : <StarOutlined />} onClick={() => setPrimary(t.id, p.categoryId)} />
                        </Tooltip>
                        <span>{pathName(p.categoryId)}</span>
                        {t.requiresVerification &&
                          (saved?.verifiedAt ? (
                            <Tag color="green" icon={<CheckCircleOutlined />}>
                              {tr("ยืนยันโดย {0} · {1}", saved.verifiedBy, dateTime(saved.verifiedAt))}
                            </Tag>
                          ) : saved && !dirty ? (
                            <Popconfirm title={tr("ยืนยันว่าสินค้านี้ใช้กับ \"{0}\" ได้จริง", pathName(p.categoryId))} onConfirm={() => verify(p.categoryId)} disabled={!canEdit}>
                              <Button size="small" disabled={!canEdit}>{tr("ยืนยัน")}</Button>
                            </Popconfirm>
                          ) : (
                            <Tag color="orange">{tr("ยังไม่ยืนยัน")}</Tag>
                          ))}
                      </Space>
                    );
                  })}
                </Space>
              )}
            </Card>
          );
        })}
      </Space>
      {canEdit && (
        <Space style={{ marginTop: 12 }}>
          <Button type="primary" onClick={save} loading={saving} disabled={!dirty}>
            {tr("บันทึกหมวด")}
          </Button>
          {dirty && <Alert type="warning" showIcon style={{ padding: "2px 8px" }} message={tr("ยังไม่ได้บันทึก — บันทึกก่อนจึงกดยืนยันหมวดได้")} />}
        </Space>
      )}
    </div>
  );
}
