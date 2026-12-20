/* Lista das animações-demo (módulo comum: pode ser usado no servidor). */
export type DemoKind = "foodhero" | "kinetic" | "noir" | "dashboard" | "synthwave" | "board" | "perfume" | "chapters" | "beatdrop";

export const DEMOS: { kind: DemoKind; title: string; style: string }[] = [
  { kind: "foodhero", title: "Herói Flutuante", style: "Gastronomia" },
  { kind: "kinetic", title: "Tipografia Cinética", style: "Tipografia" },
  { kind: "noir", title: "Trailer Noir", style: "Cinema" },
  { kind: "dashboard", title: "Dashboard Glass", style: "Tech & SaaS" },
  { kind: "synthwave", title: "Synthwave Outrun", style: "Retrô" },
  { kind: "board", title: "Tabuleiro Voxel", style: "Mundos 3D" },
  { kind: "perfume", title: "Perfume Líquido", style: "Luxo" },
  { kind: "chapters", title: "Barra de Capítulos", style: "Educativo" },
  { kind: "beatdrop", title: "Beat Drop", style: "Música" },
];
