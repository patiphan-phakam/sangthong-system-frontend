"use client";
import { repApi, repUrl } from "@/app/lib/pif/rep-api";
// ผู้แทนกรอกดีลเอง (spec 3.8 SRC-0065) — ไม่ต้อง login, เห็นเฉพาะสินค้าแผนกตัวเอง; ร้านตรวจก่อนใช้
import { LangSwitch } from "@/app/lib/pif/lang-switch";
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Empty, Form, Input, message, Modal, Result, Space, Spin, Table, Tag, Typography } from "antd";
import { useCallback, useEffect, useState } from "react";
import { dealBody, dealForm, DealFormFields, dealText } from "@/app/lib/pif/deal-form";
import { dateTime } from "@/app/lib/pif/labels";
import { useProductNames } from "@/app/lib/pif/pickers";
import { RepProposalCard } from "@/app/lib/pif/rep-proposals";

const err = (e: any) => trMsg(e?.response?.data?.message) || tr("เกิดข้อผิดพลาด");
const STATUS: Record<string, [string, string]> = { pending: [tr("รอร้านตรวจ"), "orange"], approved: [tr("ร้านใช้แล้ว"), "green"], rejected: [tr("ร้านไม่รับ"), "red"] };
const ACTION: Record<string, string> = { add: tr("เสนอดีลใหม่"), edit: tr("ขอแก้"), remove: tr("ขอยกเลิก") };

// embedded = อยู่ในระบบผู้แทน (ไม่มีพื้นหลัง/หัวลิงก์) · token = ลิงก์ หรือ partnerToken(repId)
export function RepDealsView({ token, embedded }: { token: string; embedded?: boolean }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string>();
  const [editing, setEditing] = useState<{ proId: string; deal?: any; action: "add" | "edit" } | null>(null);
  const [note, setNote] = useState("");
  const [form] = Form.useForm();
  const load = useCallback(() => {
    repApi.get(repUrl("rep-deals", token, ``)).then((r) => setData(r.data)).catch((e) => setError(err(e)));
  }, [token]);
  useEffect(load, [load]);
  const names = useProductNames([...(data?.proIds || []), ...(data?.deals || []).flatMap((d: any) => d.def.frees.map((f: any) => f.proId))]);

  const submit = async (body: any, ok: string) => {
    try {
      await repApi.post(repUrl("rep-deals", token, `/submissions`), body);
      message.success(ok);
      setEditing(null);
      setNote("");
      load();
    } catch (e) {
      message.error(err(e));
    }
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !editing) return;
    submit({ proId: editing.proId, action: editing.action, targetDealId: editing.deal?.id, deal: dealBody(v), note }, tr("ส่งให้ร้านตรวจแล้ว"));
  };
  const remove = (d: any) => {
    let n = "";
    Modal.confirm({
      title: tr("ขอยกเลิกดีล {0}", d.def.name),
      content: <Input.TextArea rows={2} placeholder={tr("เหตุผล/หมายเหตุถึงร้าน")} onChange={(e) => (n = e.target.value)} />,
      okText: tr("ส่งคำขอ"),
      cancelText: tr("ปิด"),
      onOk: () => submit({ proId: d.proId, action: "remove", targetDealId: d.id, note: n }, tr("ส่งคำขอยกเลิกแล้ว")),
    });
  };

  if (error) return <Result status="warning" title={error} />;
  if (!data) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  return (
    // พื้นหลังสว่างเสมอ — ผู้แทนเปิดจากมือถือที่ตั้งโหมดมืดได้
    <div style={embedded ? undefined : { background: "#f0f2f5", minHeight: "100vh", colorScheme: "light" }}>
    <div style={embedded ? undefined : { maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      {embedded ? <Alert style={{ marginBottom: 12 }} type="info" showIcon message={tr("ดีลที่ส่งมา ร้านจะตรวจก่อนนำไปใช้ — ดูผลได้ที่ตาราง 'ที่ส่งไปแล้ว' ด้านล่าง")} /> : (<Card style={{ marginBottom: 12 }}>
        <div style={{ float: "right" }}><LangSwitch /></div>
        <Typography.Title level={4} style={{ margin: 0 }}>{tr("กรอกดีลสินค้าให้")}{" "}{data.shop}</Typography.Title>
        <Typography.Text type="secondary">{data.rep.name} · {data.supplier.name}{" "}{tr("· แผนก")}{" "}{data.department}</Typography.Text>
        <Alert style={{ marginTop: 8 }} type="info" showIcon message={tr("ดีลที่ส่งมา ร้านจะตรวจก่อนนำไปใช้ — ดูผลได้ที่ตาราง 'ที่ส่งไปแล้ว' ด้านล่าง")} />
      </Card>)}
      <Card title={tr("สินค้าในแผนกของคุณ ({0})", data.proIds.length)} style={{ marginBottom: 12 }}>
        {!data.proIds.length ? (
          <Empty description={tr("ร้านยังไม่ได้ผูกสินค้ากับแผนกนี้")} />
        ) : (
          <Table
            rowKey="proId"
            size="small"
            dataSource={data.proIds.map((proId: string) => ({ proId }))}
            pagination={{ pageSize: 20 }}
            columns={[
              { title: tr("สินค้า"), width: 260, render: (_: any, { proId: p }: any) => <><div>{names[p] || p}</div><Typography.Text type="secondary">{p}</Typography.Text></> },
              {
                title: tr("ดีลปัจจุบัน"),
                render: (_: any, { proId: p }: any) =>
                  data.deals.filter((d: any) => d.proId === p).map((d: any) => (
                    <div key={d.id} style={{ marginBottom: 4 }}>
                      <Tag color="green">{d.def.name}</Tag>
                      {dealText({ ...d.def, owner: p }, names)}
                      <Space size={4} style={{ marginLeft: 8 }}>
                        <a onClick={() => { setEditing({ proId: p, deal: d, action: "edit" }); form.resetFields(); form.setFieldsValue(dealForm(d.def)); }}>{tr("ขอแก้")}</a>
                        <a style={{ color: "#cf1322" }} onClick={() => remove(d)}>{tr("ขอยกเลิก")}</a>
                      </Space>
                    </div>
                  )),
              },
              { title: "", width: 130, render: (_: any, { proId: p }: any) => <Button size="small" onClick={() => { setEditing({ proId: p, action: "add" }); form.resetFields(); form.setFieldsValue(dealForm(null)); }}>{tr("เสนอดีลใหม่")}</Button> },
            ]}
          />
        )}
      </Card>
      <Card title={tr("ที่ส่งไปแล้ว")}>
        <Table
          rowKey="id"
          size="small"
          dataSource={data.submissions}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: tr("เมื่อ"), dataIndex: "createdAt", render: dateTime },
            { title: tr("สินค้า"), render: (_, s: any) => names[s.proId] || s.proId },
            { title: "", dataIndex: "action", render: (v) => ACTION[v] },
            { title: tr("ดีล"), render: (_, s: any) => (s.payload ? `${s.payload.name} — ${dealText({ ...s.payload, owner: s.proId }, names)}` : "-") },
            { title: tr("ผล"), render: (_, s: any) => <><Tag color={STATUS[s.status][1]}>{STATUS[s.status][0]}</Tag>{s.reason && <div style={{ color: "#cf1322" }}>{s.reason}</div>}</> },
          ]}
        />
      </Card>
      <RepProposalCard token={token} proIds={data.proIds} names={names} />
      <Modal title={`${editing?.action === "edit" ? tr("ขอแก้ดีล") : tr("เสนอดีลใหม่")} · ${editing ? names[editing.proId] || editing.proId : ""}`} open={!!editing} width={860} okText={tr("ส่งให้ร้านตรวจ")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        {editing && (
          <Form form={form} layout="vertical">
            <DealFormFields form={form} proId={editing.proId} />
            <Input.TextArea rows={2} placeholder={tr("ข้อความถึงร้าน")} value={note} onChange={(e) => setNote(e.target.value)} />
          </Form>
        )}
      </Modal>
    </div>
    </div>
  );
}
