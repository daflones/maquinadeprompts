// Só visual: a luz acompanha o estado do pagamento, nunca o controla (mesmo padrão do SeekerAI).
export function PaymentLight({ confirmed = false }: { confirmed?: boolean }) {
  return <span aria-hidden="true" className="payment-light" data-confirmed={confirmed}><i /><i /><i /></span>;
}
