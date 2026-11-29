"use client";
// บาร์โค้ด: 1 บาร์โค้ด = 1 สินค้า · เพิ่ม/แก้ได้ทุกคน · ลบได้เฉพาะผู้มีสิทธิ์ พร้อมเหตุผล
import { DeleteOutlined, EditOutlined, PlusOutlined, ScanOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Form, Input, Modal, Select, Space, Table } from "antd";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductPicker, useProductNames, useProductUnits } from "@/app/lib/pif/pickers";

function UnitSelect({ proId, value, onChange }: { proId?: string; value?: string; onChange?: (v: string) => void }) {
  const units = useProductUnits(proId);
  return (
    <Select
      value={value}
      onChange={onChange}
      placeholder="หน่วยที่บาร์โค้ดนี้หมายถึง"
      options={(units.length ? units : value ? [{ unitName: value, unitNum: 0 }] : []).map((u) => ({ value: u.unitName, label: u.unitNum ? `${u.unitName} (×${u.unitNum})` : u.unitName }))}
    />
  );
}

export default function BarcodesPage() {
  const api = usePif();
  const { can } = usePerms("inventory");
  const [proId, setProId] = useState<string>();
  const list = useLoad<any[]>(() => (api.ready ? api.inventory.get("/barcodes", { params: { proId } }) : null), [api, proId]);
  const locations = useLoad<any[]>(() => (api.ready ? api.inventory.get("/locations") : null), [api]);
  const locById = Object.fromEntries((locations.data || []).map((l) => [l.id, l.code]));
  const names = useProductNames((list.data || []).map((b) => b.proId));
  const [scan, setScan] = useState("");
  const [found, setFound] = useState<any>(null);
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [form] = Form.useForm();
  const formPro = Form.useWatch("proId", form);

  const lookup = async () => {
    if (!scan.trim()) return;
    try {
      const r = await api.inventory.get(`/barcodes/${encodeURIComponent(scan.trim())}`);
      setFound({ ok: true, ...r.data });
    } catch (e: any) {
      setFound({ ok: false, code: scan.trim(), message: e?.response?.data?.message || "ไม่รู้จักบาร์โค้ดนี้" });
    }
  };

  const open = (b: any | "new", code?: string) => {
    setEditing(b);
    form.setFieldsValue(b === "new" ? { code, proId: undefined, unitName: undefined, defaultLocationCode: undefined } : { code: b.code, proId: b.proId, unitName: b.unitName, defaultLocationCode: locById[b.defaultLocationId] });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r =
      editing === "new"
        ? await run(api.inventory.post("/barcodes", v), "เพิ่มบาร์โค้ดแล้ว")
        : await run(api.inventory.patch(`/barcodes/${encodeURIComponent(v.code)}`, { unitName: v.unitName, defaultLocationCode: v.defaultLocationCode || null }), "บันทึกแล้ว");
    if (r) {
      setEditing(null);
      setFound(null);
      setScan("");
      list.reload();
      locations.reload();
    }
  };
  const remove = (b: any) => {
    let reason = "";
    Modal.confirm({
      title: `ลบบาร์โค้ด ${b.code}`,
      content: <Input.TextArea rows={3} placeholder="เหตุผล (บังคับ)" onChange={(e) => (reason = e.target.value)} />,
      okText: "ลบ",
      okButtonProps: { danger: true },
      cancelText: "ยกเลิก",
      onOk: async () => {
        if (!reason.trim()) throw new Error("ใส่เหตุผล");
        // DELETE ส่ง body ผ่าน axios ต้องใส่ใน data
        (await run(api.inventory.delete(`/barcodes/${encodeURIComponent(b.code)}`, { data: { reason: reason.trim() } }), "ลบแล้ว")) && list.reload();
      },
    });
  };

  return (
    <div>
      <PageCard
        title="บาร์โค้ด"
        extra={can("barcode.add") && <Button type="primary" icon={<PlusOutlined />} onClick={() => open("new")}>เพิ่มบาร์โค้ด</Button>}
      >
        <Space wrap>
          <Input
            prefix={<ScanOutlined />}
            placeholder="ยิง / พิมพ์บาร์โค้ด แล้วกด Enter"
            style={{ width: 300 }}
            value={scan}
            onChange={(e) => setScan(e.target.value)}
            onPressEnter={lookup}
          />
          <ProductPicker value={proId} onChange={setProId} style={{ width: 380 }} placeholder="กรองตามสินค้า" />
          {proId && <a onClick={() => setProId(undefined)}>ล้าง</a>}
        </Space>
        {found && (
          <Alert
            style={{ marginTop: 12 }}
            type={found.ok ? "success" : "warning"}
            showIcon
            closable
            onClose={() => setFound(null)}
            message={found.ok ? `${found.code} → ${found.proId} (${found.unitName})` : `${found.code}: ${found.message}`}
            action={!found.ok && can("barcode.add") && <Button size="small" onClick={() => open("new", found.code)}>เพิ่มบาร์โค้ดนี้</Button>}
          />
        )}
      </PageCard>
      <PageCard title={`บาร์โค้ด ${list.data?.length ?? 0} รายการ`}>
        <Table
          rowKey="code"
          loading={list.loading}
          dataSource={list.data || []}
          pagination={{ pageSize: 20 }}
          columns={[
            { title: "บาร์โค้ด", dataIndex: "code" },
            { title: "สินค้า", render: (_, b: any) => `${b.proId} · ${names[b.proId] || ""}` },
            { title: "หน่วย", dataIndex: "unitName" },
            { title: "จุดวางประจำ", render: (_, b: any) => locById[b.defaultLocationId] || "-" },
            { title: "เพิ่มโดย", render: (_, b: any) => `${b.createdBy || "-"} · ${dateTime(b.createdAt)}` },
            {
              title: "",
              render: (_, b: any) => (
                <Space>
                  {can("barcode.edit") && <Button size="small" icon={<EditOutlined />} onClick={() => open(b)} />}
                  {can("barcode.delete") && <Button size="small" danger icon={<DeleteOutlined />} onClick={() => remove(b)} />}
                </Space>
              ),
            },
          ]}
        />
      </PageCard>

      <Modal title={editing === "new" ? "เพิ่มบาร์โค้ด" : `แก้บาร์โค้ด ${editing?.code || ""}`} open={!!editing} okText="บันทึก" cancelText="ยกเลิก" onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="บาร์โค้ด" rules={[{ required: true, message: "ใส่บาร์โค้ด" }]} extra="ยิงตอนแป้นภาษาไทยได้ ระบบแปลงเป็นตัวเลขให้">
            <Input disabled={editing !== "new"} />
          </Form.Item>
          <Form.Item name="proId" label="สินค้า" rules={[{ required: true, message: "เลือกสินค้า" }]} extra={editing !== "new" ? "เปลี่ยนสินค้าไม่ได้ — ลบแล้วเพิ่มใหม่" : undefined}>
            {editing === "new" ? <ProductPicker /> : <Input disabled />}
          </Form.Item>
          <Form.Item name="unitName" label="หน่วย" rules={[{ required: true, message: "เลือกหน่วย" }]}>
            <UnitSelect proId={formPro} />
          </Form.Item>
          <Form.Item name="defaultLocationCode" label="จุดวางประจำ (ถ้ามี)">
            <AutoComplete allowClear options={(locations.data || []).filter((l) => l.code !== "UNASSIGNED").map((l) => ({ value: l.code }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
