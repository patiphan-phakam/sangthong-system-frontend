"use client";
// แก้รายการ PO: กรอกตามหน่วยซื้อ (เช่น กล่อง) → ส่ง API เป็นหน่วยย่อย (qtyBase, basePrice ต่อหน่วยย่อย)
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, FormInstance, Input, InputNumber, Select, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { usePif } from "@/app/lib/pif/api";
import { money, qty as qty_ } from "@/app/lib/pif/labels";
import { ProductPicker, useProductUnits } from "@/app/lib/pif/pickers";
import { LastOver, ReasonInput } from "../../components/order-reason";

export interface LineForm {
  proId?: string;
  unitName?: string;
  unitNum?: number;
  qty?: number; // ตามหน่วยซื้อ
  free?: number; // แถม ตามหน่วยซื้อ
  price?: number; // ราคาต่อหน่วยซื้อ (ก่อนส่วนลดดีล)
  eta?: any;
  note?: string; // ไม่แสดงในฟอร์ม แต่ต้องไม่หายตอนแก้
  orderReason?: string; // เหตุผลที่สั่งต่างจากแนะนำ — สั่งเกินต้องใส่
  suggestedBase?: number; // จำนวนแนะนำตอนสั่ง (หน่วยย่อย)
  coverAfter?: number | null; // สต๊อก + ที่สั่ง พอขายกี่เดือน
  dealSel?: string; // auto | none | ชื่อดีล — ระบบคิดราคาสุทธิ/ของแถมเอง
}

// แปลงฟอร์ม → body ของ API
export function toApiLines(lines: LineForm[]) {
  return (lines || [])
    .filter((l) => l && l.proId)
    .map((l) => {
      const unitNum = Number(l.unitNum) || 1;
      return {
        proId: l.proId,
        unitName: l.unitName || tr("หน่วย"),
        unitNum,
        qtyBase: (Number(l.qty) || 0) * unitNum,
        freeBase: (Number(l.free) || 0) * unitNum,
        basePrice: Math.round(((Number(l.price) || 0) / unitNum) * 10000) / 10000,
        eta: l.eta ? dayjs(l.eta).format("YYYY-MM-DD") : undefined,
        dealSel: l.dealSel || "auto",
        note: l.note || undefined,
        suggestedBase: l.suggestedBase,
        coverAfter: l.coverAfter ?? undefined,
        orderReason: l.suggestedBase !== undefined && l.suggestedBase === (Number(l.qty) || 0) * unitNum ? undefined : l.orderReason?.trim() || undefined,
      };
    });
}

// API (หน่วยย่อย) → ฟอร์ม (หน่วยซื้อ)
export function fromApiLines(lines: any[]): LineForm[] {
  // บรรทัดของแถมสินค้าอื่น ระบบสร้างจากดีลให้เอง — ไม่แสดงในฟอร์มแก้
  return (lines || []).filter((l) => !l.freeOfLineId).map((l) => {
    const unitNum = Number(l.unitNum) || 1;
    return {
      proId: l.proId,
      unitName: l.unitName,
      unitNum,
      qty: Number(l.qtyBase) / unitNum,
      free: Number(l.freeBase) / unitNum,
      price: Math.round(Number(l.basePrice) * unitNum * 100) / 100,
      eta: l.eta ? dayjs(l.eta) : undefined,
      dealSel: l.dealSel || "auto",
      note: l.note || undefined,
      orderReason: l.orderReason || undefined,
      suggestedBase: l.suggestedBase === null || l.suggestedBase === undefined ? undefined : Number(l.suggestedBase),
      coverAfter: l.coverAfter === null || l.coverAfter === undefined ? undefined : Number(l.coverAfter),
    };
  });
}

// ดีลของสินค้า + คำนวณสดตามจำนวน/ราคา/ตัวเลือก
function DealPick({ form, name, proId, qty, unitNum, price }: { form: FormInstance; name: number; proId?: string; qty?: number; unitNum?: number; price?: number }) {
  const api = usePif();
  const sel = Form.useWatch(["lines", name, "dealSel"], form) || "auto";
  const [deals, setDeals] = useState<any[]>([]);
  const [info, setInfo] = useState<any>(null);
  useEffect(() => {
    if (!proId || !api.ready) return setDeals([]);
    api.purchasing.get("/deals", { params: { proId } }).then((r) => setDeals(r.data || [])).catch(() => setDeals([]));
  }, [proId, api]);
  useEffect(() => {
    if (!proId || !deals.length) return setInfo(null);
    const t = setTimeout(() => {
      const u = Number(unitNum) || 1;
      api.purchasing
        .post("/deals/preview", { proId, qtyBase: (Number(qty) || 0) * u, price: (Number(price) || 0) / u, sel })
        .then((r) => setInfo(r.data))
        .catch(() => setInfo(null));
    }, 300);
    return () => clearTimeout(t);
  }, [proId, qty, unitNum, price, sel, deals, api]);
  if (!deals.length) return null;
  const u = Number(unitNum) || 1;
  return (
    <Space size={4} wrap style={{ marginTop: -4, marginBottom: 8 }}>
      <Form.Item name={[name, "dealSel"]} initialValue="auto" style={{ margin: 0 }}>
        <Select
          size="small"
          style={{ width: 170 }}
          options={[{ value: "auto", label: tr("ดีล: อัตโนมัติ") }, { value: "none", label: tr("ไม่ใช้ดีล") }, ...deals.map((d) => ({ value: d.name, label: tr("ดีล {0}", d.name) }))]}
        />
      </Form.Item>
      {info?.hit ? (
        <Tag color="green">
          {info.hit.name}{tr(": สุทธิ")}{" "}{money(info.netUnit * u)}{tr("/หน่วย")}{info.discPct ? tr(" (ลด {0}%)", info.discPct.toFixed(2)) : ""}
          {info.freeBase ? tr(" · แถม {0}", qty_(info.freeBase / u)) : ""}
          {info.freeItems?.length ? tr(" · แถมสินค้าอื่น {0} รายการ", info.freeItems.length) : ""}
          {info.cashPct ? tr(" · จ่ายสดลดอีก {0}%", info.cashPct) : ""}
        </Tag>
      ) : (
        sel !== "none" && <Tag>{tr("ยังไม่เข้าดีล")}</Tag>
      )}
      {info?.next && info.needMore > 0 && (
        <Typography.Text type="warning" style={{ fontSize: 12 }}>{tr("สั่งเพิ่มอีก")}{" "}{info.needMore} {info.next.unitName}{" "}{tr("ได้ดีล")}{" "}{info.next.name}
        </Typography.Text>
      )}
    </Space>
  );
}

// เทียบจำนวนที่กรอกกับจำนวนแนะนำ (r = แถวจาก GET /reorder) — สั่งเกินต้องใส่เหตุผล และเห็นเหตุผลรอบก่อนที่สั่งเกิน
function SuggestCheck({ form, name, r, qtyBase, unitNum }: { form: FormInstance; name: number; r: any; qtyBase: number; unitNum: number }) {
  const suggested = r?.suggestedBase;
  const cover = r?.avgMonthly ? Math.round(((r.sellable + qtyBase) / r.avgMonthly) * 10) / 10 : null;
  useEffect(() => {
    if (suggested === undefined) return;
    form.setFieldValue(["lines", name, "suggestedBase"], suggested);
    form.setFieldValue(["lines", name, "coverAfter"], cover);
  }, [form, name, suggested, cover]);
  const over = suggested !== undefined && qtyBase > suggested + 1e-6;
  return (
    <>
      <Form.Item name={[name, "suggestedBase"]} hidden><InputNumber /></Form.Item>
      <Form.Item name={[name, "coverAfter"]} hidden><InputNumber /></Form.Item>
      {r && (
        <div style={{ marginBottom: 8, maxWidth: 560 }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {suggested > 0 ? tr("แนะนำ {0}", qty_(Math.round((suggested / unitNum) * 100) / 100)) : tr("สต๊อกพอแล้ว ไม่แนะนำให้สั่ง")} · {tr("สต๊อก {0}", qty_(r.sellable))}{r.onOrder > 0 && <> · {tr("ค้างรับ {0}", qty_(r.onOrder))}</>} · {cover === null ? tr("ไม่มียอดขาย 6 เดือน") : tr("สั่งแล้วใช้ได้ {0} เดือน", cover)}
          </Typography.Text>
          {over && (
            <Form.Item name={[name, "orderReason"]} rules={[{ required: true, whitespace: true, message: tr("สั่งเกินจำนวนแนะนำ ต้องใส่เหตุผล") }]} style={{ margin: "4px 0 0" }}>
              <ReasonInput over suggested={Math.round((suggested / unitNum) * 100) / 100} />
            </Form.Item>
          )}
          {over && <LastOver over={r.lastOver} />}
        </div>
      )}
    </>
  );
}

function LineRow({ form, name, remove, reasons, row }: { form: FormInstance; name: number; remove: (n: number) => void; reasons?: boolean; row?: any }) {
  const proId = Form.useWatch(["lines", name, "proId"], form);
  const unitName = Form.useWatch(["lines", name, "unitName"], form);
  const qty = Form.useWatch(["lines", name, "qty"], form);
  const price = Form.useWatch(["lines", name, "price"], form);
  const units = useProductUnits(proId);

  // เลือกสินค้าใหม่ → ตั้งหน่วยแรกให้อัตโนมัติ
  useEffect(() => {
    if (!proId || !units.length) return;
    if (!units.some((u) => u.unitName === unitName)) {
      form.setFieldValue(["lines", name, "unitName"], units[0].unitName);
      form.setFieldValue(["lines", name, "unitNum"], units[0].unitNum);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proId, units]);

  const unitNum = Form.useWatch(["lines", name, "unitNum"], form);
  return (
    <div style={{ borderBottom: "1px dashed #eee", marginBottom: 8 }}>
    <Space align="start" wrap style={{ display: "flex", marginBottom: 4 }}>
      <Form.Item name={[name, "proId"]} rules={[{ required: true, message: tr("เลือกสินค้า") }]} style={{ width: 320, marginBottom: 8 }}>
        <ProductPicker />
      </Form.Item>
      <Form.Item name={[name, "unitName"]} rules={[{ required: true, message: tr("หน่วย") }]} style={{ width: 150, marginBottom: 8 }}>
        <Select
          placeholder={tr("หน่วย")}
          options={(units.length ? units : unitName ? [{ unitName, unitNum: form.getFieldValue(["lines", name, "unitNum"]) || 1 }] : []).map((u) => ({
            value: u.unitName,
            label: `${u.unitName} (×${u.unitNum})`,
          }))}
          onChange={(v) => {
            const u = units.find((x) => x.unitName === v);
            if (u) form.setFieldValue(["lines", name, "unitNum"], u.unitNum);
          }}
        />
      </Form.Item>
      <Form.Item name={[name, "note"]} hidden>
        <Input />
      </Form.Item>
      <Form.Item name={[name, "unitNum"]} hidden>
        <InputNumber />
      </Form.Item>
      <Form.Item name={[name, "qty"]} rules={[{ required: true, message: tr("จำนวน") }]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder={tr("จำนวน")} style={{ width: 100 }} />
      </Form.Item>
      <Form.Item name={[name, "free"]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder={tr("แถม")} style={{ width: 90 }} />
      </Form.Item>
      <Form.Item name={[name, "price"]} rules={[{ required: true, message: tr("ราคา") }]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder={tr("ราคา/หน่วย (ก่อนลด)")} style={{ width: 140 }} />
      </Form.Item>
      <Form.Item name={[name, "eta"]} style={{ marginBottom: 8 }}>
        <DatePicker placeholder={tr("วันส่ง")} format="DD/MM/YYYY" />
      </Form.Item>
      <Typography.Text type="secondary" style={{ lineHeight: "32px", width: 110, textAlign: "right" }}>
        {money((Number(qty) || 0) * (Number(price) || 0))}
      </Typography.Text>
      <Button icon={<DeleteOutlined />} danger type="text" onClick={() => remove(name)} />
    </Space>
    <DealPick form={form} name={name} proId={proId} qty={qty} unitNum={unitNum} price={price} />
    {reasons && <SuggestCheck form={form} name={name} r={row} qtyBase={(Number(qty) || 0) * (Number(unitNum) || 1)} unitNum={Number(unitNum) || 1} />}
    </div>
  );
}

// reasons = เทียบกับจำนวนแนะนำและบังคับเหตุผลเมื่อสั่งเกิน (ไม่ใช้กับของที่รับแบบไม่มี PO)
export function LinesEditor({ form, reasons }: { form: FormInstance; reasons?: boolean }) {
  const api = usePif();
  const lines: LineForm[] = Form.useWatch("lines", form) || [];
  const [rows, setRows] = useState<Record<string, any>>({});
  const need = reasons ? Array.from(new Set(lines.map((l) => l?.proId).filter((id): id is string => !!id && !(id in rows)))).join(",") : "";
  useEffect(() => {
    if (!need || !api.ready) return;
    const t = setTimeout(() => {
      api.purchasing.get("/reorder", { params: { proIds: need } }).then((r) => setRows((all) => ({ ...all, ...Object.fromEntries(need.split(",").map((id) => [id, null])), ...Object.fromEntries((r.data?.rows || []).map((x: any) => [x.proId, x])) }))).catch(() => undefined);
    }, 200);
    return () => clearTimeout(t);
  }, [need, api]);
  return (
    <>
      <Typography.Text type="secondary">{tr("สินค้า · หน่วยซื้อ · จำนวน · แถม · ราคาต่อหน่วยซื้อ · วันส่ง · ยอด")}</Typography.Text>
      <Form.List name="lines">
        {(fields, { add, remove }) => (
          <div style={{ marginTop: 8 }}>
            {fields.map((f) => (
              <LineRow key={f.key} form={form} name={f.name} remove={remove} reasons={reasons} row={rows[lines[f.name]?.proId || ""]} />
            ))}
            <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ qty: 1 })} block>{tr("เพิ่มรายการ")}</Button>
          </div>
        )}
      </Form.List>
    </>
  );
}
