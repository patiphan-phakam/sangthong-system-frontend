"use client";
// แท็บ ราคา: ตาราง หน่วย × ระดับราคา (P1–P6) + ขั้นจำนวน (ซื้อมากถูกลง) · เปลี่ยนราคา = ปิดราคาเดิม + เพิ่มใหม่ (มีประวัติเสมอ)
// หน่วยที่ไม่มีราคา → แสดงราคาที่ระบบคูณจากหน่วยเล็กให้ (สีเทา) · ตั้งต่ำกว่าทุน → เตือนทันที
import { tr } from "@/app/lib/pif/i18n";
import { BulbOutlined, PlusOutlined, WarningOutlined } from "@ant-design/icons";
import { Alert, Button, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select, Space, Switch, Table, Tag, Tooltip, Typography, message } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { fmtMoney, fmtQty, Ref } from "@/app/lib/pif/master";

const isCurrent = (p: any, now = new Date()) => new Date(p.effectiveFrom) <= now && (!p.effectiveTo || new Date(p.effectiveTo) > now);

export function PricesTab({ product, refs, canEdit }: { product: any; refs: Record<string, Ref[]>; canEdit: boolean }) {
  const api = usePif();
  const units: any[] = (product.units || []).filter((u: any) => u.status === "active");
  const levels = (refs["price-level"] || []).slice().sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  const hist = useLoad<any[]>(() => (api.ready ? api.master.get(`/products/${product.id}/prices`) : null), [api, product.id]);
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState<{ unitId?: string; level?: string; minQty?: number } | null>(null);
  const [result, setResult] = useState<any[] | null>(null);
  const [form] = Form.useForm();
  const fUnit = Form.useWatch("productUnitId", form);
  const now = new Date();
  const rows = hist.data || [];
  const current = rows.filter((p) => isCurrent(p, now));
  const future = rows.filter((p) => new Date(p.effectiveFrom) > now && (!p.effectiveTo || new Date(p.effectiveTo) > new Date(p.effectiveFrom)));

  // ราคาที่มีผล (ขั้น 1) ของหน่วย×ระดับ
  const priceOf = (unitId: string, level: string, minQty = 1) => current.find((p) => p.productUnit?.id === unitId && p.priceLevel?.code === level && Number(p.minQty) === minQty);
  const tiersOf = (unitId: string, level: string) => current.filter((p) => p.productUnit?.id === unitId && p.priceLevel?.code === level && Number(p.minQty) > 1).sort((a, b) => Number(a.minQty) - Number(b.minQty));
  // ไม่มีราคา → คูณจากหน่วยเล็กที่ใหญ่ที่สุดที่มีราคา (เหมือนกฎใน API)
  const computed = (u: any, level: string) => {
    const smaller = units.filter((x) => Number(x.factorToBase) < Number(u.factorToBase)).sort((a, b) => Number(b.factorToBase) - Number(a.factorToBase));
    for (const s of smaller) {
      const p = priceOf(s.id, level);
      if (p) return { price: (Number(p.price) * Number(u.factorToBase)) / Number(s.factorToBase), from: s.uom?.nameTh };
    }
    return null;
  };

  const open = (unitId?: string, level?: string, minQty = 1) => {
    setEditing({ unitId, level, minQty });
    setResult(null);
    form.resetFields();
    const p = unitId && level ? priceOf(unitId, level, minQty) : undefined;
    form.setFieldsValue({ productUnitId: unitId, level: level || levels[0]?.code, minQty, price: p ? Number(p.price) : undefined, discountPct: 0, roundTo: 0 });
  };

  const suggest = async () => {
    const v = form.getFieldsValue();
    const target = units.find((u) => u.id === v.productUnitId);
    if (!target) return message.warning(tr("เลือกหน่วยก่อน"));
    const from = units.filter((u) => Number(u.factorToBase) < Number(target.factorToBase) && priceOf(u.id, v.level)).sort((a, b) => Number(b.factorToBase) - Number(a.factorToBase))[0];
    if (!from) return message.warning(tr("ยังไม่มีราคาหน่วยที่เล็กกว่าในระดับนี้"));
    const r: any = await run(api.master.post("/prices/suggest", { productUnitId: target.id, fromUnitId: from.id, level: v.level, discountPct: v.discountPct || 0, roundTo: v.roundTo || 0 }));
    if (r) {
      form.setFieldsValue({ price: r.suggested });
      message.info(tr("{0} × {1} = {2} → แนะนำ {3}", fmtMoney(r.fromPrice), fmtQty(r.ratio), fmtMoney(r.plain), fmtMoney(r.suggested)));
    }
  };

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r: any = await run(
      api.master.post("/prices", { rows: [{ productUnitId: v.productUnitId, level: v.level, minQty: v.minQty || 1, price: v.price, effectiveFrom: v.effectiveFrom ? v.effectiveFrom.toISOString() : undefined, reason: v.reason || undefined }] }),
      tr("บันทึกราคาแล้ว")
    );
    if (!r) return;
    hist.reload();
    if (r.some((x: any) => x.belowCost)) setResult(r);
    else setEditing(null);
  };

  const close = (p: any) => {
    let reason = "";
    Modal.confirm({
      title: tr("ยกเลิกราคา {0} {1} {2}", p.priceLevel?.code, p.productUnit?.uom?.nameTh, fmtMoney(p.price)),
      content: <Input.TextArea rows={2} placeholder={tr("เหตุผล (ถ้ามี)")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ยกเลิกราคา"),
      okButtonProps: { danger: true },
      cancelText: tr("ไม่ทำ"),
      onOk: async () => (await run(api.master.post(`/prices/${p.id}/close`, { reason: reason || undefined }), tr("ยกเลิกแล้ว"))) && hist.reload(),
    });
  };

  const selUnit = units.find((u) => u.id === fUnit);

  return (
    <div>
      <Space style={{ marginBottom: 12 }} wrap>
        {canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => open(units[0]?.id)}>{tr("ตั้งราคา")}</Button>}
        <Typography.Text type="secondary">{tr("ราคารวม VAT แล้ว · คลิกช่องเพื่อตั้ง/เปลี่ยนราคา · สีเทา = ระบบคูณจากหน่วยเล็กให้ (ยังไม่ได้ตั้ง)")}</Typography.Text>
      </Space>
      <Table
        rowKey="id"
        size="small"
        bordered
        loading={hist.loading}
        pagination={false}
        dataSource={units}
        scroll={{ x: true }}
        columns={[
          { title: tr("หน่วย"), fixed: "left", render: (_, u: any) => <>{u.uom?.nameTh} <Typography.Text type="secondary" style={{ fontSize: 12 }}>×{fmtQty(u.factorToBase)}</Typography.Text></> },
          ...levels.map((l) => ({
            title: <Tooltip title={l.priceIncludesVat ? tr("รวม VAT") : tr("ไม่รวม VAT")}>{l.code}</Tooltip>,
            key: l.code,
            align: "right" as const,
            render: (_: any, u: any) => {
              const p = priceOf(u.id, l.code);
              const c = p ? null : computed(u, l.code);
              const tiers = tiersOf(u.id, l.code);
              return (
                <div style={{ cursor: canEdit ? "pointer" : undefined, minWidth: 90 }} onClick={() => canEdit && open(u.id, l.code)}>
                  {p ? <b>{fmtMoney(p.price)}</b> : c ? <Tooltip title={tr("คูณจาก {0}", c.from)}><Typography.Text type="secondary">{fmtMoney(c.price)}</Typography.Text></Tooltip> : <Typography.Text type="secondary">-</Typography.Text>}
                  {tiers.map((t) => (
                    <div key={t.id} style={{ fontSize: 12 }} onClick={(e) => { e.stopPropagation(); canEdit && open(u.id, l.code, Number(t.minQty)); }}>
                      <Tag color="purple" style={{ marginRight: 0 }}>≥{fmtQty(t.minQty)}: {fmtMoney(t.price)}</Tag>
                    </div>
                  ))}
                </div>
              );
            },
          })),
        ]}
      />
      {future.length > 0 && <Alert style={{ marginTop: 12 }} type="info" showIcon message={tr("มีราคาตั้งล่วงหน้า {0} รายการ (ดูในประวัติ)", future.length)} />}

      <Space style={{ margin: "20px 0 8px" }}>
        <Typography.Title level={5} style={{ margin: 0 }}>{tr("ประวัติราคา")}</Typography.Title>
        <Switch size="small" checked={showAll} onChange={setShowAll} /> <Typography.Text type="secondary">{tr("แสดงที่ปิดแล้วด้วย")}</Typography.Text>
      </Space>
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        loading={hist.loading}
        dataSource={showAll ? rows : rows.filter((p) => !p.effectiveTo || new Date(p.effectiveTo) > now)}
        pagination={{ pageSize: 15 }}
        columns={[
          { title: tr("ระดับ"), render: (_, p: any) => p.priceLevel?.code },
          { title: tr("หน่วย"), render: (_, p: any) => p.productUnit?.uom?.nameTh },
          { title: tr("ตั้งแต่จำนวน"), align: "right", render: (_, p: any) => fmtQty(p.minQty) },
          { title: tr("ราคา"), align: "right", render: (_, p: any) => fmtMoney(p.price) },
          { title: tr("มีผล"), render: (_, p: any) => `${dateTime(p.effectiveFrom)} → ${p.effectiveTo ? dateTime(p.effectiveTo) : tr("ปัจจุบัน")}` },
          { title: tr("สถานะ"), render: (_, p: any) => (isCurrent(p, now) ? <Tag color="green">{tr("ใช้อยู่")}</Tag> : new Date(p.effectiveFrom) > now && (!p.effectiveTo || new Date(p.effectiveTo) > new Date(p.effectiveFrom)) ? <Tag color="blue">{tr("ล่วงหน้า")}</Tag> : <Tag>{tr("ปิดแล้ว")}</Tag>) },
          { title: tr("เหตุผล / ผู้ตั้ง"), render: (_, p: any) => <>{p.reason || "-"} <Typography.Text type="secondary" style={{ fontSize: 12 }}>{p.createdBy}</Typography.Text></> },
          { title: "", render: (_, p: any) => canEdit && (!p.effectiveTo || new Date(p.effectiveTo) > now) && <Button size="small" danger onClick={() => close(p)}>{tr("ยกเลิก")}</Button> },
        ]}
      />

      <Modal title={tr("ตั้งราคา")} open={!!editing} width={620} okText={tr("บันทึก")} cancelText={result ? tr("ปิด") : tr("ยกเลิก")} onOk={result ? () => setEditing(null) : save} onCancel={() => setEditing(null)} destroyOnClose>
        {result ? (
          <Alert
            type="warning"
            showIcon
            icon={<WarningOutlined />}
            message={tr("บันทึกแล้ว แต่ราคาต่ำกว่าต้นทุน")}
            description={result.filter((x) => x.belowCost).map((x) => <div key={x.id}>{tr("{0} {1}: {2} — ต้นทุนเฉลี่ยต่อหน่วยฐาน {3} (ระบบบันทึกแจ้งเตือนแล้ว)", x.level, x.unit, fmtMoney(x.price), fmtMoney(x.avgCostPerBase))}</div>)}
          />
        ) : (
          <Form form={form} layout="vertical">
            <Row gutter={8}>
              <Col span={8}><Form.Item name="productUnitId" label={tr("หน่วย")} rules={[{ required: true }]}><Select options={units.map((u) => ({ value: u.id, label: u.uom?.nameTh }))} /></Form.Item></Col>
              <Col span={8}><Form.Item name="level" label={tr("ระดับราคา")} rules={[{ required: true }]}><Select options={levels.map((l) => ({ value: l.code, label: `${l.code} · ${l.name}` }))} /></Form.Item></Col>
              <Col span={8}><Form.Item name="minQty" label={tr("ตั้งแต่จำนวน ({0})", selUnit?.uom?.nameTh || "")} extra={tr("1 = ราคาปกติ, มากกว่า = ซื้อมากถูกลง")}><InputNumber min={1} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="price" label={tr("ราคา (บาท / {0})", selUnit?.uom?.nameTh || tr("หน่วย"))} rules={[{ required: true, message: tr("ใส่ราคา") }]}><InputNumber min={0} step={0.25} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="effectiveFrom" label={tr("มีผลตั้งแต่")} extra={tr("ว่าง = ทันที")}><DatePicker showTime style={{ width: "100%" }} disabledDate={(d) => d.isBefore(dayjs().startOf("day"))} /></Form.Item></Col>
              {!selUnit?.isBase && (
                <>
                  <Col span={8}><Form.Item name="discountPct" label={tr("ลด % จากหน่วยเล็ก")}><InputNumber min={0} max={100} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col span={8}><Form.Item name="roundTo" label={tr("ปัดเป็นขั้นละ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col span={8} style={{ paddingTop: 30 }}><Button icon={<BulbOutlined />} onClick={suggest}>{tr("คำนวณราคาแนะนำ")}</Button></Col>
                </>
              )}
              <Col span={24}><Form.Item name="reason" label={tr("เหตุผล")}><Input maxLength={200} /></Form.Item></Col>
            </Row>
          </Form>
        )}
      </Modal>
    </div>
  );
}
