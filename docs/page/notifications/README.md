# แจ้งเตือนกลาง (กระดิ่ง) — `/page/notifications`

Backend: service `notify` (`/svc/notify` → port 4900) — รายละเอียดที่ `sangthong-system-backend/services/notify/CLAUDE.md`

| ส่วน | ไฟล์ | ทำอะไร |
|---|---|---|
| กระดิ่งบนแถบด้านบน | `app/lib/pif/notify-bell.tsx` (`NotifyBell`, ใส่ใน `components/Navigation`) | ตัวเลขยังไม่อ่าน · popover ยังไม่อ่าน/ทั้งหมด · อ่านทั้งหมด · กดเรื่องแล้วไปหน้านั้น (นับว่าอ่าน) · ปุ่มทำเป็นอ่านแล้ว/ยังไม่อ่าน |
| หน้ารวม | `app/page/notifications/page.tsx` | ทุกเรื่อง กรองตามระบบ · ดึงใหม่ทันที · บอกระบบที่ดึงไม่ได้ |
| ตั้งค่า | `app/page/notifications/settings/page.tsx` | ตัวเลขวัน (เจ้าหนี้ล่วงหน้า, PO ค้างส่ง, ไม่ได้ CN, ยาใกล้หมดอายุ) · ต่อเรื่อง เปิด/ปิด, ให้เห็นเพิ่ม, ไม่ให้เห็น (ชื่อผู้ใช้) — แก้ได้เฉพาะ `notify.manage` |

## ไม่ยิง API วน (VAL-0010 N-07)

ห้ามใช้ `setInterval` ดึงแจ้งเตือน: `useNotifyCount()` เปิด `fetch("/svc/notify/notifications/stream")` (Server-Sent Events, แนบ token) **เส้นเดียวต่อแท็บ** ใช้ร่วมกันทุก component แล้วรับตัวเลขเมื่อเปลี่ยนเท่านั้น · หลุดแล้วต่อใหม่ (รอ 10 วินาที เพิ่มเป็นสองเท่าจนถึง 2 นาที) · `useNotifications(filter, active)` โหลดรายการเฉพาะตอน `active` (เปิด popover / อยู่หน้าแจ้งเตือน) และเมื่อตัวเลขจากสายสดเปลี่ยน
