import Link from "next/link";
export function LogoMark({ size = 30 }: { size?: number }) {
  return <span className="logo-mark" style={{ width: size, height: size }} aria-hidden="true">
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none"><path d="M4 18V6l5 6 3-4 3 4 5-6v12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>;
}
export function Logo({ href = "/" }: { href?: string }) {
  return <Link href={href} className="flex items-center gap-2.5 font-semibold tracking-tight" style={{ fontSize: 16 }}>
    <LogoMark /> <span>Máquina<span className="muted font-normal"> de Prompts</span></span>
  </Link>;
}
