"use client";
// ต่อรองกับผู้แทน (spec 4.2): ออกลิงก์, เทียบ ต้นฉบับ / รอบก่อน / รอบล่าสุด, ร้านแก้กลับ
import { tr } from "@/app/lib/pif/i18n";
import { CopyOutlined, LinkOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Empty, Input, InputNumber, message, Modal, Select, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { dateTime, money, qty } from "@/app/lib/pif/labels";

const fmtCell = (x: any) =>
  !x ? (
    <Typography.Text type="secondary">—</Typography.Text>
  ) : x.status === "out" ? (
    <Tag color="red">{tr("ไม่มีของ")}</Tag>
  ) : (
    <span>
      {qty(x.qty)} {x.unitName} × {money(x.price)}
      {x.free ? tr(" +แถม {0}", qty(x.free)) : ""}
      {x.eta ? tr(" · ส่ง {0}", dayjs(x.eta).format("DD/MM")) : ""}
      {x.subProId ? <Tag color="purple">{tr("ทดแทนด้วย")}{" "}{x.subProId}</Tag> : null}
      {x.note ? <div style={{ fontSize: 12, color: "#888" }}>{x.note}</div> : null}
    </span>
  );
const same = (a: any, b: any) => !!a && !!b && a.status === b.status && Number(a.qty) === Number(b.qty) && Number(a.price) === Number(b.price) && (a.eta || null) === (b.eta || null) && (a.subProId || null) === (b.subProId || null);

export function RepRounds({ po, names, reps, canEdit, canLink, onChanged }: { po: any; names: Record<string, string>; reps: any[]; canEdit: boolean; canLink: boolean; onChanged: () => void }) {
  const api = usePif();
  const rounds: any[] = po.rounds || [];
  const first = rounds[0];
  const last = rounds[rounds.length - 1];
  const prev = rounds.length > 2 ? rounds[rounds.length - 2] : null;
  const [linkOpen, setLinkOpen] = useState(false);
  const [repId, setRepId] = useState<string>();
  const [url, setUrl] = useState<string>();
  const [counter, setCounter] = useState<any[] | null>(null);
  const [note, setNote] = useState("");

  const keys = useMemo(() => {
    const k: string[] = [];
    rounds.forEach((r) => (r.lines as any[]).forEach((l) => !k.includes(l.key) && k.push(l.key)));
    return k;
  }, [rounds]);
  const find = (r: any, key: string) => r && (r.lines as any[]).find((l) => l.key === key);

  const makeLink = async () => {
    if (!repId) return;
    const r = await run<any>(api.purchasing.post("/rep-links", { repId, purpose: "po" }), tr("ออกลิงก์แล้ว"));
    if (r) setUrl(`${window.location.origin}${r.path}`);
  };
  const sendBack = async () => {
    if (!counter) return;
    const r = await run(api.purchasing.post(`/pos/${po.id}/rounds`, { lines: counter, note }), tr("ส่งกลับให้ผู้แทนแล้ว"));
    if (r) {
      setCounter(null);
      setNote("");
      onChanged();
    }
  };

  return (
    <div>
      <Space wrap style={{ marginBottom: 12 }}>
        {canLink && ["sent", "replied", "agreed", "partially_received"].includes(po.status) && (
          <Button icon={<LinkOutlined />} onClick={() => { setUrl(undefined); setRepId(reps[0]?.id); setLinkOpen(true); }}>{tr("ลิงก์ให้ผู้แทน")}</Button>
        )}
        {canEdit && po.status === "replied" && last?.by === "rep" && (
          <Button onClick={() => setCounter(JSON.parse(JSON.stringify(last.lines)))}>{tr("แก้กลับให้ผู้แทน")}</Button>
        )}
        {po.status === "replied" && <Alert type="warning" showIcon message={tr("ผู้แทนแก้กลับมา — ตรวจด้านล่าง แล้วกด 'ยืนยันข้อตกลงกับผู้แทน' หรือ 'แก้กลับให้ผู้แทน'")} />}
      </Space>
      {!rounds.length ? (
        <Empty description={tr("ยังไม่ได้ส่งผู้แทน")} />
      ) : (
        <>
          {(last?.note || last?.promo) && (
            <Alert
              style={{ marginBottom: 8 }}
              type="info"
              message={tr("รอบ {0} โดย{1} · {2}", last.no, last.by === "rep" ? tr("ผู้แทน") : tr("ร้าน"), dateTime(last.at))}
              description={
                <>
                  {last.note && <div>{tr("หมายเหตุ:")}{" "}{last.note}</div>}
                  {last.promo && <div>{tr("เสนอโปร:")}{" "}{last.promo}</div>}
                </>
              }
            />
          )}
          <Table
            rowKey="key"
            size="small"
            pagination={false}
            dataSource={keys.map((key) => ({ key }))}
            scroll={{ x: 900 }}
            columns={[
              { title: tr("สินค้า"), render: (_, { key: k }: any) => { const x = find(last, k) || find(first, k); return <>{names[x?.proId] || x?.proId}{x?.isNew ? <Tag color="blue">{tr("ผู้แทนเพิ่ม")}</Tag> : null}{x?.isFree ? <Tag>{tr("ของแถม")}</Tag> : null}</>; } },
              { title: tr("ต้นฉบับ (รอบ 1)"), render: (_, { key: k }: any) => fmtCell(find(first, k)) },
              ...(prev ? [{ title: tr("รอบก่อน ({0})", prev.no), render: (_: any, { key: k }: any) => fmtCell(find(prev, k)) }] : []),
              {
                title: tr("ล่าสุด (รอบ {0} · {1})", last.no, last.by === "rep" ? tr("ผู้แทน") : tr("ร้าน")),
                render: (_, { key: k }: any) => {
                  const a = find(last, k), b = find(prev || first, k);
                  return <div style={{ background: rounds.length > 1 && !same(a, b) ? "#fff7e6" : undefined, padding: 2 }}>{fmtCell(a)}</div>;
                },
              },
            ]}
          />
          <Typography.Text type="secondary">{tr("ช่องสีส้ม = ต่างจากรอบก่อน · ยืนยันแล้ว PO ใช้ค่ารอบล่าสุดของผู้แทน")}</Typography.Text>
        </>
      )}

      <Modal title={tr("ลิงก์ให้ผู้แทน (ไม่ต้อง login)")} open={linkOpen} onCancel={() => setLinkOpen(false)} footer={null} destroyOnClose>
        {!reps.length ? (
          <Alert type="warning" showIcon message={tr("PO นี้ยังไม่ได้ระบุแผนก หรือแผนกยังไม่มีเซลล์ — เพิ่มที่หน้าผู้ขาย")} />
        ) : (
          <Space direction="vertical" style={{ width: "100%" }}>
            <Select value={repId} onChange={setRepId} style={{ width: "100%" }} options={reps.map((r) => ({ value: r.id, label: `${r.name}${r.phone ? ` · ${r.phone}` : ""}${r.lineId ? ` · LINE ${r.lineId}` : ""}` }))} />
            <Button type="primary" onClick={makeLink} disabled={!repId}>{tr("ออกลิงก์ (อายุ 30 วัน)")}</Button>
            {url && (
              <>
                <Input.TextArea value={url} autoSize readOnly />
                <Button icon={<CopyOutlined />} onClick={() => navigator.clipboard.writeText(url).then(() => message.success(tr("คัดลอกแล้ว — ส่งทาง LINE ได้เลย")))}>{tr("คัดลอกลิงก์")}</Button>
                <Typography.Text type="secondary">{tr("ลิงก์นี้แสดงครั้งเดียว ระบบไม่เก็บตัวจริง · ผู้แทนเห็นทุก PO ที่ส่งให้แผนกนี้")}</Typography.Text>
              </>
            )}
          </Space>
        )}
      </Modal>

      <Modal title={tr("แก้กลับให้ผู้แทน · รอบ {0}", (last?.no || 0) + 1)} open={!!counter} width={1000} okText={tr("ส่งกลับ")} cancelText={tr("ยกเลิก")} onOk={sendBack} onCancel={() => setCounter(null)} destroyOnClose>
        <Table
          rowKey="key"
          size="small"
          pagination={false}
          dataSource={counter || []}
          columns={[
            { title: tr("สินค้า"), render: (_, x: any) => names[x.proId] || x.proId },
            { title: tr("หน่วย"), dataIndex: "unitName" },
            { title: tr("จำนวน"), render: (_, x: any, i) => <InputNumber min={0} value={x.qty} onChange={(v) => setCounter((c) => c!.map((y, j) => (j === i ? { ...y, qty: v ?? 0 } : y)))} /> },
            { title: tr("ราคา/หน่วย"), render: (_, x: any, i) => <InputNumber min={0} value={x.price} onChange={(v) => setCounter((c) => c!.map((y, j) => (j === i ? { ...y, price: v ?? 0 } : y)))} /> },
            { title: tr("วันส่ง"), render: (_, x: any, i) => <DatePicker format="DD/MM/YYYY" value={x.eta ? dayjs(x.eta) : null} onChange={(v) => setCounter((c) => c!.map((y, j) => (j === i ? { ...y, eta: v ? v.format("YYYY-MM-DD") : null } : y)))} /> },
            {
              title: tr("สถานะ"),
              render: (_, x: any, i) => (
                <Select value={x.status} style={{ width: 120 }} onChange={(v) => setCounter((c) => c!.map((y, j) => (j === i ? { ...y, status: v } : y)))} options={[{ value: "ok", label: tr("สั่ง") }, { value: "out", label: tr("ไม่เอา") }]} />
              ),
            },
          ]}
        />
        <Input.TextArea style={{ marginTop: 8 }} rows={2} placeholder={tr("หมายเหตุถึงผู้แทน")} value={note} onChange={(e) => setNote(e.target.value)} />
      </Modal>
    </div>
  );
}
