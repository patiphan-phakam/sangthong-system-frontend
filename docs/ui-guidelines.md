# แนวกลาง UI หน้าหลังบ้าน (`/page/*`)

เริ่มใช้ 2026-12-23 (รอบ foundation ของงานปรับ UX/UI) — ใช้ antd เหมือนเดิม ไม่เปลี่ยน library
หน้าผู้แทน (`/partner`, `/rep*`) มีธีมของตัวเองที่ `app/partner/ui.tsx` ไม่อยู่ในแนวนี้

## ที่มาของค่า

| อะไร | อยู่ที่ |
|---|---|
| สี / ระยะ / antd theme (`appTheme`) | `config/theme.ts` (`UI`, `SPACE`) |
| ฟอนต์ + ConfigProvider ราก | `app/layout.tsx` |
| กรอบหน้า (เมนูข้าง, หัวเว็บ, breadcrumb) | `app/page/layout.tsx`, `components/Navigation/index.tsx` |
| เมนู + หาเมนูของหน้าปัจจุบัน | `config/menu.tsx` (`findMenuFor`, `menuKeysFor`, `itemBreadcrumbMenu`) |
| หัวการ์ดหน้า | `app/lib/pif/page-card.tsx` (`PageCard`) |
| สถานะโหลด | `app/lib/pif/api.ts` (`useLoad` → `error`, `errorStatus`), `app/lib/pif/load-state.tsx` |
| ตัวเลขสรุปหัวหน้า | `app/lib/pif/stat-row.tsx` (`StatRow` — `major` ตัวใหญ่, `tone` danger/warning) |
| ตัวช่วยตาราง | `app/lib/pif/table-ui.tsx` (`openRow` แถวกดเปิด + คีย์บอร์ด, `tableEmpty` ว่าง/โหลดพลาด) |
| CSS กลาง | `app/globals.css` หัวข้อ "แนวกลาง UI" |

## สี

ใช้ `UI.*` จาก `config/theme.ts` ไม่พิมพ์ hex เองในหน้าใหม่ — หรือใช้ token ของ antd (`type="primary"`, `danger`, `Typography.Text type="secondary"`) ซึ่งผูกค่าเดียวกันแล้ว

| ชื่อ | ค่า | ใช้กับ |
|---|---|---|
| `primary` | `#00a191` | หัวเว็บ ปุ่มหลัก (สีแบรนด์เดิม) |
| `primaryDark` | `#007f73` | ลิงก์ ตัวเลขยอดสำคัญ (เช่น ยอดรวม POS) |
| `primarySoft` | `#e6f6f4` | พื้นแถว/เมนูที่ถูกเลือก |
| `danger` | `#cf1322` | ผิด / ค้าง / เกินกำหนด / ลบ เท่านั้น |
| `warning` | `#d46b08` | เตือน ต้องดู |
| `success` | `#389e0d` | สำเร็จ / ผ่าน |
| `textSecondary` | `#595959` | ข้อความรอง — **ไม่ใช้ `#8c8c8c` กับตัวเล็ก** (จางเกิน อ่านยาก) |
| `bgLayout` | `#eef1f0` | พื้นหลังหน้า |

ไม่ใช้สีน้ำเงิน default ของ antd (`#1677ff`) เป็นสีเน้น — ระบบนี้สีหลักคือเขียว

## ตัวอักษร

- **IBM Plex Sans Thai** 400 (เนื้อหา) / 600 (หัวข้อ ตัวเลขสำคัญ) โหลดผ่าน `next/font/google` — ตั้งใน antd `token.fontFamily` และ `body`
- ขนาดพื้นฐาน 14px, ระยะบรรทัด 1.6 (สระบน/ล่าง วรรณยุกต์ไม่ชนบรรทัดข้างเคียง)
- ตัวเลขในตาราง / Statistic / Descriptions / InputNumber เป็น `tabular-nums` อัตโนมัติ (หลักตรงกัน) — ที่อื่นใส่ class `tnum`
- `next build` ต้องโหลดฟอนต์จาก Google ได้ — ถ้าเครื่องมี proxy ที่ใช้ใบรับรองของตัวเอง (error `SELF_SIGNED_CERT_IN_CHAIN`) ให้ export ใบรับรองของ macOS แล้วรันด้วย `NODE_EXTRA_CA_CERTS`:
  `security find-certificate -a -p /Library/Keychains/System.keychain /System/Library/Keychains/SystemRootCertificates.keychain > /tmp/ca.pem && NODE_EXTRA_CA_CERTS=/tmp/ca.pem npx next build`

## ระยะ

ใช้ชุด 4 / 8 / 12 / 16 / 24 (`SPACE.xs … xl`) — การ์ดเว้นใน 16, ระหว่างการ์ด 12

## กรอบหน้า

- เมนูข้างกว้าง 240px ติดอยู่กับที่ (เลื่อนในตัวเอง) — ไฮไลต์หน้าปัจจุบันและกางกลุ่มของมันเอง รวมหน้าลูก (`/page/master/products/123` → "สินค้า หน่วย ราคา")
- ชื่อเมนูใช้ภาษาไทยผ่าน `tr()` ทุกรายการ (โหมดอังกฤษแปลจาก `i18n-en.json`)
- มือถือ (< 768px): ไม่มีแถบ breadcrumb / ปุ่มพิมพ์ — เมนูอยู่ในปุ่มซ้ายบน, ชื่อผู้ใช้ตัดด้วย … ถ้ายาว
- เมนูชื่อผู้ใช้มีแค่ "ออกจากระบบ" (เดิมมี Profile ที่ชี้หน้าที่ไม่มีอยู่)

## หัวหน้า (`PageCard`)

- ชื่อหน้าซ้าย ปุ่มขวา — มือถือปุ่มขึ้นบรรทัดใหม่ได้ ไม่เบียดชื่อ
- การ์ดที่ไม่ต้องมีหัว: ไม่ส่ง `title` (ไม่ต้องส่ง `" "`)

## สถานะโหลด / ผิดพลาด / ว่าง

`useLoad()` คืน `error` (ข้อความ) และ `errorStatus` (HTTP) เพิ่ม — **"โหลดไม่สำเร็จ" ต้องไม่แสดงเหมือน "ไม่มีข้อมูล"**

```tsx
const today = useLoad<any>(() => api.hr.get("/me/today"), [api]);
if (!today.data) return <LoadState load={today} empty={<Alert message="ยังไม่มีทะเบียนพนักงาน — แจ้ง HR" />}>{() => null}</LoadState>;
```

- โหลดครั้งแรก → Skeleton · โหลดซ้ำตอนมีข้อมูลอยู่แล้ว → แสดงข้อมูลเดิมต่อ
- ผิดพลาด → "โหลดข้อมูลไม่สำเร็จ" + ข้อความจาก API + ปุ่ม "ลองใหม่"
- ว่าง หรือ API ตอบ 404 (และส่ง `empty` มา) → `empty` — บอกว่าต้องทำอะไรต่อ ไม่ใช่แค่ "ไม่มีข้อมูล"
- ตาราง: `loading={x.loading}` ตามเดิม + `locale={tableEmpty(x, "ข้อความตอนว่าง")}` — ถ้า `x.error` จะแสดง `<LoadError>` แทนตารางว่าง

## ตัวเลขสรุป

ใช้ `StatRow` — ตัวเลขที่ต้องตัดสินใจ (เช่น ยอดค้าง, เกินกำหนด) เป็น `major` ไม่เกิน 2 ตัว ที่เหลือตัวเล็ก · สีแดงเฉพาะค่าที่ผิด/ค้างจริง (> 0)

## ตาราง

- `size="small"`, ตัวเลขชิดขวา, ตารางกว้างใส่ `scroll={{ x: "max-content" }}` ให้เลื่อนแนวนอนบนมือถือ
- แถวที่คลิกเปิดรายละเอียด: `rowClassName={() => "row-clickable"}` + `onRow={(r) => openRow(() => เปิด(r))}` (Enter/Space เปิดได้)
- ข้อความตอนว่างบอกสิ่งที่ทำต่อได้ เช่น "ยังไม่มีรายการ — ยิงบาร์โค้ดหรือค้นชื่อสินค้า"

## ปุ่ม

- ปุ่มหลัก (`type="primary"`) 1 ปุ่มต่อพื้นที่
- `danger` เฉพาะการลบ/ทำลายข้อมูล — ไม่ใช่การกระทำปกติ (เช่น "ออกงาน")
- การกระทำที่ย้อนไม่ได้ (จบบิล ยกเลิกเอกสาร) ต้องยืนยันก่อน และวางแยกจากปุ่มปกติ
- ปุ่มที่กดไม่ได้ ต้องมีเหตุผลอยู่ใกล้ปุ่ม

## ข้อความ

- ภาษาไทยทั้งหมด ผ่าน `tr()` — ประโยคสั้น คำกริยาตรงๆ
- ชื่อการกระทำเดียวกันตลอดขั้นตอน: ปุ่ม "รับชำระ" → แจ้ง "รับชำระแล้ว"
- แจ้งผิดพลาดบอกว่าเกิดอะไรและแก้อย่างไร ไม่ใช้ "error" / "success" ลอยๆ
