"use client";
// ผู้ขาย + แผนก + เซลล์ — แก้ได้เฉพาะผู้อนุมัติ
import { tr } from "@/app/lib/pif/i18n";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, InputNumber, List, Modal, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { run, usePif, usePerms } from "@/app/lib/pif/api";
import { PAY_MODE } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { Supplier, useSuppliers } from "@/app/lib/pif/pickers";

export default function SuppliersPage() {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const canEdit = can("supplier.manage");
  const canRep = can("supplier.reps");
  const { list, reload } = useSuppliers();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const [form] = Form.useForm();

  const openEdit = (s: Supplier | "new") => {
    setEditing(s);
    form.setFieldsValue(
      s === "new"
        ? { creditDays: 30, payMode: "per_invoice", vat: true, minExpiryMonths: 12, active: true }
        : { code: s.code, name: s.name, creditDays: s.creditDays, payMode: s.payMode, vat: s.vat, minExpiryMonths: s.minExpiryMonths, active: s.active }
    );
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r =
      editing === "new"
        ? await run(api.purchasing.post("/suppliers", v), tr("เพิ่มผู้ขายแล้ว"))
        : await run(api.purchasing.patch(`/suppliers/${(editing as Supplier).id}`, { ...v, code: undefined }), tr("บันทึกแล้ว"));
    if (r) {
      setEditing(null);
      reload();
    }
  };
  const addDept = (s: Supplier) => {
    let name = "";
    Modal.confirm({
      title: tr("เพิ่มแผนกของ {0}", s.name),
      content: <Input autoFocus placeholder={tr("ชื่อแผนก")} onChange={(e) => (name = e.target.value)} />,
      okText: tr("เพิ่ม"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => (await run(api.purchasing.post(`/suppliers/${s.id}/departments`, { name }), tr("เพิ่มแผนกแล้ว"))) && reload(),
    });
  };
  const addRep = (deptId: string, deptName: string) => {
    const v: any = {};
    Modal.confirm({
      title: tr("เพิ่มเซลล์ · {0}", deptName),
      content: (
        <Space direction="vertical" style={{ width: "100%" }}>
          <Input placeholder={tr("ชื่อ")} onChange={(e) => (v.name = e.target.value)} />
          <Input placeholder={tr("เบอร์โทร")} onChange={(e) => (v.phone = e.target.value)} />
          <Input placeholder="LINE ID" onChange={(e) => (v.lineId = e.target.value)} />
        </Space>
      ),
      okText: tr("เพิ่ม"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => (await run(api.purchasing.post(`/departments/${deptId}/reps`, v), tr("เพิ่มเซลล์แล้ว"))) && reload(),
    });
  };

  // แผนกแม่ (ซ้อนหลายชั้น) — ผู้แทนเห็นงานแผนกตัวเอง + แผนกย่อย (ระบบผู้แทน)
  const setParent = async (deptId: string, parentId: string | null) => (await run(api.purchasing.patch(`/departments/${deptId}`, { parentId }), tr("บันทึกแล้ว"))) && reload();
  // เรียงแบบ tree: แม่ก่อน ลูกเยื้องเข้าไป
  const deptTree = (ds: Supplier["departments"]) => {
    const out: { d: Supplier["departments"][number]; depth: number }[] = [];
    const walk = (parent: string | null, depth: number) => ds.filter((d) => (d.parentId || null) === parent && !out.some((o) => o.d.id === d.id)).forEach((d) => { out.push({ d, depth }); walk(d.id, depth + 1); });
    walk(null, 0);
    ds.filter((d) => !out.some((o) => o.d.id === d.id)).forEach((d) => out.push({ d, depth: 0 }));
    return out;
  };

  const rows = list.filter((s) => !q || `${s.code} ${s.name}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageCard
        title={tr("ผู้ขาย")}
        extra={
          canEdit && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit("new")}>{tr("เพิ่มผู้ขาย")}</Button>
          )
        }
      >
        <Input.Search allowClear placeholder={tr("ค้นรหัส / ชื่อ")} style={{ width: 320 }} onChange={(e) => setQ(e.target.value)} />
      </PageCard>
      <PageCard title={tr("ทั้งหมด {0} ราย", rows.length)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          dataSource={rows}
          pagination={{ pageSize: 20 }}
          expandable={{
            expandedRowRender: (s: Supplier) => (
              <div>
                <List
                  size="small"
                  header={
                    <Space>
                      <b>{tr("แผนก / เซลล์")}</b>
                      {canEdit && <Button size="small" icon={<PlusOutlined />} onClick={() => addDept(s)}>{tr("เพิ่มแผนก")}</Button>}
                    </Space>
                  }
                  dataSource={deptTree(s.departments)}
                  locale={{ emptyText: tr("ยังไม่มีแผนก") }}
                  renderItem={({ d, depth }) => (
                    <List.Item
                      style={{ paddingLeft: 16 + depth * 24 }}
                      actions={[
                        ...(canEdit ? [<Select key="parent" size="small" style={{ width: 190 }} allowClear placeholder={tr("อยู่ใต้แผนก…")} value={d.parentId || undefined} onChange={(v) => setParent(d.id, v || null)} options={s.departments.filter((x) => x.id !== d.id).map((x) => ({ value: x.id, label: tr("อยู่ใต้ {0}", x.name) }))} />] : []),
                        ...(canRep ? [<a key="rep" onClick={() => addRep(d.id, d.name)}>{tr("เพิ่มเซลล์")}</a>] : []),
                      ]}
                    >
                      <Space wrap>
                        {depth > 0 && <Typography.Text type="secondary">└</Typography.Text>}
                        <b>{d.name}</b>
                        {d.reps.map((r) => (
                          <Tag key={r.id}>
                            {r.name}
                            {r.phone ? ` · ${r.phone}` : ""}
                            {r.lineId ? ` · LINE ${r.lineId}` : ""}
                          </Tag>
                        ))}
                      </Space>
                    </List.Item>
                  )}
                />
              </div>
            ),
          }}
          columns={[
            { title: tr("รหัส"), dataIndex: "code" },
            { title: tr("ชื่อ"), dataIndex: "name" },
            { title: tr("เครดิต"), dataIndex: "creditDays", align: "right", render: (v) => tr("{0} วัน", v) },
            { title: tr("การจ่าย"), dataIndex: "payMode", render: (v) => PAY_MODE[v] || v },
            { title: "VAT", dataIndex: "vat", render: (v) => (v ? tr("มี") : tr("ไม่มี")) },
            { title: tr("อายุขั้นต่ำ"), dataIndex: "minExpiryMonths", align: "right", render: (v) => tr("{0} เดือน", v) },
            { title: tr("สถานะ"), dataIndex: "active", render: (v) => (v ? <Tag color="green">{tr("ใช้งาน")}</Tag> : <Tag>{tr("ปิด")}</Tag>) },
            { title: "", render: (_, s: Supplier) => canEdit && <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(s)} /> },
          ]}
        />
      </PageCard>

      <Modal
        title={editing === "new" ? tr("เพิ่มผู้ขาย") : tr("แก้ผู้ขาย {0}", (editing as Supplier)?.code || "")}
        open={!!editing}
        okText={tr("บันทึก")}
        cancelText={tr("ยกเลิก")}
        onOk={save}
        onCancel={() => setEditing(null)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="code" label={tr("รหัสผู้ขาย (ตาม MemberSoft)")} rules={[{ required: true, message: tr("ใส่รหัส") }]}>
            <Input disabled={editing !== "new"} />
          </Form.Item>
          <Form.Item name="name" label={tr("ชื่อ")} rules={[{ required: true, message: tr("ใส่ชื่อ") }]}>
            <Input />
          </Form.Item>
          <Space wrap>
            <Form.Item name="creditDays" label={tr("เครดิต (วัน)")}>
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="payMode" label={tr("การจ่าย")}>
              <Select style={{ width: 180 }} options={Object.entries(PAY_MODE).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            <Form.Item name="minExpiryMonths" label={tr("อายุสินค้าขั้นต่ำ (เดือน)")}>
              <InputNumber min={0} />
            </Form.Item>
          </Space>
          <Space size="large">
            <Form.Item name="vat" label={tr("มี VAT")} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="active" label={tr("ใช้งาน")} valuePropName="checked">
              <Switch disabled={editing === "new"} />
            </Form.Item>
          </Space>
          <Typography.Text type="secondary">{tr("รหัสแก้ไม่ได้หลังสร้าง")}</Typography.Text>
        </Form>
      </Modal>
    </div>
  );
}
