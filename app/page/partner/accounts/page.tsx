"use client";
// บัญชีผู้แทน (ระบบผู้แทน /partner): สร้าง → ส่งลิงก์ตั้งรหัสผ่าน (24 ชม.) · ผูกเซลล์ของบริษัท (หลายบริษัท/แผนกได้) · ปิดบัญชี · ประวัติ
// API: service partner /accounts* · รายชื่อเซลล์จาก purchasing /suppliers
import { tr } from "@/app/lib/pif/i18n";
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { copyText } from "@/app/lib/pif/clipboard";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { useSuppliers } from "@/app/lib/pif/pickers";
import { CopyOutlined, LinkOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Drawer, Form, Input, Modal, Select, Space, Table, Tag, Timeline, Typography } from "antd";
import { useMemo, useState } from "react";

const STATUS: Record<string, [string, string]> = { invited: [tr("รอตั้งรหัสผ่าน"), "orange"], active: [tr("ใช้งาน"), "green"], disabled: [tr("ปิด"), "default"] };

export default function PartnerAccountsPage() {
  const api = usePif();
  const { can } = usePerms("partner");
  const canManage = can("partner.account.manage");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>();
  const list = useLoad<any[]>(() => (api.ready ? api.partner.get("/accounts", { params: { q: q || undefined, status } }) : null), [api, q, status]);
  const { list: suppliers } = useSuppliers();
  const repOptions = useMemo(
    () => suppliers.filter((s) => s.active).flatMap((s) => s.departments.flatMap((d) => d.reps.map((r) => ({ value: r.id, label: `${s.name} · ${d.name} · ${r.name}` })))),
    [suppliers]
  );
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [form] = Form.useForm();
  const [detail, setDetail] = useState<any>(null);
  const [link, setLink] = useState<{ url: string; expiresAt: string; username: string } | null>(null);

  const openDetail = async (id: string) => setDetail(await run(api.partner.get(`/accounts/${id}`)));
  const openEdit = (a: any | "new") => {
    setEditing(a);
    form.setFieldsValue(a === "new" ? { username: "", displayName: "", repIds: [] } : { ...a, repIds: a.reps.map((r: any) => r.repId) });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    let r: any;
    if (editing === "new") r = await run(api.partner.post("/accounts", v), tr("สร้างบัญชีแล้ว — กด 'ส่งลิงก์ตั้งรหัส' เพื่อให้ผู้แทนตั้งรหัสผ่าน"));
    else {
      const { repIds, username, ...profile } = v;
      r = await run(api.partner.patch(`/accounts/${editing.id}`, profile));
      if (r && JSON.stringify([...repIds].sort()) !== JSON.stringify(editing.reps.map((x: any) => x.repId).sort())) r = await run(api.partner.post(`/accounts/${editing.id}/reps`, { repIds }));
    }
    if (r) {
      setEditing(null);
      list.reload();
      if (detail) openDetail(r.id);
    }
  };
  // ที่อยู่เว็บผู้แทน: โดเมนแยก (REP_PORTAL_URL ตอน build) — เครื่อง dev (localhost) ใช้ที่อยู่ปัจจุบัน/partner
  const portal = () => {
    if (typeof window === "undefined") return "";
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
    return local || !process.env.REP_PORTAL_URL ? `${window.location.origin}/partner` : String(process.env.REP_PORTAL_URL).replace(/\/$/, "");
  };
  const invite = async (a: any) => {
    const r = await run<any>(api.partner.post(`/accounts/${a.id}/invite`));
    if (r) setLink({ url: `${portal()}${String(r.path).replace(/^\/partner/, "")}`, expiresAt: r.expiresAt, username: r.username });
  };
  const setDisabled = (a: any, disabled: boolean) => {
    let reason = "";
    Modal.confirm({
      title: disabled ? tr("ปิดบัญชี {0}", a.displayName) : tr("เปิดบัญชี {0}", a.displayName),
      content: disabled ? <Input.TextArea autoFocus rows={2} placeholder={tr("เหตุผล (เช่น ลาออก / ย้ายบริษัท)")} onChange={(e) => (reason = e.target.value)} /> : tr("ผู้แทนเข้าสู่ระบบได้อีกครั้ง"),
      okText: disabled ? tr("ปิดบัญชี") : tr("เปิดบัญชี"),
      okButtonProps: { danger: disabled },
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        const r = await run(api.partner.post(`/accounts/${a.id}/status`, { disabled, reason }), tr("บันทึกแล้ว"));
        if (!r) throw new Error("x");
        list.reload();
        if (detail) openDetail(a.id);
      },
    });
  };
  const logoutAll = async (a: any) => (await run(api.partner.post(`/accounts/${a.id}/logout-all`), tr("ให้ออกจากระบบทุกเครื่อง / ปลดล็อกแล้ว"))) && openDetail(a.id);

  return (
    <div>
      <PageCard title={tr("บัญชีผู้แทน")} extra={canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit("new")}>{tr("สร้างบัญชีผู้แทน")}</Button>}>
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ผู้แทนเข้าที่ {0} ด้วยบัญชีนี้ (ไม่ใช่บัญชีพนักงาน) — เห็นงานของเซลล์ที่ผูกไว้ รวมแผนกย่อย", portal())} description={tr("ตั้งแผนกแม่/แผนกย่อยได้ที่หน้า จัดซื้อ → ผู้ขาย (เปิดแถวบริษัท)")} />
        <Space wrap>
          <Input.Search allowClear placeholder={tr("ค้นชื่อ / ชื่อผู้ใช้ / เบอร์ / บริษัท")} style={{ width: 300 }} onSearch={setQ} />
          <Select allowClear placeholder={tr("สถานะ")} style={{ width: 160 }} value={status} onChange={setStatus} options={Object.entries(STATUS).map(([k, [l]]) => ({ value: k, label: l }))} />
        </Space>
      </PageCard>
      <PageCard title={tr("ทั้งหมด {0} บัญชี", list.data?.length || 0)}>
        <Table
          rowKey="id"
          loading={list.loading}
          dataSource={list.data || []}
          pagination={{ pageSize: 20 }}
          scroll={{ x: true }}
          onRow={(a) => ({ onClick: () => openDetail(a.id), style: { cursor: "pointer" } })}
          columns={[
            { title: tr("ผู้แทน"), render: (_, a: any) => <><b>{a.displayName}</b>{a.nickname ? ` (${a.nickname})` : ""}<div style={{ fontSize: 12, color: "#8c8c8c" }}>{a.username}</div></> },
            { title: tr("บริษัท / แผนก"), render: (_, a: any) => a.reps.map((r: any) => <Tag key={r.repId}>{r.supplierName} · {r.departmentName}</Tag>) },
            { title: tr("ติดต่อ"), render: (_, a: any) => [a.phone, a.lineId && `LINE ${a.lineId}`].filter(Boolean).join(" · ") || "-" },
            { title: tr("สถานะ"), render: (_, a: any) => <><Tag color={STATUS[a.status]?.[1]}>{STATUS[a.status]?.[0]}</Tag>{a.locked && <Tag color="red">{tr("ล็อก")}</Tag>}</> },
            { title: tr("เข้าล่าสุด"), dataIndex: "lastLoginAt", render: (v) => (v ? dateTime(v) : "-") },
          ]}
        />
      </PageCard>

      <Modal title={editing === "new" ? tr("สร้างบัญชีผู้แทน") : tr("แก้บัญชี {0}", editing?.username || "")} open={!!editing} onOk={save} onCancel={() => setEditing(null)} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} destroyOnClose width={640}>
        <Form form={form} layout="vertical">
          <Form.Item name="username" label={tr("ชื่อผู้ใช้ (ใช้ล็อกอิน)")} extra={tr("a-z 0-9 . _ - อย่างน้อย 3 ตัว · แก้ทีหลังไม่ได้")} rules={[{ required: true, pattern: /^[a-zA-Z0-9._-]{3,60}$/, message: tr("a-z 0-9 . _ - อย่างน้อย 3 ตัว") }]}>
            <Input disabled={editing !== "new"} autoCapitalize="none" />
          </Form.Item>
          <Form.Item name="displayName" label={tr("ชื่อ-นามสกุล")} rules={[{ required: true, message: tr("ใส่ชื่อ") }]}><Input maxLength={120} /></Form.Item>
          <Space wrap>
            <Form.Item name="nickname" label={tr("ชื่อเล่น")}><Input maxLength={60} /></Form.Item>
            <Form.Item name="phone" label={tr("เบอร์โทร")}><Input maxLength={30} /></Form.Item>
            <Form.Item name="lineId" label="LINE ID"><Input maxLength={80} /></Form.Item>
            <Form.Item name="email" label={tr("อีเมล")}><Input maxLength={120} /></Form.Item>
          </Space>
          <Form.Item name="territory" label={tr("เขตที่ดูแล")}><Input maxLength={200} /></Form.Item>
          <Form.Item name="repIds" label={tr("ทำงานแทนเซลล์ (บริษัท · แผนก · ชื่อเซลล์)")} extra={tr("เลือกได้หลายบริษัท/แผนก · ไม่มีในรายการ = เพิ่มเซลล์ที่หน้า ผู้ขาย ก่อน")} rules={[{ required: true, type: "array", min: 1, message: tr("เลือกอย่างน้อย 1") }]}>
            <Select mode="multiple" showSearch optionFilterProp="label" options={repOptions} />
          </Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุของร้าน (ผู้แทนไม่เห็น)")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={tr("ลิงก์ตั้งรหัสผ่านของ {0}", link?.username || "")} open={!!link} onCancel={() => setLink(null)} footer={<Button type="primary" onClick={() => setLink(null)}>{tr("ปิด")}</Button>}>
        <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("ลิงก์นี้แสดงครั้งเดียว ใช้ได้ครั้งเดียว ถึง {0} — ส่งให้ผู้แทนทาง LINE เท่านั้น", link ? dateTime(link.expiresAt) : "")} />
        <Input.TextArea readOnly autoSize value={link?.url} />
        <Button style={{ marginTop: 8 }} icon={<CopyOutlined />} onClick={() => link && copyText(link.url)}>{tr("คัดลอก")}</Button>
      </Modal>

      <Drawer open={!!detail} width={Math.min(720, typeof window === "undefined" ? 720 : window.innerWidth)} onClose={() => setDetail(null)} title={detail && <>{detail.displayName} <Tag color={STATUS[detail.status]?.[1]}>{STATUS[detail.status]?.[0]}</Tag>{detail.locked && <Tag color="red">{tr("ล็อก")}</Tag>}</>}>
        {detail && (
          <>
            <Typography.Paragraph>{tr("ชื่อผู้ใช้")} <b>{detail.username}</b> · {[detail.phone, detail.lineId && `LINE ${detail.lineId}`, detail.email].filter(Boolean).join(" · ") || "-"}{detail.territory ? ` · ${tr("เขต")} ${detail.territory}` : ""}</Typography.Paragraph>
            {detail.note && <Alert type="info" message={detail.note} style={{ marginBottom: 8 }} />}
            {detail.disabledReason && <Alert type="warning" message={tr("ปิดเพราะ: {0}", detail.disabledReason)} style={{ marginBottom: 8 }} />}
            <div style={{ marginBottom: 12 }}>{detail.reps.map((r: any) => <Tag key={r.repId}>{r.supplierName} · {r.departmentName} · {r.repName}</Tag>)}</div>
            {canManage && (
              <Space wrap style={{ marginBottom: 16 }}>
                <Button onClick={() => openEdit(detail)}>{tr("แก้ข้อมูล / เซลล์")}</Button>
                {detail.status !== "disabled" && <Button type="primary" icon={<LinkOutlined />} onClick={() => invite(detail)}>{detail.hasPassword ? tr("ส่งลิงก์ตั้งรหัสใหม่ (ลืมรหัส)") : tr("ส่งลิงก์ตั้งรหัส")}</Button>}
                {detail.status !== "disabled" && <Button onClick={() => logoutAll(detail)}>{tr("ออกจากระบบทุกเครื่อง / ปลดล็อก")}</Button>}
                <Button danger={detail.status !== "disabled"} onClick={() => setDisabled(detail, detail.status !== "disabled")}>{detail.status === "disabled" ? tr("เปิดบัญชี") : tr("ปิดบัญชี")}</Button>
              </Space>
            )}
            <Typography.Title level={5}>{tr("ลิงก์ตั้งรหัสผ่าน")}</Typography.Title>
            <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={detail.invites} style={{ marginBottom: 16 }} columns={[
              { title: tr("ออกเมื่อ"), dataIndex: "createdAt", render: dateTime },
              { title: tr("โดย"), dataIndex: "createdBy" },
              { title: tr("สถานะ"), render: (_, i: any) => (i.usedAt ? <Tag color="green">{tr("ใช้แล้ว {0}", dateTime(i.usedAt))}</Tag> : i.revokedAt ? <Tag>{tr("ยกเลิก")}</Tag> : new Date(i.expiresAt) < new Date() ? <Tag>{tr("หมดอายุ")}</Tag> : <Tag color="orange">{tr("ใช้ได้ถึง {0}", dateTime(i.expiresAt))}</Tag>) },
            ]} />
            <Typography.Title level={5}>{tr("ประวัติ")}</Typography.Title>
            <Timeline items={detail.history.map((h: any) => ({ children: <><b>{h.action}</b><div style={{ fontSize: 12, color: "#8c8c8c" }}>{dateTime(h.at)} · {h.actor}</div></> }))} />
          </>
        )}
      </Drawer>
    </div>
  );
}
