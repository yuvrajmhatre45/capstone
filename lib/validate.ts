export const validName = (v: string) => v.trim().length >= 2 && v.trim().length <= 100;
export const validPhone = (v: string) => /^\+?[0-9 -]{7,15}$/.test(v.trim());
export const isFuture = (local: string) => Date.parse(`${local}:00+05:30`) > Date.now();
