"use client";
// แท็บข้อมูลยา: เลข อย. รูปแบบยา ประเภทตามกฎหมาย การเก็บรักษา ต้องเภสัชกร + ตัวยาสำคัญ (ความแรง) + วิธีบริหารยา + กลุ่มยา
// API: PUT /products/:id/drug ส่งทั้งชุด (ตัวยา/วิธีบริหาร/กลุ่มยา ถูกแทนที่ทั้งชุด)
import { tr } from "@/app/lib/pif/i18n";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Col, Form, Input, InputNumber, Row, Select, Space, Switch, Typography } from "antd";
import Link from "next/link";
import { useEffect } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { refLabel, useRefs } from "@/app/lib/pif/master";

const STRENGTH_UNITS = ["mg", "mcg", "g", "ml", "mg/ml", "mg/5ml", "IU", "%"];

export function DrugTab({ product, canEdit, onSaved }: { product: any; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const refs = useRefs(["dosage-form", "legal-class", "route", "drug-class", "active-ingredient"]);

  useEffect(() => {
    const d = product.drug || {};
    form.setFieldsValue({
      fdaRegNo: d.fdaRegNo,
      dosageForm: d.dosageForm?.code,
      legalClass: d.legalClass?.code,
      storageCondition: d.storageCondition,
      needsPharmacist: !!d.needsPharmacist,
      indication: d.indication,
      usage: d.usage,
      caution: d.caution,
      ingredients: (product.ingredients || []).map((x: any) => ({
        genericName: x.ingredient?.genericName,
        atcCode: x.ingredient?.atcCode,
        strength: x.strength != null ? Number(x.strength) : undefined,
        strengthUnit: x.strengthUnit,
        strengthBasis: x.strengthBasis,
      })),
      routes: (product.routes || []).map((x: any) => x.route?.code),
      drugClasses: (product.drugClasses || []).map((x: any) => x.drugClass?.code),
    });
  }, [product, form]);

  const opts = (k: string) => (refs[k] || []).filter((r: any) => r.active !== false).map((r: any) => ({ value: r.code, label: `${r.code} · ${refLabel(r)}` }));
  const ingredientOpts = (refs["active-ingredient"] || []).map((r: any) => ({ value: r.genericName, label: r.nameTh ? `${r.genericName} (${r.nameTh})` : r.genericName }));
  const atcOf = (name: string) => ((refs["active-ingredient"] || []).find((r: any) => r.genericName?.toLowerCase() === String(name || "").toLowerCase()) as any)?.atcCode;

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const blank = (x: any) => (x === "" || x === undefined ? null : x);
    const body = {
      fdaRegNo: blank(v.fdaRegNo?.trim()),
      dosageForm: blank(v.dosageForm),
      legalClass: blank(v.legalClass),
      storageCondition: blank(v.storageCondition?.trim()),
      needsPharmacist: !!v.needsPharmacist,
      indication: blank(v.indication?.trim()),
      usage: blank(v.usage?.trim()),
      caution: blank(v.caution?.trim()),
      ingredients: (v.ingredients || []).map((x: any) => ({
        genericName: x.genericName.trim(),
        atcCode: blank(x.atcCode?.trim()),
        strength: x.strength,
        strengthUnit: x.strengthUnit,
        strengthBasis: blank(x.strengthBasis?.trim()),
      })),
      routes: v.routes || [],
      drugClasses: v.drugClasses || [],
    };
    if (await run(api.master.put(`/products/${product.id}/drug`, body), tr("บันทึกข้อมูลยาแล้ว"))) onSaved();
  };

  const emptyRefs = ["dosage-form", "legal-class", "route", "drug-class"].some((k) => refs[k] && refs[k].length === 0);

  return (
    <div style={{ maxWidth: 960 }}>
      {!product.productType?.isDrug && (
        <Alert style={{ marginBottom: 12 }} type="info" showIcon message={tr("ประเภทสินค้านี้ ({0}) ไม่ใช่ยา — ใส่ข้อมูลยาได้ แต่ปกติใช้กับประเภทยา/สมุนไพร", refLabel(product.productType))} />
      )}
      {emptyRefs && (
        <Alert
          style={{ marginBottom: 12 }}
          type="warning"
          showIcon
          message={<span>{tr("ยังไม่มีตัวเลือกรูปแบบยา / ประเภทยา / วิธีบริหาร / กลุ่มยา บางรายการ — เพิ่มได้ที่")} <Link href="/page/master/reference">{tr("ข้อมูลอ้างอิง")}</Link></span>}
        />
      )}
      <Form form={form} layout="vertical" disabled={!canEdit}>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item name="fdaRegNo" label={tr("เลขทะเบียน อย.")} rules={[{ max: 50 }]}>
              <Input placeholder={tr("เช่น 1A 15/40")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="dosageForm" label={tr("รูปแบบยา")}>
              <Select allowClear showSearch optionFilterProp="label" options={opts("dosage-form")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="legalClass" label={tr("ประเภทยาตามกฎหมาย")}>
              <Select allowClear showSearch optionFilterProp="label" options={opts("legal-class")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item name="storageCondition" label={tr("การเก็บรักษา")} rules={[{ max: 200 }]}>
              <Input placeholder={tr("เช่น เก็บที่อุณหภูมิต่ำกว่า 30°C พ้นแสง")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="needsPharmacist" label={tr("ต้องจ่ายโดยเภสัชกร")} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="usage" label={tr("วิธีใช้ (ค่าเริ่มบนฉลากยา — แก้ตอนขายได้)")} rules={[{ max: 500 }]}>
              <Input.TextArea rows={2} placeholder={tr("เช่น รับประทานครั้งละ 1 เม็ด วันละ 3 ครั้ง หลังอาหาร")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="indication" label={tr("สรรพคุณ / ข้อบ่งใช้")} rules={[{ max: 500 }]}>
              <Input.TextArea rows={2} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="caution" label={tr("ข้อควรระวัง (ฉลากยา)")} rules={[{ max: 500 }]}>
              <Input.TextArea rows={2} placeholder={tr("เช่น อาจทำให้ง่วงซึม")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="routes" label={tr("วิธีบริหารยา")}>
              <Select mode="multiple" allowClear optionFilterProp="label" options={opts("route")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="drugClasses" label={tr("กลุ่มยา")}>
              <Select mode="multiple" allowClear optionFilterProp="label" options={opts("drug-class")} />
            </Form.Item>
          </Col>
        </Row>

        <Typography.Title level={5}>{tr("ตัวยาสำคัญ")}</Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginTop: -4 }}>
          {tr("พิมพ์ชื่อสามัญ (อังกฤษ) — ถ้ายังไม่มีในระบบจะสร้างให้อัตโนมัติ · ความแรงเช่น 500 mg ต่อเม็ด, 120 mg/5ml")}
        </Typography.Paragraph>
        <Form.List name="ingredients">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name }) => (
                <Space key={key} align="baseline" wrap style={{ display: "flex", marginBottom: 4 }}>
                  <Form.Item name={[name, "genericName"]} rules={[{ required: true, whitespace: true, message: tr("ใส่ชื่อตัวยา") }]} style={{ width: 240 }}>
                    <AutoComplete
                      options={ingredientOpts}
                      placeholder={tr("ชื่อสามัญ เช่น Paracetamol")}
                      filterOption={(input, o) => String(o?.value || "").toLowerCase().includes(input.toLowerCase())}
                      onSelect={(val: string) => {
                        const atc = atcOf(val);
                        if (atc) form.setFieldValue(["ingredients", name, "atcCode"], atc);
                      }}
                    />
                  </Form.Item>
                  <Form.Item name={[name, "strength"]} rules={[{ required: true, message: tr("ใส่ความแรง") }]}>
                    <InputNumber min={0.0001} placeholder={tr("ความแรง")} style={{ width: 110 }} />
                  </Form.Item>
                  <Form.Item name={[name, "strengthUnit"]} rules={[{ required: true, message: tr("ใส่หน่วย") }]}>
                    <AutoComplete options={STRENGTH_UNITS.map((u) => ({ value: u }))} placeholder={tr("หน่วย")} style={{ width: 100 }} />
                  </Form.Item>
                  <Form.Item name={[name, "strengthBasis"]}>
                    <Input placeholder={tr("ต่อ เช่น ต่อเม็ด")} style={{ width: 140 }} />
                  </Form.Item>
                  <Form.Item name={[name, "atcCode"]}>
                    <Input placeholder={tr("รหัส ATC")} style={{ width: 110 }} maxLength={10} />
                  </Form.Item>
                  {canEdit && <MinusCircleOutlined onClick={() => remove(name)} />}
                </Space>
              ))}
              {canEdit && (
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ strengthUnit: "mg" })} style={{ marginBottom: 16 }}>
                  {tr("เพิ่มตัวยา")}
                </Button>
              )}
            </>
          )}
        </Form.List>
      </Form>
      {canEdit && (
        <Button type="primary" onClick={save}>
          {tr("บันทึกข้อมูลยา")}
        </Button>
      )}
    </div>
  );
}
