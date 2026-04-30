import type { Navigation } from '@toolpad/core';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import SearchIcon from '@mui/icons-material/Search';
import CleaningServicesIcon from '@mui/icons-material/CleaningServices';
import BuildIcon from '@mui/icons-material/Build';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import InventoryIcon from '@mui/icons-material/Inventory';
import SettingsIcon from '@mui/icons-material/Settings';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ArrowRightIcon from '@mui/icons-material/ArrowRight';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';

// NOTE: We attach extra metadata (e.g. rolesAllowed) for role-based navigation filtering.
// Toolpad's `Navigation` type doesn't include these fields, so we cast at the export.
const navigationWithMeta = [
  {
    kind: 'header',
    title: 'เมนูหลัก',
  },
  {
    segment: 'dashboard',
    title: 'แดชบอร์ด',
    icon: <DashboardIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
  },
  {
    kind: 'divider',
  },
  {
    kind: 'header',
    title: 'การดำเนินงาน',
  },
  {
    segment: 'front-desk',
    title: 'แผนกต้อนรับ',
    icon: <HowToRegIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
    children: [
      {
        segment: 'rooms',
        title: 'จัดการห้องพัก',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
      {
        segment: 'checkin',
        title: 'เช็คอิน',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
      {
        segment: 'checkout',
        title: 'เช็คเอาท์',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
      {
        segment: 'reservations',
        title: 'การจองห้อง',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
      {
        segment: 'room-transfers',
        title: 'ย้ายห้องพัก',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
    ],
  },
  {
    segment: 'room-operations',
    title: 'การดูแลห้องพัก',
    icon: <HomeWorkIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
    children: [
      {
        segment: 'inspection',
        title: 'ตรวจสอบห้อง',
        icon: <SearchIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
      {
        segment: 'housekeeping',
        title: 'งานแม่บ้าน',
        icon: <CleaningServicesIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
      {
        segment: 'maintenance',
        title: 'งานซ่อมบำรุง',
        icon: <BuildIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
      },
    ],
  },
  {
    kind: 'divider',
  },
  {
    kind: 'header',
    title: 'คลังสินค้า',
  },
  {
    segment: 'inventory',
    title: 'คลังสินค้า',
    icon: <InventoryIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
  },
  {
    kind: 'divider',
  },
  {
    kind: 'header',
    title: 'การเงิน',
  },
  {
    segment: 'transactions',
    title: 'รายรับ-รายจ่ายอื่นๆ',
    icon: <AttachMoneyIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist', 'housekeeper', 'maintenance'],
  },
  {
    kind: 'divider',
  },
  {
    kind: 'header',
    title: 'การจัดการ',
  },
  {
    segment: 'settings',
    title: 'ตั้งค่าระบบ',
    icon: <SettingsIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist'],
    children: [
      {
        segment: 'hotel',
        title: 'ตั้งค่าโรงแรม',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'camera',
        title: 'ตั้งค่ากล้อง',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'vendors',
        title: 'คู่ค้า/ร้านค้า',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'room-types',
        title: 'ประเภทห้องและราคา',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'products',
        title: 'ข้อมูลสินค้า',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'amenities-master',
        title: 'สิ่งอำนวยความสะดวก',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'damage-masters',
        title: 'ประเภทความเสียหาย',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'users',
        title: 'ผู้ใช้และสิทธิ์',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },

    ],
  },
  {
    segment: 'reports',
    title: 'รายงาน',
    icon: <AssessmentIcon />,
    rolesAllowed: ['admin', 'manager', 'receptionist'],
    children: [
      {
        segment: 'revenue',
        title: 'รายงานรายได้',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'stay-history',
        title: 'รายงานการเข้าพัก',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'vehicle-occupancy',
        title: 'รายงานรถเข้า-ออก',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
      {
        segment: 'audit',
        title: 'บันทึกการใช้งาน',
        icon: <ArrowRightIcon />,
        rolesAllowed: ['admin', 'manager', 'receptionist'],
      },
    ],
  },
];

export const navigation: Navigation = navigationWithMeta as unknown as Navigation;

export const BRANDING = {
  logo: <img src="/favicon.png" alt="Hotel Management System logo" />,
  title: 'Hotel Management',
  homeUrl: '/dashboard',
};
