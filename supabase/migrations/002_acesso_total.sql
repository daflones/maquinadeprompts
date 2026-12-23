-- Preço único: quem paga tem acesso a todos os prompts do acervo. Os créditos deixam de existir.
-- As colunas de créditos ficam no banco, sem uso, para não perder o histórico.

alter table mp_users add column if not exists full_access boolean not null default false;
alter table mp_orders alter column credits set default 0;

-- Marca o pedido como pago e libera o acervo (idempotente).
create or replace function mp_mark_paid(p_ref text)
returns text language plpgsql security definer set search_path = public as $$
declare o mp_orders;
begin
  update mp_orders set status = 'paid', paid_at = now()
    where provider_ref = p_ref and status <> 'paid'
    returning * into o;
  if not found then return 'noop'; end if;
  update mp_users set full_access = true where id = o.user_id;
  return 'ok';
end $$;

-- Estorna um pedido pago. Só tira o acesso se não sobrar outro pedido pago na conta.
create or replace function mp_refund(p_order uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  update mp_orders set status = 'refunded' where id = p_order and status = 'paid' returning user_id into v_user;
  if not found then return 'noop'; end if;
  update mp_users set full_access = false where id = v_user
    and not exists (select 1 from mp_orders where user_id = v_user and status = 'paid');
  return 'ok';
end $$;

revoke all on function mp_mark_paid(text) from public, anon, authenticated;
revoke all on function mp_refund(uuid) from public, anon, authenticated;
grant execute on function mp_mark_paid(text) to service_role;
grant execute on function mp_refund(uuid) to service_role;
