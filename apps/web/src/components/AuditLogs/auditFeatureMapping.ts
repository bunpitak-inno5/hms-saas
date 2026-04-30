export type AuditFeatureOption = { value: string; label: string };

/**
 * Keep Audit Log feature labels aligned with `apps/web/src/constants/navigation.tsx`.
 * - Dropdown options: only show features that exist as menu entries.
 * - IMPORTANT: `value` must match the backend `feature` values stored in audit logs.
 * - Labels: map backend variants / legacy keys to the menu wording.
 */
export const AUDIT_FEATURE_OPTIONS: AuditFeatureOption[] = [
  // Front desk
  { value: 'room', label: 'จัดการห้องพัก' },
  { value: 'checkin', label: 'เช็คอิน' },
  { value: 'checkout', label: 'เช็คเอาท์' },
  { value: 'reservation', label: 'การจองห้อง' },
  { value: 'room_transfer', label: 'ย้ายห้องพัก' },

  // Room operations
  { value: 'room_inspection', label: 'ตรวจสอบห้อง' },
  { value: 'housekeeping', label: 'งานแม่บ้าน' },
  { value: 'maintenance_task', label: 'งานซ่อมบำรุง' },

  // Inventory
  { value: 'inventory', label: 'คลังสินค้า' },

  // Finance
  { value: 'transaction', label: 'รายรับ-รายจ่ายอื่นๆ' },

  // Settings
  { value: 'hotel', label: 'ตั้งค่าโรงแรม' },
  { value: 'vendor', label: 'คู่ค้า/ร้านค้า' },
  { value: 'room_type', label: 'ประเภทห้องและราคา' },
  { value: 'product', label: 'ข้อมูลสินค้า' },
  { value: 'amenities_master', label: 'สิ่งอำนวยความสะดวก' },
  { value: 'damage_items_master', label: 'ประเภทความเสียหาย' },
  { value: 'user', label: 'ผู้ใช้และสิทธิ์' },
];

const AUDIT_FEATURE_LABELS: Record<string, string> = {
  // Front desk
  room: 'จัดการห้องพัก',
  reservation: 'การจองห้อง',
  checkin: 'เช็คอิน',
  checkout: 'เช็คเอาท์',
  room_transfer: 'ย้ายห้องพัก',

  // Room operations
  room_inspection: 'ตรวจสอบห้อง',
  housekeeping: 'งานแม่บ้าน',
  maintenance_task: 'งานซ่อมบำรุง',

  // Inventory
  inventory: 'คลังสินค้า',
  Inventory: 'คลังสินค้า', // legacy

  // Finance
  transaction: 'รายรับ-รายจ่ายอื่นๆ',
  Finance: 'รายรับ-รายจ่ายอื่นๆ', // legacy

  // Billing / orders (ไม่ใช่เมนูหลัก แต่มีใน audit จาก checkout/ออเดอร์)
  billing: 'บิลลิง / ออเดอร์',
  billing_details: 'รายละเอียดบิล',

  // Other backend features (ไม่มีเมนูแยก แต่มีใน audit)
  extra_charge: 'ค่าใช้จ่ายเพิ่มเติม',
  guest: 'ลูกค้า',
  role: 'บทบาท',
  report: 'รายงาน',

  // Settings
  hotel: 'ตั้งค่าโรงแรม',
  user: 'ผู้ใช้และสิทธิ์',
  product: 'ข้อมูลสินค้า',
  amenities_master: 'สิ่งอำนวยความสะดวก',
  room_type: 'ประเภทห้องและราคา',
  damage_items_master: 'ประเภทความเสียหาย',
  vendor: 'คู่ค้า/ร้านค้า',
};

export function getAuditFeatureLabel(feature: string): string {
  return AUDIT_FEATURE_LABELS[feature] || feature;
}

export function getAuditFeatureQueryCandidates(rawFeature: string): string[] {
  const value = rawFeature.trim();
  if (!value) return [];

  const singularize = (v: string) => {
    const alias: Record<string, string> = {
      // legacy plural -> enum values
      rooms: 'room',
      checkins: 'checkin',
      checkouts: 'checkout',
      reservations: 'reservation',
      'room-transfers': 'room_transfer',
      'room-transfer': 'room_transfer',
      'room-inspections': 'room_inspection',
      'room-inspection': 'room_inspection',
      'maintenance': 'maintenance_task',
      'maintenance-tasks': 'maintenance_task',
      transactions: 'transaction',
      products: 'product',
      users: 'user',
      hotels: 'hotel',
      'room-types': 'room_type',
      'amenities-master': 'amenities_master',
      'damage-masters': 'damage_items_master',
      Inventory: 'inventory',
      vendors: 'vendor',
    };
    if (alias[v]) return alias[v];
    return v.endsWith('s') ? v.slice(0, -1) : v;
  };

  const pluralize = (v: string) => {
    const alias: Record<string, string> = {
      // enum values -> legacy plural
      room: 'rooms',
      checkin: 'checkins',
      checkout: 'checkouts',
      reservation: 'reservations',
      room_transfer: 'room-transfers',
      room_inspection: 'room-inspections',
      maintenance_task: 'maintenance-tasks',
      transaction: 'transactions',
      product: 'products',
      user: 'users',
      hotel: 'hotels',
      room_type: 'room-types',
      amenities_master: 'amenities-master',
      damage_items_master: 'damage-masters',
      vendor: 'vendors',
    };
    if (alias[v]) return alias[v];
    return v.endsWith('s') ? v : `${v}s`;
  };

  return Array.from(
    new Set([
      value,
      singularize(value),
      pluralize(value),
      pluralize(singularize(value)),
    ].filter(Boolean))
  );
}

