export function StatusChip({ s }: { s: string }) {
  const map: Record<string, [string, string]> = { paid: ["Pago", "chip-ok"], pending: ["Pendente", "chip-accent"], failed: ["Falhou", "chip-danger"], expired: ["Expirou", ""], cancelled: ["Cancelado", ""], refunded: ["Estornado", "chip-violet"] };
  const [l, c] = map[s] ?? [s, ""];
  return <span className={`chip ${c}`} style={{ fontSize: 11 }}>{l}</span>;
}
