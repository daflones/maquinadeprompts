"use client";
import { useEffect, useState } from "react";

export function toast(msg: string) { window.dispatchEvent(new CustomEvent("mq:toast", { detail: msg })); }
export async function copyText(text: string, msg = "Copiado!") {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  toast(msg);
}
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => { setMsg((e as CustomEvent<string>).detail); clearTimeout(timer); timer = setTimeout(() => setMsg(null), 2600); };
    window.addEventListener("mq:toast", on); return () => window.removeEventListener("mq:toast", on);
  }, []);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}
