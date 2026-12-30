-- Migration 0016: Main Menu (Instagram Bio) ordering mode & Customer Loyalty Rewards
-- Safe, additive, and idempotent.

alter table public.business_profiles
  add column if not exists main_menu_order_mode text not null default 'view_only'
    check (main_menu_order_mode in ('view_only', 'takeaway')),
  add column if not exists loyalty_enabled boolean not null default false,
  add column if not exists loyalty_target_orders integer not null default 50
    check (loyalty_target_orders >= 2 and loyalty_target_orders <= 500),
  add column if not exists loyalty_reward_label text not null default '1 Free Coffee';
