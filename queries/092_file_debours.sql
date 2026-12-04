-- =============================================================================
-- 092_file_debours.sql
-- Transit DZ — Gestion des Débours & Facturation de Transit
-- (Frais engagés pour le compte du client : Douane, EPAL, Armateur, Scanner, etc.)
-- Safe to run more than once.
-- =============================================================================

-- 1. Table des débours (Out-of-pocket expenses)
create table if not exists public.file_debours (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  file_id uuid not null references public.shipping_files (id) on delete cascade,
  category text not null, -- 'customs_duties', 'port_handling', 'shipping_agency', 'demurrage_detention', 'dry_port_storage', 'scanner_inspection', 'phytosanitary_conformity', 'transport_delivery', 'container_deposit', 'other_expense'
  description text not null,
  amount_dzd numeric(18,2) not null default 0,
  receipt_no text,
  paid_by text not null default 'agency', -- 'agency' (cabinet transitaire) ou 'client'
  paid_on date,
  status text not null default 'paid', -- 'pending', 'paid', 'reimbursed'
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.file_debours is 'Débours et frais engagés par le transitaire pour le compte du client';

-- 2. RLS & Permissions
alter table public.file_debours enable row level security;
grant select, insert, update, delete on public.file_debours to authenticated;
grant all on public.file_debours to service_role;

drop policy if exists "Users can view debours in their firm" on public.file_debours;
create policy "Users can view debours in their firm"
  on public.file_debours for select
  using (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

drop policy if exists "Users can insert debours in their firm" on public.file_debours;
create policy "Users can insert debours in their firm"
  on public.file_debours for insert
  with check (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

drop policy if exists "Users can update debours in their firm" on public.file_debours;
create policy "Users can update debours in their firm"
  on public.file_debours for update
  using (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

drop policy if exists "Users can delete debours in their firm" on public.file_debours;
create policy "Users can delete debours in their firm"
  on public.file_debours for delete
  using (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

-- 3. Indexes
create index if not exists file_debours_file_id_idx on public.file_debours (file_id);
create index if not exists file_debours_firm_id_idx on public.file_debours (firm_id);

-- 4. Seed realistic test debours for file 6be3a528-19b0-4e8f-8989-f5614d31d722 (SARL DK TRANSIT)
DO $$
DECLARE
  v_target_file_id uuid := '6be3a528-19b0-4e8f-8989-f5614d31d722'::uuid;
  v_firm_id uuid;
BEGIN
  SELECT firm_id INTO v_firm_id
  FROM public.shipping_files
  WHERE id = v_target_file_id;

  IF v_firm_id IS NOT NULL THEN
    -- Supprimer anciens débours de test pour éviter les doublons
    DELETE FROM public.file_debours WHERE file_id = v_target_file_id;

    -- 1. Quittance des douanes
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'customs_duties',
      'Quittance Trésor Public n° 4281/D10 (ALCES)',
      921040.00, 'QUIT-2026-04281', 'agency', CURRENT_DATE - INTERVAL '3 days', 'paid',
      'Droits de douane (30%), TVA (19%), CS (2%) et RID acquittés à la recette d''Alger Port'
    );

    -- 2. Aconage EPAL
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'port_handling',
      'Aconage & Manutention portuaire EPAL Port d''Alger',
      68500.00, 'EPAL-F-9082', 'agency', CURRENT_DATE - INTERVAL '5 days', 'paid',
      'Débarquement terre-plein 2 conteneurs 40ft'
    );

    -- 3. Frais compagnie maritime (BAD)
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'shipping_agency',
      'Frais d''agence & Échange B/L contre BAD (MSC Alger)',
      28000.00, 'MSC-DZ-2026-11', 'agency', CURRENT_DATE - INTERVAL '6 days', 'paid',
      'Frais de dossier et délivrance du Bon à délivrer'
    );

    -- 4. Prestation Scanner & Pont-Bascule
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'scanner_inspection',
      'Passage Scanner Douanier & Pesée pont-bascule',
      12500.00, 'SCN-ALCES-77', 'agency', CURRENT_DATE - INTERVAL '2 days', 'paid',
      'Circuit orange : contrôle non-intrusif scanner'
    );

    -- 5. Transport routier / traction
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'transport_delivery',
      'Transport routier 2 semi-remorques Alger Port -> Rouiba',
      70000.00, 'TR-8812', 'agency', CURRENT_DATE - INTERVAL '1 days', 'paid',
      'Livraison directe à l''usine du client'
    );
  END IF;
END $$;
