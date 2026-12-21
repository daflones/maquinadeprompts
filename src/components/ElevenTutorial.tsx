"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useState, type ReactNode } from "react";
import { ExternalLink, KeyRound, X } from "lucide-react";

const STEPS = [
  { t: "Crie sua conta no ElevenLabs", d: "Acesse elevenlabs.io e entre com Google ou e-mail. O plano gratuito serve para testar; para vídeos frequentes, o Starter libera mais caracteres por mês." },
  { t: "Abra a área de desenvolvedor", d: "No menu lateral, clique no seu perfil (canto inferior esquerdo) e depois em “API Keys” (ou acesse elevenlabs.io/app/settings/api-keys)." },
  { t: "Crie uma chave nova", d: "Clique em “Create API Key”, dê um nome (ex.: Máquina de Prompts) e deixe ativadas as permissões de Text to Speech e Voices (leitura). Se quiser, defina um limite de créditos para a chave." },
  { t: "Copie a chave", d: "A chave começa com “sk_”. Ela aparece uma única vez: copie na hora." },
  { t: "Cole no seu perfil", d: "Aqui na Máquina, vá em Perfil → Chave do ElevenLabs e cole. Ela é cifrada antes de sair do seu navegador e fica guardada criptografada. Você pode remover quando quiser." },
];

export function ElevenTutorial({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild>{trigger ?? <button type="button" className="btn btn-ghost btn-sm" style={{ whiteSpace: "normal", height: "auto", minHeight: 36, paddingBlock: 8, maxWidth: "100%", textAlign: "left" }}><KeyRound size={15} style={{ flexShrink: 0 }} /> Clique aqui para ver como pegar a chave do ElevenLabs</button>}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="co-overlay">
        <Dialog.Content className="co-sheet" style={{ width: "min(520px,100%)", ["--plan-accent" as string]: "#22d3ee" }}>
          <Dialog.Close className="co-close" aria-label="Fechar"><X size={16} /></Dialog.Close>
          <header className="co-head">
            <span className="co-ico"><KeyRound size={24} /></span>
            <Dialog.Title>Como pegar sua chave do ElevenLabs</Dialog.Title>
            <Dialog.Description>5 passos, menos de 2 minutos.</Dialog.Description>
          </header>
          <ol className="co-block" style={{ listStyle: "none", margin: 0, padding: "6px 16px" }}>
            {STEPS.map((s, i) => <li key={i} style={{ display: "flex", gap: 14, padding: "14px 0", borderBottom: i < STEPS.length - 1 ? "1px solid var(--border)" : 0 }}>
              <span style={{ flexShrink: 0, width: 28, height: 28, borderRadius: 9, display: "grid", placeItems: "center", background: "color-mix(in srgb, #22d3ee 14%, transparent)", color: "#67e8f9", fontWeight: 700, fontSize: 13 }}>{i + 1}</span>
              <div><strong style={{ fontSize: 14 }}>{s.t}</strong><p style={{ margin: "4px 0 0", color: "var(--fg2)", fontSize: 13, lineHeight: 1.6 }}>{s.d}</p></div>
            </li>)}
          </ol>
          <a className="co-pay" href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noreferrer">Abrir o ElevenLabs <ExternalLink size={15} /></a>
          <p className="co-note">Sua chave nunca aparece para outras pessoas nem para o administrador.</p>
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>;
}
