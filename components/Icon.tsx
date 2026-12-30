import { Activity, BedDouble, Bot, Building2, CalendarDays, CreditCard, FileText, FlaskConical, Globe, HeartPulse, LayoutDashboard, LogIn, Package, Pill, ReceiptText, ScanLine, ShieldCheck, Stethoscope, Upload, Users, Wallet, ClipboardList } from "lucide-react";
const icons = { dashboard: LayoutDashboard, patients: Users, appointments: CalendarDays, admissions: LogIn, prescriptions: Pill, medical_records: FileText,
  laboratory_tests: FlaskConical, reports: Upload, invoices: ReceiptText, payments: CreditCard, receipts: ScanLine, departments: Building2, doctors: Stethoscope,
  hospital_beds: BedDouble, medicines: Pill, pharmacy_inventory: Package, staff: ShieldCheck, assistant: Bot, website: Globe, brand: HeartPulse, money: Wallet, activity: Activity, records: ClipboardList };
export type IconName = keyof typeof icons;
export default function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const I = icons[name as IconName] ?? Activity;
  return <I size={size} aria-hidden className="shrink-0" />;
}
