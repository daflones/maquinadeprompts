-- Máquina de Prompts — esquema inicial.
-- Tudo com prefixo mp_ no schema public (o Supabase é compartilhado com o SeekerAI).
-- O app acessa SOMENTE pelo servidor com a service role: RLS ligado e nenhuma policy
-- = anon/authenticated não leem nem escrevem nada.

create extension if not exists pgcrypto;

create table if not exists mp_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  password_hash text not null,
  role text not null default 'user' check (role in ('user','admin')),
  credits integer not null default 0 check (credits >= 0),
  banned boolean not null default false,
  eleven_key_enc text,
  eleven_key_hint text,
  avatar_hue integer not null default (floor(random()*360))::int,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists mp_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  price_cents integer not null check (price_cents >= 100),
  prompts integer not null check (prompts > 0),
  badge text,
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists mp_prompts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  number integer,
  title text not null,
  category text not null default 'Geral',
  tags text[] not null default '{}',
  summary text not null default '',
  body text not null,
  narration jsonb,
  palette jsonb not null default '[]'::jsonb,
  demo text,
  duration_s integer,
  format text not null default '9:16',
  level text not null default 'intermediário',
  is_library boolean not null default false,
  author_id uuid references mp_users(id) on delete set null,
  visibility text not null default 'private' check (visibility in ('private','community')),
  available boolean not null default true,
  status text not null default 'active' check (status in ('active','hidden','removed')),
  featured boolean not null default false,
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  grabs integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mp_prompts_lib_idx on mp_prompts (is_library, status, number);
create index if not exists mp_prompts_comm_idx on mp_prompts (visibility, status, created_at desc);
create index if not exists mp_prompts_author_idx on mp_prompts (author_id);

create table if not exists mp_unlocks (
  user_id uuid not null references mp_users(id) on delete cascade,
  prompt_id uuid not null references mp_prompts(id) on delete cascade,
  source text not null default 'purchase' check (source in ('purchase','community','admin','author')),
  created_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);

create table if not exists mp_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references mp_users(id) on delete cascade,
  plan_id uuid references mp_plans(id) on delete set null,
  plan_name text not null,
  amount_cents integer not null,
  credits integer not null,
  method text not null check (method in ('card','pix','manual')),
  provider text not null default 'stripe',
  provider_ref text unique,
  checkout_url text,
  status text not null default 'pending' check (status in ('pending','paid','failed','expired','cancelled','refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists mp_orders_user_idx on mp_orders (user_id, created_at desc);

create table if not exists mp_ratings (
  user_id uuid not null references mp_users(id) on delete cascade,
  prompt_id uuid not null references mp_prompts(id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);

create table if not exists mp_comments (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references mp_prompts(id) on delete cascade,
  user_id uuid not null references mp_users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mp_comments_prompt_idx on mp_comments (prompt_id, created_at);

create table if not exists mp_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists mp_showcase (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  style text not null default '',
  demo text,
  video_url text,
  poster_url text,
  prompt_slug text,
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists mp_narrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references mp_users(id) on delete cascade,
  prompt_id uuid references mp_prompts(id) on delete set null,
  voice_id text,
  model text,
  chars integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists mp_audit (
  id bigserial primary key,
  actor_id uuid,
  action text not null,
  target text,
  meta jsonb,
  created_at timestamptz not null default now()
);

alter table mp_users enable row level security;
alter table mp_plans enable row level security;
alter table mp_prompts enable row level security;
alter table mp_unlocks enable row level security;
alter table mp_orders enable row level security;
alter table mp_ratings enable row level security;
alter table mp_comments enable row level security;
alter table mp_settings enable row level security;
alter table mp_showcase enable row level security;
alter table mp_narrations enable row level security;
alter table mp_audit enable row level security;

-- Desbloqueio atômico: gasta 1 crédito e libera o prompt (idempotente).
create or replace function mp_unlock(p_user uuid, p_prompt uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_credits int;
begin
  if exists (select 1 from mp_unlocks where user_id = p_user and prompt_id = p_prompt) then
    return 'already';
  end if;
  if not exists (select 1 from mp_prompts where id = p_prompt and is_library and status = 'active') then
    return 'not_found';
  end if;
  update mp_users set credits = credits - 1 where id = p_user and credits > 0 and not banned
    returning credits into v_credits;
  if not found then return 'no_credits'; end if;
  insert into mp_unlocks (user_id, prompt_id, source) values (p_user, p_prompt, 'purchase');
  return 'ok';
end $$;

-- Marca pedido como pago e credita (idempotente: só credita uma vez).
create or replace function mp_mark_paid(p_ref text)
returns text language plpgsql security definer set search_path = public as $$
declare o mp_orders;
begin
  update mp_orders set status = 'paid', paid_at = now()
    where provider_ref = p_ref and status <> 'paid'
    returning * into o;
  if not found then return 'noop'; end if;
  update mp_users set credits = credits + o.credits where id = o.user_id;
  return 'ok';
end $$;

-- Recalcula a nota média de um prompt.
create or replace function mp_rate(p_user uuid, p_prompt uuid, p_stars int)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into mp_ratings (user_id, prompt_id, stars) values (p_user, p_prompt, p_stars)
    on conflict (user_id, prompt_id) do update set stars = excluded.stars, created_at = now();
  update mp_prompts p set
    rating_avg = coalesce((select avg(stars) from mp_ratings r where r.prompt_id = p_prompt), 0),
    rating_count = (select count(*) from mp_ratings r where r.prompt_id = p_prompt)
  where p.id = p_prompt;
end $$;

revoke all on function mp_unlock(uuid, uuid) from public, anon, authenticated;
revoke all on function mp_mark_paid(text) from public, anon, authenticated;
revoke all on function mp_rate(uuid, uuid, int) from public, anon, authenticated;
grant execute on function mp_unlock(uuid, uuid) to service_role;
grant execute on function mp_mark_paid(text) to service_role;
grant execute on function mp_rate(uuid, uuid, int) to service_role;

insert into mp_plans (slug, name, price_cents, prompts, badge, description, features, featured, sort) values
  ('starter', 'Starter', 1900, 20, null, 'Para testar a Máquina e criar seus primeiros vídeos.',
   '["20 prompts à sua escolha no acervo","Narração com sua chave ElevenLabs","Acesso à comunidade","Atualizações dos prompts liberados"]'::jsonb, false, 1),
  ('pro', 'Pro', 3900, 100, 'Mais escolhido', 'Para quem produz vídeo toda semana para si ou para clientes.',
   '["100 prompts à sua escolha no acervo","Narração com sua chave ElevenLabs","Publicar e pegar prompts da comunidade","Atualizações dos prompts liberados","Melhor custo por prompt"]'::jsonb, true, 2),
  ('acervo', 'Acervo completo', 4900, 200, 'Tudo liberado', 'O acervo inteiro: 200 estilos de vídeo diferentes.',
   '["Os 200 prompts do acervo","Narração com sua chave ElevenLabs","Publicar e pegar prompts da comunidade","Libere qualquer estilo, quando quiser","Menor preço por prompt"]'::jsonb, false, 3)
on conflict (slug) do nothing;
