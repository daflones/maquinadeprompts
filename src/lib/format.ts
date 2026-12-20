export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const brlNum = (cents: number) => (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });
export const dateBR = (s: string | null | undefined) => s ? new Date(s).toLocaleDateString("pt-BR") : "—";
export const dateTimeBR = (s: string | null | undefined) => s ? new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
export const initials = (name: string, email = "") => (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join("");
