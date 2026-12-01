-- =============================================================================
-- 091_seed_demurrage_containers.sql
-- Transit DZ — Seed Test Containers with Demurrage Scenarios
-- Attaches 4 realistic containers directly to the requested file ID:
-- 6be3a528-19b0-4e8f-8989-f5614d31d722 and assigns it to SARL DK TRANSIT
-- =============================================================================

DO $$
DECLARE
  v_dk_firm_id uuid;
  v_dk_user_id uuid;
  v_client_id uuid;
  v_fam_id uuid;
  v_target_id uuid := '6be3a528-19b0-4e8f-8989-f5614d31d722'::uuid;
BEGIN
  -- 1. Identifier le cabinet SARL DK TRANSIT
  SELECT id INTO v_dk_firm_id
  FROM public.firms
  WHERE name ILIKE '%DK TRANSIT%'
  LIMIT 1;

  IF v_dk_firm_id IS NULL THEN
    SELECT id INTO v_dk_firm_id FROM public.firms ORDER BY created_at DESC LIMIT 1;
  END IF;

  -- 2. Trouver l'utilisateur actif du cabinet
  SELECT user_id INTO v_dk_user_id
  FROM public.memberships
  WHERE firm_id = v_dk_firm_id AND status = 'active'
  LIMIT 1;

  -- 3. Famille de produits & Client rattachés à SARL DK TRANSIT
  SELECT id INTO v_fam_id FROM public.product_families WHERE firm_id = v_dk_firm_id LIMIT 1;
  IF v_fam_id IS NULL THEN
    INSERT INTO public.product_families (firm_id, name, description)
    VALUES (v_dk_firm_id, 'Marchandises générales et pièces', 'Famille standard import')
    RETURNING id INTO v_fam_id;
  END IF;

  SELECT id INTO v_client_id FROM public.clients WHERE firm_id = v_dk_firm_id LIMIT 1;
  IF v_client_id IS NULL THEN
    INSERT INTO public.clients (firm_id, name, legal_form, nif, city, phone)
    VALUES (v_dk_firm_id, 'SARL Méditerranée Import-Export', 'SARL', '002416098765432', 'Alger', '+213 550 12 34 56')
    RETURNING id INTO v_client_id;
  END IF;

  -- 4. Assigner ou créer exactement ce dossier 6be3a528-19b0-4e8f-8989-f5614d31d722 à SARL DK TRANSIT
  IF EXISTS (SELECT 1 FROM public.shipping_files WHERE id = v_target_id) THEN
    UPDATE public.shipping_files
    SET 
      firm_id = v_dk_firm_id,
      client_id = v_client_id,
      product_family_id = v_fam_id,
      assigned_to = v_dk_user_id,
      created_by = COALESCE(created_by, v_dk_user_id),
      arrived_on = CURRENT_DATE - INTERVAL '10 days',
      shipping_line = COALESCE(shipping_line, 'MSC Mediterranean Shipping'),
      status = 'open'
    WHERE id = v_target_id;
  ELSE
    INSERT INTO public.shipping_files (
      id, firm_id, number, client_id, product_family_id, goods_description,
      status, stage, shipping_line, arrived_on, assigned_to, created_by
    ) VALUES (
      v_target_id, v_dk_firm_id, 'DK-2026-001', v_client_id, v_fam_id, 'Pièces détachées industrielles & conteneurs',
      'open', 'arrival', 'MSC Mediterranean Shipping', CURRENT_DATE - INTERVAL '10 days',
      v_dk_user_id, v_dk_user_id
    );
  END IF;

  -- 5. Nettoyer et insérer les 4 conteneurs pour ce dossier précis
  DELETE FROM public.file_containers WHERE file_id = v_target_id;

  INSERT INTO public.file_containers (firm_id, file_id, container_no, container_type, seal_no, weight_kg, notes)
  VALUES 
    -- 🟢 1. En franchise (10j restants)
    (
      v_dk_firm_id, v_target_id, 'MSCU9876543', '40_HC', 'SL-DZ-4401', 26500,
      '{"freeTimeDays":20,"dailyRate":35,"currency":"USD","textNotes":"Marchandise générale, franchise 20j accordée par MSC"}'
    ),
    -- 🟠 2. Expire bientôt (2j restants -> alerte orange)
    (
      v_dk_firm_id, v_target_id, 'CMAU1122334', '40_DV', 'SL-DZ-8890', 21800,
      '{"freeTimeDays":12,"dailyRate":40,"currency":"EUR","textNotes":"Alerte expiration sous 48h - Priorité enlèvement"}'
    ),
    -- 🔴 3. En surestaries (+3j de retard @ 50 USD/j = $150 pénalité)
    (
      v_dk_firm_id, v_target_id, 'MEDU5544332', '20_DV', 'SL-DZ-9912', 14200,
      '{"freeTimeDays":7,"dailyRate":50,"currency":"USD","textNotes":"Surestaries actives - Retard dépotage client"}'
    ),
    -- ⚪ 4. Restitué vide
    (
      v_dk_firm_id, v_target_id, 'ARKU7788990', '40_HC', 'SL-DZ-3321', 24100,
      json_build_object(
        'freeTimeDays', 15,
        'returnedAt', to_char(CURRENT_DATE - INTERVAL '2 days', 'YYYY-MM-DD'),
        'dailyRate', 30,
        'currency', 'USD',
        'textNotes', 'Conteneur vide retourné au parc sous douane'
      )::text
    );
END $$;

-- 6. Vérification directe dans la grille Supabase
SELECT 
  f.id,
  f.number AS numero_dossier,
  f.status AS statut,
  firm.name AS cabinet,
  'http://localhost:3000/files/' || f.id AS url_exacte
FROM public.shipping_files f
JOIN public.firms firm ON firm.id = f.firm_id
WHERE f.id = '6be3a528-19b0-4e8f-8989-f5614d31d722';
