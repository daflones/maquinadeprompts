"use client";
/* QR Code e copia e cola do PIX, dentro do sheet. Quem confere o pagamento é o PlanCheckout. */
import { useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import type { PixAttempt } from "./return";

export function PixPay({ pix, other }: { pix: PixAttempt; other: () => void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(pix.code); }
    catch { // navegador dentro do Instagram ou do Facebook pode negar a área de transferência
      const el = document.getElementById("co-pix-code") as HTMLTextAreaElement | null;
      el?.select(); if (!document.execCommand("copy")) return;
    }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  }
  return <>
    <div className="co-pix">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pix.image && <img src={pix.image} alt="QR Code do PIX" width={190} height={190} />}
      <p>{pix.image ? "Aponte a câmera do app do banco para o QR Code ou use o copia e cola." : "No app do banco, escolha PIX copia e cola e cole o código abaixo."}</p>
    </div>
    <textarea id="co-pix-code" className="co-pix-code" readOnly rows={3} value={pix.code} aria-label="Código PIX copia e cola" onFocus={(e) => e.currentTarget.select()} />
    <button type="button" className="co-pay" onClick={() => void copy()}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied ? "Código copiado" : "Copiar código PIX"}</button>
    <p className="co-note" role="status"><Loader2 size={12} className="spin" aria-hidden="true" /> Aguardando o pagamento. Esta tela atualiza sozinha.</p>
    <button type="button" className="co-pix-other" onClick={other}>Escolher outra forma de pagamento</button>
  </>;
}
