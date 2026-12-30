-- refunds of online payments: a negative payment row pointing at the original, so bill balances net out
alter table payments add column refund_of uuid references payments, add column refunded_by uuid;
alter table payments drop constraint payments_amount_check;
alter table payments add constraint payments_amount_check check (
  (refund_of is null and amount>0) or (refund_of is not null and amount<0 and gateway_ref is not null));

-- refunds can never exceed the original. Only the server can write them (guard_gateway blocks signed-in users).
create function check_refund() returns trigger language plpgsql security definer set search_path=public as $$
declare o payments; done numeric; begin
  select * into o from payments where id=new.refund_of for update;
  if o.gateway_ref is null or o.refund_of is not null or o.invoice_id<>new.invoice_id then raise exception 'Not a refundable payment.'; end if;
  if exists(select 1 from payments where gateway_ref=new.gateway_ref) then return new; end if;  -- repeat: the unique index rejects it
  select coalesce(sum(amount),0) into done from payments where refund_of=o.id;
  if o.amount+done+new.amount<0 then raise exception 'Refunds would exceed the payment.'; end if;
  return new; end $$;
create trigger check_refund before insert on payments for each row when (new.refund_of is not null) execute function check_refund();
