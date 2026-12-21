# ระบบผู้แทน — หน้าร้าน `app/page/partner/*` + หน้าผู้แทน `app/partner/*` (เพิ่ม 2026-12-20, ช่วงที่ 1)

ผู้แทน/เซลล์ของบริษัทยาเข้าใช้เว็บแยกที่ **`rep.sangthongadmin.com`** (UAT: `uat-rep.sangthongadmin.com`) — โดเมนนี้ `/` = `/partner`, `/login` = `/partner/login` ฯลฯ และเปิดได้แค่หน้าผู้แทน + `/svc/partner/*` (หน้าพนักงาน `/page/*`, `/api/*`, `/svc/<อื่น>` = 404 ที่ `next.config.js` และ nginx) · โดเมนหลักยังเข้า `/partner` ได้ · ลิงก์ตั้งรหัสที่ร้านส่งใช้ `REP_PORTAL_URL` (ฝังตอน build, ไม่ตั้ง = `https://rep.sangthongadmin.com`; localhost ใช้ `<ที่อยู่ปัจจุบัน>/partner`) · เข้าด้วย**บัญชีผู้แทน** (ไม่ใช่บัญชีพนักงาน — ไม่ผ่าน next-auth) ใช้ได้ทั้งมือถือและคอม · ข้อมูลชุดเดียวกับระบบหลัก (service `partner` ผ่าน `/svc/partner/*`)

## หน้าผู้แทน (`app/partner/*` — ไม่ใช้ login พนักงาน)

| หน้า | ทำอะไร | API |
|---|---|---|
| `/partner/login` | เข้าสู่ระบบ (`?next=` กลับหน้าเดิม) | `POST /svc/partner/rep/login` |
| `/partner/set-password#<token>` | ตั้งรหัสผ่านจากลิงก์ที่ร้านส่ง (token อยู่หลัง `#` — ไม่ไปอยู่ใน log ของ server) แล้วเข้าระบบเลย | `POST …/rep/invite/check`, `…/invite/accept` |
| `/partner` | หน้าแรก: ประกาศจากร้าน (กดอ่าน = บันทึกอ่านแล้ว) + การ์ดต่อบริษัท/แผนก: PO รอตอบ, PO ค้าง, รอแจ้งจัดส่ง, ของคืนค้าง (เตือนแดงเมื่อต้องรับทราบก่อนตอบ PO), ดีล/ข้อเสนอรอร้านตรวจ — โหลดตอนเปิด/กดรีเฟรช ไม่ดึงซ้ำอัตโนมัติ | `GET …/rep/dashboard`, `POST …/rep/announcements/:id/read` |
| `/partner/work/:repId[?tab=deals]` | งานของเซลล์ 1 คน: แท็บ PO/ของคืน/ข้อเสนอ และแท็บดีลสินค้า — หน้าจอชุดเดียวกับลิงก์เดิม (`RepPoView`, `RepDealsView` แบบ `embedded`) | `/svc/partner/rep/x/:repId/<rep\|rep-deals\|rep-returns\|rep-proposals\|rep-files>…` |
| `/partner/profile` | ข้อมูลติดต่อ (แก้เองได้), บริษัท/แผนกที่ผูก (ร้านแก้), เปลี่ยนรหัสผ่าน (เครื่องอื่นต้องเข้าใหม่) | `GET/POST …/rep/me`, `POST …/rep/password` |

- โครง: `app/partner/shell.tsx` (`PartnerShell` แถบบน + เมนู + ตรวจล็อกอิน — 401 → ไปหน้า login, `PartnerPlain` หน้าไม่ต้องล็อกอิน) · พื้นหลังสว่างเสมอ (มือถือโหมดมืด)
- ส่งคำสั่งด้วย `partnerApi` / `repApi` (`app/lib/pif/rep-api.ts`) ซึ่งใส่ header `x-rep: 1` ให้เอง (service ปฏิเสธคำสั่งเขียนที่ไม่มี) · cookie ล็อกอินเป็น httpOnly — หน้าเว็บอ่านไม่ได้
- **ลิงก์เดิม** `/rep/:token`, `/rep-deals/:token` ยังใช้ได้ — ใช้ component เดียวกัน (`app/lib/pif/rep-po-view.tsx`, `rep-deals-view.tsx`); ที่อยู่ API เลือกด้วย `repUrl(kind, token, rest)` — token แบบ `partner:<repId>` (`partnerToken()`) = ระบบผู้แทน ไม่งั้น = ลิงก์เดิม (`/svc/purchasing/public/…`) · `PoThread`/`FilePicker`/`RepReturnsCard`/`RepProposalCard` ใช้ทางเดียวกัน

## หน้าร้าน (`app/page/partner/*`, เมนู จัดซื้อ)

| หน้า | ทำอะไร | API |
|---|---|---|
| `/page/partner/accounts` | บัญชีผู้แทน: สร้าง (ชื่อผู้ใช้ a-z0-9._- แก้ไม่ได้, เลือกเซลล์ บริษัท·แผนก·ชื่อ หลายคนได้) → **ส่งลิงก์ตั้งรหัส** (แสดงครั้งเดียว 24 ชม. คัดลอกส่ง LINE — ลืมรหัสก็ใช้ปุ่มเดียวกัน) · แผงรายละเอียด: แก้/เปลี่ยนเซลล์, ออกจากระบบทุกเครื่อง/ปลดล็อก, ปิด (ต้องมีเหตุผล)/เปิดบัญชี, ประวัติลิงก์, ประวัติการทำงาน | `GET/POST/PATCH /svc/partner/accounts…`, รายชื่อเซลล์จาก `GET /svc/purchasing/suppliers` |
| `/page/partner/announcements` | ประกาศถึงผู้แทน: หัวข้อ/ข้อความ, ถึงทุกบริษัทหรือเลือกบริษัท, ช่วงวัน, ปักหมุด, เปิด/ปิด, ดูคนอ่าน | `GET/POST/PATCH /svc/partner/announcements…`, `GET …/:id/reads` |

- ปุ่มซ่อนตามสิทธิ์ `usePerms("partner")`: `partner.account.manage`, `partner.announcement.manage` (ตั้งที่ จัดซื้อ → ตั้งค่าสิทธิ์ แท็บ "ระบบผู้แทน")
- เมนูใช้สิทธิ์เมนูเดียวกับ "ผู้ขาย" (`pc-s`)
- **แผนกแม่/แผนกย่อย**: หน้า จัดซื้อ → ผู้ขาย เปิดแถวบริษัท → แต่ละแผนกเลือก "อยู่ใต้ …" (`PATCH /svc/purchasing/departments/:id {parentId}`) — แสดงเป็น tree เยื้อง · ผู้แทนเห็นงานแผนกตัวเอง + แผนกย่อยทุกชั้น
