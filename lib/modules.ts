export type Field = { name: string; type?: string; ref?: [string, string]; options?: string[]; optional?: boolean };
const patient: Field = { name: "patient_id", ref: ["patients", "full_name"] };
const doctor: Field = { name: "doctor_id", ref: ["doctors", "full_name"] };
const f = (name: string, type = "text", optional = false): Field => ({ name, type, optional });
export const modules: Record<string, Field[]> = {
  patients: [f("full_name"), f("dob","date",true), f("gender","text",true), f("phone","tel",true), f("history","text",true)],
  departments: [f("name")],
  doctors: [f("full_name"), f("specialization"), { name: "department_id", ref: ["departments","name"] }, { name: "user_id", ref: ["profiles","full_name"], optional: true }, f("availability","text",true)],
  appointments: [patient, doctor, f("starts_at","datetime-local")],
  prescriptions: [patient, doctor, f("content")],
  medical_records: [patient, doctor, f("notes")],
  laboratory_tests: [patient, doctor, f("test_name")],
  invoices: [patient, f("items"), f("total","number")],
  payments: [{ name: "invoice_id", ref: ["invoices","total"] }, f("amount","number"), { name: "method", options: ["cash","upi","card","bank"] }],
  medicines: [f("name"), f("category","text",true), f("price","number")],
  pharmacy_inventory: [{ name: "medicine_id", ref: ["medicines","name"] }, f("quantity","number"), f("reorder_level","number"), f("expiry","date")],
  hospital_beds: [f("ward"), f("bed_no")],
  admissions: [patient, { name: "bed_id", ref: ["hospital_beds","bed_no"] }],
};
// RLS gives admins no access to clinical tables, so do not show them screens that fail.
const clinical = ["prescriptions", "medical_records", "laboratory_tests"];
const admin = [...Object.keys(modules).filter(m => !clinical.includes(m)), "receipts"];
export const access: Record<string, string[]> = {
  super_admin: admin, admin,
  receptionist: ["patients","appointments","hospital_beds","admissions"],
  doctor: ["appointments","patients","prescriptions","medical_records","laboratory_tests","reports"],
  billing: ["invoices","payments","receipts"],
};
export const label = (s: string) => s.replace(/_id$/,"").replace(/_/g," ").replace(/^./, c => c.toUpperCase());
