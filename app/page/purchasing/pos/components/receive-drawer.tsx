"use client";
// รับสินค้าตาม PO — กรอกตามหน่วยซื้อ ส่ง API เป็นหน่วยย่อย
// รายการที่ต่างจาก PO ต้องใส่เหตุผล; ของเกิน/อายุสั้น/ไม่มี PO พักรอพี่แจ็คหรือพี่สุ; ราคาสูงกว่าเข้าสต๊อกเลย ตรวจ+อนุมัติตามหลัง
// ชำรุด/ส่งผิดกรอกในบรรทัดเดียวกัน (ออกใบไม่รับให้) · วันหมดอายุเกิน 3 ปีต้องติ๊กยืนยัน · มียอดรวมก่อน/หลัง VAT
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Alert, AutoComplete, Button, Checkbox, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, message, Select, Space, Switch, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { money, qty } from "@/app/lib/pif/labels";
import { PhotoUpload } from "@/app/lib/pif/returns-ui";

// วันหมดอายุไกลเกิน 3 ปีจากวันนี้ — มักคีย์ปี พ.ศ./ปีผิด (ระบบตรวจซ้ำ)
export const farExpiry = (d: any) => !!d && dayjs(d).isAfter(dayjs().add(3, "year"), "day");

export function remaining(l: any) {
  return l.closed ? 0 : Math.max(0, Number(l.qtyBase) + Number(l.freeBase) - Number(l.receivedBase));
}

export function ReceiveDrawer({
  po,
  names,
  open,
  onClose,
  onDone,
}: {
  po: any;
  names: Record<string, string>;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const api = usePif();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const { data: locations } = useLoad<any[]>(() => (api.ready && open ? api.inventory.get("/locations") : null), [api, open]);
  const lines = useMemo(() => (po?.lines || []).filter((l: any) => !l.closed && remaining(l) > 0), [po]);
  const { data: reasons } = useLoad<any[]>(() => (api.ready && open ? api.purchasing.get("/reject-reasons") : null), [api, open]);
  const reasonOptions = (reasons || []).map((r) => ({ value: r.code, label: trMsg(r.label) }));
  const { data: lastPrices } = useLoad<Record<string, { pricePerBase: number; at: string }>>(() => (api.ready && open && po?.id ? api.purchasing.get(`/pos/${po.id}/last-prices`) : null), [api, open, po?.id]);
  // ยิงบาร์โค้ด = ยืนยันว่าเป็นสินค้าใน PO; ไม่มีบาร์โค้ด = พิมพ์ชื่อ/รหัสค้นหาแถว แล้วกรอกจำนวนเอง
  const [scans, setScans] = useState<Record<string, number>>({});
  const [found, setFound] = useState<string>();
  const [code, setCode] = useState("");
  const find = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    let hit: any;
    let scanned = false;
    try {
      const b = await api.inventory.get(`/barcodes/${encodeURIComponent(t)}`);
      hit = lines.find((l: any) => l.proId === b.data.proId);
      if (!hit) return void message.error(tr("สินค้าของบาร์โค้ดนี้ ({0}) ไม่มีใน PO หรือรับครบแล้ว", names[b.data.proId] || b.data.proId));
      scanned = true;
    } catch (e: any) {
      if (e?.response?.status !== 404) return void message.error(tr("ตรวจบาร์โค้ดไม่ได้ ลองใหม่"));
      const m = lines.filter((l: any) => `${names[l.proId] || ""} ${l.proId}`.toLowerCase().includes(t.toLowerCase()));
      if (!m.length) return void message.error(tr("ไม่พบบาร์โค้ด/ชื่อสินค้านี้ใน PO"));
      if (m.length > 1) message.info(tr("พบ {0} รายการ — ไปที่รายการแรก พิมพ์ชื่อให้ละเอียดขึ้นได้", m.length));
      hit = m[0];
    }
    if (scanned) setScans((s) => ({ ...s, [hit.id]: (s[hit.id] || 0) + 1 }));
    setFound(hit.id);
    setCode("");
    document.getElementById(`rcv-${hit.id}`)?.scrollIntoView({ block: "center" });
  };
  const values = Form.useWatch("lines", form) || {};
  const minExp = po?.supplier?.minExpiryMonths ?? 0;

  const initial = useMemo(
    () => ({
      vat: po?.supplier?.vat !== false,
      // ผู้แทนแจ้งจัดส่งล่าสุด → เติมเลขบิลให้ (แก้ได้)
      invoiceNo: po?.shipments?.[0]?.invoiceNo,
      lines: Object.fromEntries(
        lines.map((l: any) => [
          l.id,
          { qty: remaining(l) / (Number(l.unitNum) || 1), price: Math.round(Number(l.netPrice) * Number(l.unitNum) * 100) / 100 },
        ])
      ),
    }),
    [lines, po]
  );

  // ความต่างที่ต้องใส่เหตุผล (แสดงให้เห็นก่อนกดบันทึก — ระบบตรวจซ้ำอีกครั้ง)
  const diff = (l: any) => {
    const v = values[l.id] || {};
    const unitNum = Number(l.unitNum) || 1;
    const q = (Number(v.qty) || 0) * unitNum;
    const rej = (Number(v.rejQty) || 0) * unitNum;
    if (!q) return [];
    const out: { t: string; approve: boolean; later?: boolean; covered?: boolean }[] = [];
    const rem = remaining(l);
    // ขาดเพราะชำรุด/ส่งผิดที่กรอกไว้ = ใช้เหตุผลนั้นได้เลย ไม่ต้องพิมพ์ซ้ำ
    if (q < rem) out.push({ t: v.closeRest ? tr("ของขาด (ปิดยอดค้าง)") : tr("ของขาด"), approve: false, covered: rej > 0 && !!v.rejReason });
    if (q > rem) out.push({ t: tr("ของเกิน"), approve: true });
    const p = (Number(v.price) || 0) / unitNum;
    const tol = Number(l.netPrice) * 0.0005 + 1e-6; // ต่างไม่เกิน 0.05% ถือว่าตรง
    if (p < Number(l.netPrice) - tol) out.push({ t: tr("ราคาต่ำกว่า PO"), approve: false });
    if (p > Number(l.netPrice) + tol) out.push({ t: tr("ราคาสูงกว่า PO"), approve: false, later: true });
    if (v.exp && minExp && dayjs(v.exp).diff(dayjs(), "month", true) < minExp) out.push({ t: tr("อายุสั้นกว่า {0} เดือน", minExp), approve: true });
    return out;
  };

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = {
      invoiceNo: v.invoiceNo,
      vat: v.vat,
      lines: lines
        .map((l: any) => {
          const x = v.lines?.[l.id] || {};
          const unitNum = Number(l.unitNum) || 1;
          return {
            poLineId: l.id,
            qtyBase: (Number(x.qty) || 0) * unitNum,
            unitPrice: Math.round(((Number(x.price) || 0) / unitNum) * 10000) / 10000,
            lotNo: x.lot,
            expDate: x.exp ? dayjs(x.exp).format("YYYY-MM-DD") : undefined,
            locationCode: x.location,
            reason: x.reason,
            closeRest: !!x.closeRest,
            scanCount: scans[l.id] || 0,
            scanChecked: !!scans[l.id],
            ...(Number(x.rejQty) > 0 ? { rejectQty: Number(x.rejQty) * unitNum, rejectReason: x.rejReason, rejectAfter: x.rejAfter, rejectNote: x.rejNote } : {}),
          };
        })
        .filter((x: any) => x.qtyBase > 0 || x.closeRest || x.rejectQty > 0),
      expiryConfirmed: !!v.expiryConfirmed,
      photos: [
        ...(v.photoInvoice || []).map((fileId: string) => ({ fileId, kind: "invoice" })),
        ...(v.photoProduct || []).map((fileId: string) => ({ fileId, kind: "product" })),
        ...(v.photoLocation || []).map((fileId: string) => ({ fileId, kind: "location" })),
      ],
    };
    if (!body.lines.length) return;
    if (body.lines.some((x: any) => x.qtyBase > 0) && !(v.photoInvoice?.length && v.photoProduct?.length)) {
      message.warning(tr("ถ่ายรูปบิล/ใบส่งของ และรูปสินค้าที่รับเข้า ก่อนยืนยัน"));
      return;
    }
    setSaving(true);
    const r = await run<any>(api.purchasing.post(`/pos/${po.id}/receipts`, body));
    setSaving(false);
    if (!r) return;
    const parts = [];
    if (r.receipt) parts.push(tr("รับเข้าแล้ว {0}", r.receipt.no));
    if (r.held) parts.push(tr("{0} รายการพักรอผู้อนุมัติ", r.held));
    if (r.rejection) parts.push(tr("ไม่รับ/ตีกลับ {0}", r.rejection.no));
    message.success(parts.join(" · ") || tr("บันทึกแล้ว"));
    form.resetFields();
    setScans({});
    setFound(undefined);
    onDone();
  };

  const need = (l: any) => !!(values[l.id]?.qty > 0);
  const vat = Form.useWatch("vat", form);
  // ยอดตามที่กรอก: ของแถมสินค้าเดิมมากับบรรทัดเดียวกัน คิดเงินเฉพาะส่วนที่ซื้อ (เหมือนฝั่งเจ้าหนี้)
  const totals = useMemo(() => {
    const sub = lines.reduce((s: number, l: any) => {
      const v = values[l.id] || {};
      const q = Number(l.qtyBase), f = Number(l.freeBase);
      const paid = q + f > 0 ? q / (q + f) : 1;
      return s + (Number(v.qty) || 0) * (Number(v.price) || 0) * paid;
    }, 0);
    const v = vat === false ? 0 : Math.round(sub * 0.07 * 100) / 100;
    return { sub: Math.round(sub * 100) / 100, vat: v, total: Math.round((sub + v) * 100) / 100 };
  }, [lines, values, vat]);
  const far = lines.filter((l: any) => Number(values[l.id]?.qty) > 0 && farExpiry(values[l.id]?.exp));

  return (
    <Drawer
      title={tr("รับสินค้า {0}", po?.no || "")}
      width="min(1250px, 100vw)"
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={
        <Button type="primary" loading={saving} onClick={submit}>{tr("ยืนยันรับสินค้า")}</Button>
      }
    >
      <Form form={form} layout="vertical" initialValues={initial} preserve={false}>
        <Space wrap>
          <Form.Item
            name="invoiceNo"
            label={tr("เลขที่ Invoice / ใบส่งของ")}
            rules={[{ required: true, message: tr("ใส่เลขที่ Invoice") }]}
            extra={po?.shipments?.length ? tr("ผู้แทนแจ้ง: {0}", po.shipments.map((s: any) => s.invoiceNo).join(", ")) : undefined}
          >
            <Input style={{ width: 260 }} />
          </Form.Item>
          <Form.Item name="vat" label={tr("มี VAT")} valuePropName="checked">
            <Switch />
          </Form.Item>
          <Typography.Text type="secondary">{tr("อายุสินค้าขั้นต่ำของผู้ขายนี้")}{" "}{minExp}{" "}{tr("เดือน")}</Typography.Text>
        </Space>
        <Input.Search
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onSearch={find}
          enterButton={tr("ค้นหา")}
          placeholder={tr("ยิงบาร์โค้ด หรือพิมพ์ชื่อ/รหัสสินค้า แล้วกด Enter")}
          style={{ maxWidth: 520, marginBottom: 8 }}
          autoFocus
        />
        <Table
          rowKey="id"
          onRow={(l: any) => ({ style: l.id === found ? { background: "#fffbe6" } : undefined })}
          size="small"
          pagination={false}
          dataSource={lines}
          scroll={{ x: 1150 }}
          columns={[
            {
              title: tr("สินค้า"),
              width: 220,
              render: (_, l: any) => (
                <div id={`rcv-${l.id}`}>
                  <div>{names[l.proId] || l.proId}</div>
                  {scans[l.id] ? <Tag color="green">{tr("ยิงบาร์โค้ดแล้ว ×")}{scans[l.id]}</Tag> : null}
                  <Typography.Text type="secondary">{tr("ค้าง")}{" "}{qty(remaining(l) / (Number(l.unitNum) || 1))} {l.unitName} · PO {money(Number(l.netPrice) * Number(l.unitNum))}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: tr("รับ (หน่วยซื้อ)"),
              width: 110,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "qty"]} style={{ margin: 0 }}>
                  <InputNumber min={0} style={{ width: 95 }} />
                </Form.Item>
              ),
            },
            {
              title: tr("ราคา/หน่วย ตาม Invoice"),
              width: 130,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "price"]} style={{ margin: 0 }}>
                  <InputNumber min={0} style={{ width: 115 }} />
                </Form.Item>
              ),
            },
            {
              title: tr("ล็อต"),
              width: 120,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "lot"]} rules={[{ required: need(l), message: tr("ใส่ล็อต") }]} style={{ margin: 0 }}>
                  <Input style={{ width: 105 }} />
                </Form.Item>
              ),
            },
            {
              title: tr("วันหมดอายุ"),
              width: 140,
              render: (_, l: any) => (
                <>
                  <Form.Item name={["lines", l.id, "exp"]} rules={[{ required: need(l), message: tr("ใส่วันหมดอายุ") }]} style={{ margin: 0 }}>
                    <DatePicker format="DD/MM/YYYY" style={{ width: 130 }} />
                  </Form.Item>
                  {farExpiry(values[l.id]?.exp) ? <Tag color="red" style={{ marginTop: 4 }}>{tr("เกิน 3 ปี — ตรวจปี")}</Tag> : null}
                </>
              ),
            },
            {
              title: tr("จุดวาง"),
              width: 130,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "location"]} rules={[{ required: need(l), message: tr("ใส่จุดวาง") }]} style={{ margin: 0 }}>
                  <AutoComplete
                    style={{ width: 115 }}
                    options={(locations || []).filter((x) => x.code !== "UNASSIGNED").map((x) => ({ value: x.code }))}
                    filterOption={(i, o) => String(o?.value).toUpperCase().includes(i.toUpperCase())}
                  />
                </Form.Item>
              ),
            },
            {
              title: tr("ชำรุด / ส่งผิด (ไม่รับ)"),
              width: 190,
              render: (_, l: any) => {
                const has = Number(values[l.id]?.rejQty) > 0;
                return (
                  <>
                    <Form.Item name={["lines", l.id, "rejQty"]} style={{ margin: 0 }}>
                      <InputNumber min={0} style={{ width: 95 }} placeholder="0" />
                    </Form.Item>
                    {has ? (
                      <>
                        <Form.Item name={["lines", l.id, "rejReason"]} rules={[{ required: true, message: tr("เลือกเหตุผล") }]} style={{ margin: "4px 0 0" }}>
                          <Select style={{ width: 170 }} options={reasonOptions} placeholder={tr("เหตุผลที่ไม่รับ")} />
                        </Form.Item>
                        <Form.Item name={["lines", l.id, "rejAfter"]} rules={[{ required: true, message: tr("เลือก") }]} style={{ margin: "4px 0 0" }}>
                          <Select
                            style={{ width: 170 }}
                            placeholder={tr("หลังจากนี้")}
                            options={[
                              { value: "redeliver", label: tr("ให้ส่งใหม่ (ยังค้างรับ)") },
                              { value: "close", label: tr("ไม่เอาแล้ว (ปิดยอด)") },
                            ]}
                          />
                        </Form.Item>
                        <Form.Item name={["lines", l.id, "rejNote"]} style={{ margin: "4px 0 0" }}>
                          <Input style={{ width: 170 }} placeholder={tr("รายละเอียด เช่น กล่องบุบ")} />
                        </Form.Item>
                      </>
                    ) : null}
                  </>
                );
              },
            },
            {
              title: tr("ความต่าง / เหตุผล"),
              render: (_, l: any) => {
                const d = diff(l);
                return (
                  <>
                    {(() => {
                      const last = lastPrices?.[l.proId]?.pricePerBase;
                      const p = (Number(values[l.id]?.price) || 0) / (Number(l.unitNum) || 1);
                      if (!last || !p || !(Number(values[l.id]?.qty) > 0) || Math.abs(p - last) / last <= 0.0005) return null;
                      return <Tag color="gold">{tr("ราคา")}{p > last ? tr("สูง") : tr("ต่ำ")}{tr("กว่าซื้อครั้งก่อน (")}{money(last * (Number(l.unitNum) || 1))}{tr(") · เตือน")}</Tag>;
                    })()}
                    {d.map((x) => (
                      <Tag key={x.t} color={x.approve ? "red" : "orange"}>
                        {x.t}
                        {x.approve ? tr(" · รอพี่แจ็ค/พี่สุ ก่อนเข้าสต๊อก") : x.later ? tr(" · เข้าสต๊อกเลย รออนุมัติราคาตามหลัง") : ""}
                      </Tag>
                    ))}
                    <Form.Item name={["lines", l.id, "reason"]} rules={[{ required: d.some((x) => !x.covered), message: tr("ต่างจาก PO ต้องใส่เหตุผล") }]} style={{ margin: "4px 0 0" }}>
                      <Input placeholder={d.some((x) => !x.covered) ? tr("เหตุผล (บังคับ)") : tr("เหตุผล")} />
                    </Form.Item>
                    <Form.Item name={["lines", l.id, "closeRest"]} valuePropName="checked" style={{ margin: 0 }}>
                      <Checkbox>{tr("ผู้แทนไม่ส่งส่วนที่ขาดแล้ว (ปิดยอดค้าง)")}</Checkbox>
                    </Form.Item>
                  </>
                );
              },
            },
          ]}
        />
        <Descriptions size="small" column={3} bordered style={{ marginTop: 12, maxWidth: 640 }}>
          <Descriptions.Item label={tr("ก่อน VAT")}>{money(totals.sub)}</Descriptions.Item>
          <Descriptions.Item label={tr("VAT 7%")}>{money(totals.vat)}</Descriptions.Item>
          <Descriptions.Item label={tr("รวม")}><b>{money(totals.total)}</b></Descriptions.Item>
        </Descriptions>
        <div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ยอดโดยประมาณตามที่กรอก (ยังไม่หักส่วนลดเงินสด) — ยอดหนี้จริงคิดที่ระบบการเงิน")}</Typography.Text></div>
        {far.length ? (
          <Alert
            type="error"
            showIcon
            style={{ marginTop: 12 }}
            message={tr("วันหมดอายุเกิน 3 ปี {0} รายการ — มักคีย์ปี พ.ศ. หรือปีผิด", far.length)}
            description={
              <>
                {far.map((l: any) => (
                  <div key={l.id}>• {names[l.proId] || l.proId}: {dayjs(values[l.id]?.exp).format("DD/MM/YYYY")}</div>
                ))}
                <Form.Item name="expiryConfirmed" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(tr("ติ๊กยืนยันก่อนบันทึก"))) }]} style={{ margin: "8px 0 0" }}>
                  <Checkbox>{tr("ตรวจวันหมดอายุบนกล่องแล้ว ถูกต้อง")}</Checkbox>
                </Form.Item>
              </>
            }
          />
        ) : null}
        <Space wrap align="start" style={{ marginTop: 12 }}>
          <Form.Item name="photoInvoice" label={tr("รูป Invoice / ใบส่งของ (บังคับ)")}><PhotoUpload service="purchasing" /></Form.Item>
          <Form.Item name="photoProduct" label={tr("รูปสินค้า (บังคับ)")}><PhotoUpload service="purchasing" /></Form.Item>
          <Form.Item name="photoLocation" label={tr("รูปที่จัดเก็บ (ถ้ามี เพิ่มภายหลังได้)")}><PhotoUpload service="purchasing" /></Form.Item>
        </Space>
      </Form>
    </Drawer>
  );
}
