// Room Status Enums

/**
 * สถานะห้องพัก (Room Status)
 * กำหนดสถานะหลักของห้องพักในระบบ
 * 
 * หมายเหตุ: RESERVED ถูกลบออก - ใช้ Reservation.status แทน
 * การจองห้องจะถูกจัดการผ่าน Reservation entity โดยตรง
 */
export enum RoomStatus {
  AVAILABLE = 'available',     // ห้องว่าง - พร้อมให้บริการ (ดูต่อที่ CleanStatus ว่าสะอาดหรือยัง)
  OCCUPIED = 'occupied',        // มีแขกพัก - ห้องมีลูกค้าพักอยู่
  MAINTENANCE = 'maintenance',  // ซ่อมบำรุง - ห้องอยู่ระหว่างซ่อมแซม
  OUT_OF_ORDER = 'out-of-order', // ปิดใช้งาน - ห้องไม่สามารถใช้งานได้ชั่วคราว
}

/**
 * สถานะความสะอาด (Clean Status)
 * ใช้ร่วมกับ RoomStatus.AVAILABLE เพื่อระบุว่าห้องว่างพร้อมให้เช็คอินหรือไม่
 * 
 * Flow: dirty → cleaning → inspected → clean
 */
export enum CleanStatus {
  CLEAN = 'clean',           // สะอาดแล้ว - ห้องพร้อมให้ลูกค้าเช็คอิน
  DIRTY = 'dirty',           // รอทำความสะอาด - ห้องยังไม่ได้ทำความสะอาดหลังเช็คเอาท์
  INSPECTED = 'inspected',   // ตรวจสอบแล้ว - ห้องผ่านการตรวจสอบหลังเช็คเอาท์แล้ว รอทำความสะอาด
  CLEANING = 'cleaning',     // กำลังทำความสะอาด - พนักงานแม่บ้านกำลังทำความสะอาดอยู่
}

/**
 * สถานะการซ่อมบำรุง (Maintenance Status)
 * ใช้เมื่อห้องอยู่ในสถานะ RoomStatus.MAINTENANCE
 */
export enum MaintenanceStatus {
  NONE = 'none',                    // ไม่มีงานซ่อม - ห้องปกติ
  SCHEDULED = 'scheduled',          // กำหนดการแล้ว - มีการนัดหมายซ่อม
  IN_PROGRESS = 'in-progress',      // กำลังซ่อม - ช่างกำลังซ่อมอยู่
  COMPLETED = 'completed',          // ซ่อมเสร็จแล้ว - รอเปลี่ยนสถานะห้องกลับเป็นปกติ
}

/**
 * ตัวอย่างการใช้งานร่วมกัน:
 * 
 * 1. ห้องพร้อมให้เช็คอิน:
 *    - RoomStatus.AVAILABLE + CleanStatus.CLEAN
 * 
 * 2. ห้องว่างแต่ยังไม่สะอาด:
 *    - RoomStatus.AVAILABLE + CleanStatus.DIRTY
 * 
 * 3. ห้องว่างกำลังทำความสะอาด:
 *    - RoomStatus.AVAILABLE + CleanStatus.CLEANING
 * 
 * 4. ห้องมีแขกพัก:
 *    - RoomStatus.OCCUPIED + CleanStatus ไม่สำคัญ
 * 
 * 5. ห้องมีการจอง:
 *    - RoomStatus.AVAILABLE + มี Reservation.status = 'confirmed' ในวันที่จอง
 *    - ตรวจสอบจาก Reservation entity ไม่ใช่จาก Room.status
 * 
 * 6. ห้องซ่อมบำรุง:
 *    - RoomStatus.MAINTENANCE + MaintenanceStatus.IN_PROGRESS
 */
