-- Um plano só, com tudo liberado. Os pacotes antigos ficam ocultos (dá para reativar em /admin/planos).
update mp_plans set active = false where slug in ('starter', 'pro', 'acervo');
insert into mp_plans (slug, name, price_cents, prompts, badge, description, features, featured, sort) values
  ('acesso-total', 'Acesso total', 2900, 200, 'Tudo liberado', 'Pague uma vez e use todos os prompts do acervo, sem limite.',
   '["Todos os prompts do acervo liberados","Copie e baixe quantas vezes quiser","Narração com sua chave ElevenLabs","Publicar e pegar prompts da comunidade","Pagamento único, sem mensalidade"]'::jsonb, true, 1)
on conflict (slug) do nothing;
