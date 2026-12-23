-- Login com Google. Rodar ANTES do deploy (o app lê as colunas novas em toda sessão).
alter table mp_users add column if not exists google_sub text;
alter table mp_users add column if not exists avatar_url text;
-- Sessões criadas antes deste instante deixam de valer.
alter table mp_users add column if not exists sessions_from timestamptz;
-- Quem entra só com o Google não tem senha.
alter table mp_users alter column password_hash drop not null;
create unique index if not exists mp_users_google_sub_key on mp_users (google_sub);
notify pgrst, 'reload schema';
