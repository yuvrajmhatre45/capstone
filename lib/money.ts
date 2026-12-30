export const rupees = (n: number | string) => `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const istDate = (v: string) => new Date(v).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" });
export const shortId = (id: string) => id.slice(0, 8).toUpperCase();
export const hospital = () => process.env.HOSPITAL_NAME || "MediAssist AI";
export const contact = () => ({ phone: process.env.HOSPITAL_PHONE, email: process.env.HOSPITAL_EMAIL, address: process.env.HOSPITAL_ADDRESS });
