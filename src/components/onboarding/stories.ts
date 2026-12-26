/**
 * Exemplos do tour. Cada história junta o vídeo com o pedido, as falas e os comentários DELE,
 * para o tour nunca falar de um assunto e mostrar outro. As falas são as que o vídeo realmente diz.
 */
export type Story = {
  key: string; number: number; title: string; category: string; palette: string[]; video: string; poster: string;
  seconds: number; scenes: number; camera: string; ask: string; voices: [string, string, string]; falas: string[]; comments: [string, string];
};

const file = (v: string) => ({ video: `/showcase/${v}.mp4`, poster: `/showcase/${v}.jpg` });

export const STORIES: Record<"burger" | "marca" | "robos" | "financas" | "tech", Story> = {
  burger: {
    key: "burger", number: 201, title: "Burger Explodido Promo", category: "Gastronomia", palette: ["#a30f22", "#f6b81a", "#ff7a1a", "#fff1da"], ...file("v_burger"),
    seconds: 19, scenes: 7, camera: "punch-in no gancho",
    ask: "Faz esse vídeo para a minha hamburgueria 🍔", voices: ["Narrador grave", "Carioca animado", "Voz calma"],
    falas: ["Olha isso aqui…", "Pão brioche selado na chapa.", "Comenta EU QUERO e garante o seu."],
    comments: ["Ficou absurdo no meu delivery 🔥", "Peguei e troquei só o lanche. Top!"],
  },
  marca: {
    key: "marca", number: 206, title: "Identidade de Marca Editorial", category: "Branding", palette: ["#efe9df", "#c2552d", "#e6c9a8", "#23263a"], ...file("v_brand"),
    seconds: 17, scenes: 6, camera: "estática, respiração leve",
    ask: "Faz a apresentação da marca de um cliente meu, uma cafeteria ☕", voices: ["Locutor de rádio", "Elegante e calmo", "Jovem animada"],
    falas: ["Uma marca nasce assim.", "Primeiro, o símbolo. Depois, as cores.", "E tudo ganha vida nas aplicações."],
    comments: ["Meu cliente aprovou de primeira 👏", "Troquei o símbolo e as cores. Ficou lindo!"],
  },
  robos: {
    key: "robos", number: 203, title: "Time de Robôs IA", category: "Ilustração", palette: ["#0d0f08", "#b6f23a", "#ff7a2e", "#8b5cf6"], ...file("v_robo"),
    seconds: 17, scenes: 6, camera: "punch-in no gancho",
    ask: "Faz um anúncio do meu serviço de atendimento com IA 🤖", voices: ["Narrador grave", "Empreendedor animado", "Voz calma"],
    falas: ["Monta teu time de IA.", "Esse aqui responde teus clientes no WhatsApp.", "Comenta TIME que eu te mostro como."],
    comments: ["Rodei como anúncio essa semana 🚀", "Os robozinhos prendem muito a atenção!"],
  },
  financas: {
    key: "financas", number: 202, title: "Finanças Neon 3 Passos", category: "Infográfico", palette: ["#020805", "#3dff8f", "#12b866", "#eafff3"], ...file("v_neon"),
    seconds: 22, scenes: 6, camera: "desliza pela estrada",
    ask: "Faz um vídeo de finanças para o meu perfil: 3 passos para sair do zero 💸", voices: ["Narrador grave", "Educadora confiante", "Carioca animado"],
    falas: ["3 passos para sair do zero.", "Primeiro: separa 20% de tudo que entra.", "Salva esse vídeo e começa hoje."],
    comments: ["Meu vídeo mais salvo do mês 📈", "Usei para explicar reserva de emergência. Top!"],
  },
  tech: {
    key: "tech", number: 205, title: "Notebook JSON para Vídeo", category: "Tech & Interfaces", palette: ["#04050f", "#2b5bff", "#6c8cff", "#ffffff"], ...file("v_tech"),
    seconds: 16, scenes: 6, camera: "orbita o notebook",
    ask: "Faz um vídeo mostrando como um JSON vira vídeo 💻", voices: ["Narrador grave", "Criador de tecnologia", "Voz calma"],
    falas: ["Você cola o JSON no Claude.", "Ele monta as cenas, as camadas, a câmera…", "…e te entrega o vídeo pronto."],
    comments: ["Expliquei meu app em 16 segundos 🤯", "Troquei a tela pela do meu sistema. Top!"],
  },
};

const BY_GOAL: Record<string, Story> = { negocio: STORIES.burger, clientes: STORIES.marca, anuncios: STORIES.robos, perfil: STORIES.financas, explorar: STORIES.tech };
/** O exemplo que acompanha a pessoa pelo tour inteiro, conforme o objetivo que ela marcou. */
export const storyFor = (goal: string | null) => BY_GOAL[goal ?? ""] ?? STORIES.burger;
