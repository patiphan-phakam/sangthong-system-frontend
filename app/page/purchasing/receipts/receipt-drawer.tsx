"use client";
// ใบรับสินค้า 1 ใบ: รายการ รูป (เพิ่มภายหลังได้ทุกหมวด) ประวัติการแก้ และแก้ได้ก่อนตรวจ (เหตุผลบังคับ — ผู้ใช้เลือก 2026-12-14)
// แก้แล้วระบบปรับสต๊อก/หนี้ตามส่วนต่างเอง; ของล็อตเดิมถูกขายไปแล้ว หรือหนี้จ่ายแล้ว ระบบไม่ให้แก้
import { tr } from "@/app/lib/pif/i18n";
import { EditOutlined, HistoryOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Checkbox, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, Space, Switch, Table, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, qty } from "@/app/lib/pif/labels";
import { Photos, PhotoUpload } from "@/app/lib/pif/returns-ui";
import { farExpiry } from "../pos/components/receive-drawer";

export const REVIEW: Record<string, [string, string]> = { wait_check: [tr("รอตรวจ"), "orange"], wait_approve: [tr("รออนุมัติราคา"), "gold"], checked: [tr("ตรวจแล้ว"), "green"], approved: [tr("อนุมัติแล้ว"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"] };
const KINDS: [string, string][] = [["invoice", tr("รูปบิล / ใบส่งของ")], ["product", tr("รูปสินค้าที่รับ")], ["location", tr("รูปที่จัดเก็บ")]];

export function ReceiptDrawer({ id, open, onClose, onChanged }: { id?: string; open: boolean; onClose: () => void; onChanged?: () => void }) {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const [form] = Form.useForm();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState<Record<string, string[]>>({});
  const g = useLoad<any>(() => (api.ready && open && id ? api.purchasing.get(`/receipts/${id}`) : null), [api, open, id]);
  const { data: locations } = useLoad<any[]>(() => (api.ready && open && editing ? api.inventory.get("/locations") : null), [api, open, editing]);
  const r = g.data;
  const values = Form.useWatch("lines", form) || {};
  useEffect(() => { if (!open) { setEditing(false); setAdding({}); } }, [open]);

  const startEdit = () => {
    form.setFieldsValue({
      invoiceNo: r.invoiceNo,
      vat: r.vat,
      reason: "",
      expiryConfirmed: false,
      lines: Object.fromEntries(r.lines.map((l: any) => [l.id, {
        qty: Number(l.qtyBase) / (l.unitNum || 1),
        price: Math.round(Number(l.unitPrice) * (l.unitNum || 1) * 100) / 100,
        lot: l.lotNo, exp: dayjs(l.expDate), location: l.locationCode, reason: l.reason,
      }])),
    });
    setEditing(true);
  };

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const lines = r.lines.map((l: any) => {
      const x = v.lines[l.id];
      const u = l.unitNum || 1;
      return { id: l.id, qtyBase: Number(x.qty) * u, unitPrice: Math.round((Number(x.price) / u) * 10000) / 10000, lotNo: x.lot, expDate: dayjs(x.exp).format("YYYY-MM-DD"), locationCode: x.location, reason: x.reason || null };
    });
    setSaving(true);
    const res = await run<any>(api.purchasing.put(`/receipts/${r.id}`, { reason: v.reason, invoiceNo: v.invoiceNo, vat: v.vat, lines, expiryConfirmed: !!v.expiryConfirmed }), tr("บันทึกการแก้แล้ว — ระบบปรับสต๊อกและยอดหนี้ตามส่วนต่าง"));
    setSaving(false);
    if (!res) return;
    setEditing(false);
    g.reload();
    onChanged?.();
  };

  const addPhotos = async (kind: string) => {
    const ids = adding[kind] || [];
    if (!ids.length) return;
    if (await run(api.purchasing.post(`/receipts/${r.id}/photos`, { kind, fileIds: ids }), tr("แนบรูปแล้ว"))) {
      setAdding((a) => ({ ...a, [kind]: [] }));
      g.reload();
    }
  };

  const canEdit = r?.reviewStatus === "wait_check" && can("receipt.receive");
  const far = editing && r ? r.lines.filter((l: any) => farExpiry(values[l.id]?.exp) && dayjs(values[l.id]?.exp).format("YYYY-MM-DD") !== day0(l.expDate)) : [];

  return (
    <Drawer
      title={r ? tr("ใบรับ {0}", r.no) : tr("ใบรับสินค้า")}
      width="min(1150px, 100vw)"
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={
        r && (editing ? (
          <Space>
            <Button onClick={() => setEditing(false)}>{tr("ยกเลิก")}</Button>
            <Button type="primary" loading={saving} onClick={save}>{tr("บันทึกการแก้ (ครั้งที่ {0})", (r.editCount || 0) + 1)}</Button>
          </Space>
        ) : canEdit ? (
          <Button icon={<EditOutlined />} onClick={startEdit}>{tr("แก้ใบรับ")}</Button>
        ) : null)
      }
    >
      {!r ? null : (
        <Form form={form} layout="vertical">
          <Descriptions size="small" column={{ xs: 1, md: 3 }} bordered>
            <Descriptions.Item label="PO"><Link href={`/page/purchasing/pos/${r.poId}`}>{r.poNo}</Link>{r.isRetro && <Tag color="purple" style={{ marginLeft: 6 }}>{tr("ไม่มี PO")}</Tag>}</Descriptions.Item>
            <Descriptions.Item label={tr("บริษัท")}>{r.supplierName}</Descriptions.Item>
            <Descriptions.Item label={tr("สถานะตรวจ")}>{REVIEW[r.reviewStatus] ? <Tag color={REVIEW[r.reviewStatus][1]}>{REVIEW[r.reviewStatus][0]}</Tag> : "-"}{r.checkedBy && <Typography.Text type="secondary"> {tr("โดย")} {r.checkedBy}</Typography.Text>}</Descriptions.Item>
            <Descriptions.Item label={tr("เลขที่ Invoice")}>
              {editing ? (
                <Form.Item name="invoiceNo" rules={[{ required: true, message: tr("ใส่เลขที่ Invoice") }]} style={{ margin: 0 }}><Input style={{ width: 200 }} /></Form.Item>
              ) : r.invoiceNo || "-"}
            </Descriptions.Item>
            <Descriptions.Item label="VAT">{editing ? <Form.Item name="vat" valuePropName="checked" style={{ margin: 0 }}><Switch /></Form.Item> : r.vat ? tr("มี") : tr("ไม่มี")}</Descriptions.Item>
            <Descriptions.Item label={tr("รับโดย")}>{r.receivedBy} · {dateTime(r.receivedAt)}{r.approvedBy && <div>{tr("อนุมัติ")} {r.approvedBy}</div>}</Descriptions.Item>
          </Descriptions>
          <Alert
            style={{ margin: "12px 0" }}
            type={r.editCount ? "warning" : "info"}
            showIcon
            icon={<HistoryOutlined />}
            message={r.editCount ? tr("แก้ไขแล้ว {0} ครั้ง · ล่าสุดโดย {1} เมื่อ {2}", r.editCount, r.editedBy, dateTime(r.editedAt)) : tr("ต้นฉบับ — ยังไม่เคยแก้")}
            description={!canEdit && !editing && r.reviewStatus !== "wait_check" ? tr("ใบนี้ตรวจแล้ว แก้ไม่ได้ — ถ้าผิด ให้แจ้งผู้ตรวจ/การเงิน") : undefined}
          />
          <Table
            rowKey="id"
            size="small"
            pagination={false}
            dataSource={r.lines}
            scroll={{ x: 1000 }}
            columns={[
              { title: tr("สินค้า"), width: 220, render: (_, l: any) => <>{l.name || l.proId}<div style={{ fontSize: 12, color: "#888" }}>{l.proId} · {tr("สั่ง")} {qty(l.orderedBase / (l.unitNum || 1))} {l.unitName}</div>{l.exceptions?.map((x: string) => <Tag key={x} color="orange">{x}</Tag>)}</> },
              { title: tr("จำนวน (หน่วยซื้อ)"), width: 120, render: (_, l: any) => editing ? <Form.Item name={["lines", l.id, "qty"]} rules={[{ required: true, message: tr("ใส่จำนวน") }]} style={{ margin: 0 }}><InputNumber min={0.001} style={{ width: 100 }} /></Form.Item> : <>{qty(Number(l.qtyBase) / (l.unitNum || 1))} {l.unitName}</> },
              { title: tr("ราคา/หน่วย"), width: 120, render: (_, l: any) => editing ? <Form.Item name={["lines", l.id, "price"]} rules={[{ required: true, message: tr("ใส่ราคา") }]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 105 }} /></Form.Item> : <>{money(Number(l.unitPrice) * (l.unitNum || 1))}<div style={{ fontSize: 12, color: "#888" }}>PO {money(l.poPrice * (l.unitNum || 1))}</div></> },
              { title: tr("ล็อต"), width: 120, render: (_, l: any) => editing ? <Form.Item name={["lines", l.id, "lot"]} rules={[{ required: true, message: tr("ใส่ล็อต") }]} style={{ margin: 0 }}><Input style={{ width: 105 }} /></Form.Item> : l.lotNo },
              { title: tr("วันหมดอายุ"), width: 150, render: (_, l: any) => editing ? <><Form.Item name={["lines", l.id, "exp"]} rules={[{ required: true, message: tr("ใส่วันหมดอายุ") }]} style={{ margin: 0 }}><DatePicker format="DD/MM/YYYY" style={{ width: 130 }} /></Form.Item>{farExpiry(values[l.id]?.exp) && <Tag color="red">{tr("เกิน 3 ปี — ตรวจปี")}</Tag>}</> : <>{day(l.expDate)}{farExpiry(l.expDate) && <Tag color="red">{tr("เกิน 3 ปี")}</Tag>}</> },
              { title: tr("จุดวาง"), width: 120, render: (_, l: any) => editing ? <Form.Item name={["lines", l.id, "location"]} rules={[{ required: true, message: tr("ใส่จุดวาง") }]} style={{ margin: 0 }}><AutoComplete style={{ width: 105 }} options={(locations || []).filter((x) => x.code !== "UNASSIGNED").map((x) => ({ value: x.code }))} filterOption={(i, o) => String(o?.value).toUpperCase().includes(i.toUpperCase())} /></Form.Item> : l.locationCode },
              { title: tr("เหตุผลของความต่าง"), render: (_, l: any) => editing ? <Form.Item name={["lines", l.id, "reason"]} style={{ margin: 0 }}><Input placeholder={tr("ใส่เมื่อต่างจาก PO")} /></Form.Item> : l.reason || "-" },
            ]}
          />
          {editing && (
            <>
              {far.length ? (
                <Alert type="error" showIcon style={{ marginTop: 12 }} message={tr("วันหมดอายุเกิน 3 ปี {0} รายการ — มักคีย์ปี พ.ศ. หรือปีผิด", far.length)} description={
                  <Form.Item name="expiryConfirmed" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(tr("ติ๊กยืนยันก่อนบันทึก"))) }]} style={{ margin: 0 }}>
                    <Checkbox>{tr("ตรวจวันหมดอายุบนกล่องแล้ว ถูกต้อง")}</Checkbox>
                  </Form.Item>
                } />
              ) : null}
              <Form.Item name="reason" label={tr("เหตุผลที่แก้ (บังคับ — เก็บในประวัติ)")} rules={[{ required: true, min: 3, message: tr("ใส่เหตุผลที่แก้") }]} style={{ marginTop: 12 }}>
                <Input.TextArea rows={2} maxLength={500} placeholder={tr("เช่น นับใหม่ได้ไม่ครบ, คีย์ล็อต/ปีหมดอายุผิด, เลขบิลตามใบจริง")} />
              </Form.Item>
              <Typography.Text type="secondary">{tr("บันทึกแล้วระบบปรับสต๊อกและยอดหนี้ตามส่วนต่าง · ถ้าของล็อตเดิมขายไปแล้วจนเหลือไม่พอ หรือการเงินจ่ายบิลนี้แล้ว ระบบจะไม่ให้แก้")}</Typography.Text>
            </>
          )}
          <Typography.Title level={5} style={{ marginTop: 20 }}>{tr("รูปของใบรับ")}</Typography.Title>
          <Space direction="vertical" style={{ width: "100%" }}>
            {KINDS.map(([k, label]) => {
              const ids = r.photos.filter((p: any) => p.kind === k).map((p: any) => p.fileId);
              return (
                <Space key={k} align="start" wrap>
                  <Tag color={ids.length ? "green" : "default"} style={{ minWidth: 130 }}>{label} ({ids.length})</Tag>
                  {ids.length ? <Photos ids={ids} size={64} service="purchasing" /> : <Typography.Text type="secondary">{tr("ยังไม่มี")}</Typography.Text>}
                  {can("receipt.location_photo") && (
                    <Space align="start">
                      <PhotoUpload service="purchasing" value={adding[k] || []} onChange={(v: string[]) => setAdding((a) => ({ ...a, [k]: v }))} />
                      {(adding[k] || []).length ? <Button size="small" type="primary" onClick={() => addPhotos(k)}>{tr("บันทึกรูป")}</Button> : null}
                    </Space>
                  )}
                </Space>
              );
            })}
          </Space>
          <Typography.Title level={5} style={{ marginTop: 20 }}>{tr("ประวัติการแก้")}</Typography.Title>
          {r.edits.length ? (
            <Timeline
              items={r.edits.map((e: any) => ({
                color: "orange",
                children: (
                  <>
                    <b>{tr("ครั้งที่ {0}", e.no)}</b> · {e.by} · {dateTime(e.at)}
                    <div>{tr("เหตุผล")}: {e.reason}</div>
                    {e.changes.map((c: string) => <div key={c} style={{ fontSize: 12, color: "#595959" }}>• {c}</div>)}
                  </>
                ),
              }))}
            />
          ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ยังไม่เคยแก้")} />}
        </Form>
      )}
    </Drawer>
  );
}

const day0 = (d: any) => (d ? String(d).slice(0, 10) : "");
