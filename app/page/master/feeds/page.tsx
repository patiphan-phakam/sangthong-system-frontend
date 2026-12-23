"use client";
// ช่องส่งข้อมูลสินค้าให้ MemberSoft / ecommerce (VAL-0011 P-01, SRC-0084–0086)
// แก้สินค้าที่ข้อมูลหลักที่เดียว แล้ว MemberSoft กับ ecommerce มาดึงไปใช้ — หน้านี้ตั้งรูปแบบไฟล์ของ MemberSoft (JSON/CSV) + ดูตัวอย่าง
// key ของทั้งสองช่องอยู่ใน env ของเซิร์ฟเวอร์ (ไม่แสดงในหน้า)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Descriptions, Form, Radio, Select, Space, Switch, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";

const KeyTag = ({ set }: { set?: boolean }) => (set ? <Tag color="green">{tr("ตั้ง key แล้ว")}</Tag> : <Tag color="red">{tr("ยังไม่ตั้ง key — ช่องปิดอยู่")}</Tag>);

export default function FeedSettingsPage() {
  const api = usePif();
  const { can } = usePerms("master");
  const st = useLoad<any>(() => (api.ready ? api.master.get("/feed-settings") : null), [api]);
  const [form] = Form.useForm();
  const [preview, setPreview] = useState<string>("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (st.data) form.setFieldsValue(st.data.membersoft);
  }, [st.data, form]);
  const base = typeof window !== "undefined" ? `${window.location.origin}/svc/master` : "/svc/master";
  const save = async () => {
    const v = await form.validateFields();
    (await run(api.master.put("/feed-settings/membersoft", v), tr("บันทึกแล้ว"))) && st.reload();
  };
  const doPreview = async () => {
    setBusy(true);
    const r: any = await run(api.master.put("/feed-settings/membersoft/preview", form.getFieldsValue()));
    setBusy(false);
    if (r) setPreview(r.text);
  };
  const d = st.data;
  const editable = can("feed.manage");
  return (
    <Space direction="vertical" style={{ width: "100%" }} size={16}>
      <Alert type="info" showIcon message={tr("แก้สินค้าที่ข้อมูลหลักที่เดียว แล้ว MemberSoft กับ ecommerce มาดึงไปใช้ (VAL-0011 P-01)")} description={tr("ช่องนี้ส่งออกอย่างเดียว — ไม่มีช่องให้ MemberSoft/ecommerce เขียนกลับ · key อยู่ที่เซิร์ฟเวอร์ ขอจากผู้ดูแลระบบ")} />
      <PageCard title={tr("MemberSoft")} extra={<KeyTag set={d?.membersoftKeySet} />}>
        <Descriptions size="small" column={1} bordered style={{ marginBottom: 16 }}>
          <Descriptions.Item label={tr("ดึงทั้งหมด")}><Typography.Text code copyable>{`${base}/feed/membersoft/products?key=<KEY>`}</Typography.Text></Descriptions.Item>
          <Descriptions.Item label={tr("เฉพาะที่เปลี่ยน")}><Typography.Text code copyable>{tr("{0}/feed/membersoft/products?key=<KEY>&since=<เวลาที่ดึงครั้งก่อน>", base)}</Typography.Text></Descriptions.Item>
          <Descriptions.Item label={tr("เวลาเซิร์ฟเวอร์")}><Typography.Text code copyable>{`${base}/feed/membersoft/time?key=<KEY>`}</Typography.Text> <Typography.Text type="secondary">{tr("— ดึงก่อนดึงสินค้า แล้วใช้เป็น since รอบถัดไป (มีใน header X-Server-Time ด้วย)")}</Typography.Text></Descriptions.Item>
          <Descriptions.Item label={tr("บังคับรูปแบบ")}><Typography.Text type="secondary">{tr("ใส่ &fmt=csv หรือ &fmt=json ทับค่าที่ตั้งด้านล่างได้")}</Typography.Text></Descriptions.Item>
        </Descriptions>
        <Form form={form} layout="vertical" disabled={!editable} style={{ maxWidth: 720 }}>
          <Form.Item name="format" label={tr("รูปแบบ")}>
            <Radio.Group options={[{ value: "csv", label: "CSV" }, { value: "json", label: "JSON" }]} optionType="button" />
          </Form.Item>
          <Form.Item noStyle shouldUpdate>
            {() =>
              form.getFieldValue("format") === "csv" && (
                <Space wrap size={24} align="start">
                  <Form.Item name="delimiter" label={tr("ตัวคั่น")}>
                    <Select style={{ width: 140 }} options={[{ value: ",", label: tr(", (จุลภาค)") }, { value: "|", label: "| (pipe)" }, { value: ";", label: "; (semicolon)" }, { value: "tab", label: "Tab" }]} />
                  </Form.Item>
                  <Form.Item name="header" label={tr("แถวหัวคอลัมน์")} valuePropName="checked"><Switch /></Form.Item>
                  <Form.Item name="lineEnd" label={tr("ขึ้นบรรทัด")}>
                    <Radio.Group options={[{ value: "crlf", label: "CRLF (Windows)" }, { value: "lf", label: "LF" }]} />
                  </Form.Item>
                  <Form.Item name="levels" label={tr("คอลัมน์ราคา (ว่าง = ทุกระดับ)")}>
                    <Select mode="multiple" style={{ minWidth: 220 }} options={(d?.levels || []).map((l: any) => ({ value: l.code, label: `${l.code} ${l.name}` }))} />
                  </Form.Item>
                </Space>
              )
            }
          </Form.Item>
          <Space wrap size={24}>
            <Form.Item name="encoding" label={tr("ภาษาไทย (encoding)")}>
              <Radio.Group options={[{ value: "utf-8", label: "UTF-8" }, { value: "tis-620", label: tr("TIS-620 (FoxPro/Windows ไทยเดิม)") }]} />
            </Form.Item>
            <Form.Item name="activeOnly" label={tr("เฉพาะสินค้าที่ใช้งาน")} valuePropName="checked" tooltip={tr("ปิด = ส่งทุกตัว พร้อมคอลัมน์ status/deleted ให้ MemberSoft ปิดสินค้าเอง")}><Switch /></Form.Item>
          </Space>
          <Space>
            <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>
            <Button loading={busy} onClick={doPreview} disabled={false}>{tr("ดูตัวอย่าง 5 สินค้า")}</Button>
          </Space>
        </Form>
        {form.getFieldValue("format") !== "json" && d?.columns && (
          <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
            {tr("CSV: 1 แถว = สินค้า × หน่วย (หน่วยเล็กสุดก่อน) · ราคา = ราคาซื้อ 1 หน่วยของระดับนั้น · stock_base = คงเหลือขายได้ในหน่วยเล็กสุด · barcodes คั่นด้วยช่องว่าง")}
          </Typography.Paragraph>
        )}
        {preview && <pre style={{ marginTop: 12, maxHeight: 360, overflow: "auto", background: "#fafafa", padding: 12, fontSize: 12 }}>{preview}</pre>}
      </PageCard>
      <PageCard title="ecommerce" extra={<KeyTag set={d?.ecommerceKeySet} />}>
        <Descriptions size="small" column={1} bordered>
          <Descriptions.Item label={tr("สินค้า (JSON, หน้าละ ≤ 500)")}><Typography.Text code copyable>{`${base}/feed/products?since=&after=`}</Typography.Text></Descriptions.Item>
          <Descriptions.Item label={tr("คงเหลือ")}><Typography.Text code copyable>{`${base}/feed/stock`}</Typography.Text></Descriptions.Item>
          <Descriptions.Item label={tr("ระดับราคา")}><Typography.Text code copyable>{`${base}/feed/price-levels`}</Typography.Text></Descriptions.Item>
          <Descriptions.Item label="header">x-api-key</Descriptions.Item>
        </Descriptions>
      </PageCard>
    </Space>
  );
}
