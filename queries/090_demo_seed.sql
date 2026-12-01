-- =============================================================================
-- 090_demo_seed.sql
-- Transit DZ — Demo Seed Data
-- Fictional dataset for local testing and product demonstration.
-- Attaches to the oldest created firm in the database.
-- Safe to run multiple times: skips cleanly if demo data is already present.
-- =============================================================================

do $$
declare
  v_firm_id uuid;
  v_owner_id uuid;
  v_declarant_id uuid;
  v_port_agent_id uuid;

  v_fam_gen uuid;
  v_fam_food uuid;
  v_fam_chem uuid;
  v_fam_it uuid;
  v_fam_auto uuid;

  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_c4 uuid;
  v_c5 uuid;
  v_c6 uuid;

  v_f1 uuid;
  v_f2 uuid;
  v_f3 uuid;
  v_f4 uuid;
  v_f5 uuid;
  v_f6 uuid;
  v_f7 uuid;
  v_f8 uuid;
  v_f9 uuid;
  v_f10 uuid;
  v_f11 uuid;
  v_f12 uuid;
  v_f13 uuid;

  v_today date := private.today_dz();
  v_now timestamptz := now();
  v_year int := extract(year from v_today)::int;
begin
  -- 1. Locate oldest firm
  select id into v_firm_id
  from public.firms
  order by created_at asc
  limit 1;

  if v_firm_id is null then
    raise notice 'No firm found in database. Create a firm via the app onboarding, then re-run 090_demo_seed.sql.';
    return;
  end if;

  -- Skip if demo files already exist for this firm
  if exists (select 1 from public.shipping_files where firm_id = v_firm_id and number = 'DEMO-001') then
    raise notice 'Demo seed data already present for firm %. Skipping.', v_firm_id;
    return;
  end if;

  raise notice 'Seeding demo data into firm: %...', v_firm_id;

  -- 2. Pick members for realistic distribution
  select user_id into v_owner_id
  from public.memberships
  where firm_id = v_firm_id and status = 'active'
  order by joined_at asc
  limit 1;

  select user_id into v_declarant_id
  from public.memberships
  where firm_id = v_firm_id and status = 'active'
  order by joined_at asc
  offset 1 limit 1;
  if v_declarant_id is null then v_declarant_id := v_owner_id; end if;

  select user_id into v_port_agent_id
  from public.memberships
  where firm_id = v_firm_id and status = 'active'
  order by joined_at asc
  offset 2 limit 1;
  if v_port_agent_id is null then v_port_agent_id := v_owner_id; end if;

  -- 3. Resolve product families
  select id into v_fam_gen  from public.product_families where firm_id = v_firm_id and name = 'Marchandises générales et pièces' limit 1;
  select id into v_fam_food from public.product_families where firm_id = v_firm_id and name = 'Produits alimentaires et agricoles' limit 1;
  select id into v_fam_chem from public.product_families where firm_id = v_firm_id and name = 'Produits chimiques et cosmétiques' limit 1;
  select id into v_fam_it   from public.product_families where firm_id = v_firm_id and name = 'Matériel informatique et télécoms' limit 1;
  select id into v_fam_auto from public.product_families where firm_id = v_firm_id and name = 'Véhicules et engins roulants' limit 1;

  if v_fam_gen is null then
    select id into v_fam_gen from public.product_families where firm_id = v_firm_id limit 1;
  end if;
  if v_fam_food is null then v_fam_food := v_fam_gen; end if;
  if v_fam_chem is null then v_fam_chem := v_fam_gen; end if;
  if v_fam_it is null   then v_fam_it   := v_fam_gen; end if;
  if v_fam_auto is null then v_fam_auto := v_fam_gen; end if;

  -- 4. Insert 6 Fictional Algerian Importer Clients
  insert into public.clients (
    firm_id, name, legal_form, trade_register_no, nif, nis, tax_article,
    address, city, wilaya, phone, email, bank_name, notes
  ) values
    (v_firm_id, 'SARL Méditerranée Import-Export', 'SARL', '16/00-0987654B24', '002416098765432', '0024160987654321', '16010023456',
     '14 Zone Industrielle Oued Smar', 'Alger', 'Alger', '+213 21 51 00 11', 'contact@medimport-dz.com', 'BEA Agence Rouiba', 'Client régulier conteneurs complets FCL'),
    (v_firm_id, 'EURL Atlas Agro-Alimentaire', 'EURL', '31/00-0123456A23', '002331012345678', '0023310123456789', '31020034567',
     'Port de Pêche et de Commerce', 'Oran', 'Oran', '+213 41 33 22 11', 'direction@atlas-agro.dz', 'BNA Agence Oran Port', 'Denrées périssables, contrôles vétérinaires prioritaires'),
    (v_firm_id, 'SPA Maghreb Équipements Industriels', 'SPA', '23/00-0765432B22', '002223076543210', '0022230765432101', '23010045678',
     'Route de Berrahal Km 4', 'Annaba', 'Annaba', '+213 38 86 54 32', 'transit@maghreb-equip.com', 'CPA Agence Annaba', 'Pièces lourdes et lignes de production mécanique'),
    (v_firm_id, 'SARL Numidia High-Tech Distribution', 'SARL', '25/00-0456789B25', '002525045678901', '0025250456789012', '25010056789',
     'Cité Zouaghi Ain El Bey', 'Constantine', 'Constantine', '+213 31 66 77 88', 'logistique@numidia-ht.dz', 'AGB Agence Constantine', 'Composants électroniques, autorisations ARPCE requises'),
    (v_firm_id, 'EURL Sahel Textile & Confection', 'EURL', '19/00-0654321A24', '002419065432109', '0024190654321098', '19010067890',
     'Zone d Activités El Eulma', 'Sétif', 'Sétif', '+213 36 92 14 00', 'sahel.textile@gmail.com', 'BADR Agence El Eulma', 'Rouleaux de tissu et mercerie'),
    (v_firm_id, 'SPA Chélif Matériaux & Quincaillerie', 'SPA', '02/00-0321654B21', '002102032165432', '0021020321654323', '02010078901',
     'Boulevard de l ALN', 'Chlef', 'Chlef', '+213 27 77 40 50', 'import@chelif-materiaux.dz', 'BDL Agence Chlef', 'Quincaillerie industrielle et outillage')
  returning id into v_c1;

  -- Fetch client IDs
  select id into v_c1 from public.clients where firm_id = v_firm_id and name = 'SARL Méditerranée Import-Export';
  select id into v_c2 from public.clients where firm_id = v_firm_id and name = 'EURL Atlas Agro-Alimentaire';
  select id into v_c3 from public.clients where firm_id = v_firm_id and name = 'SPA Maghreb Équipements Industriels';
  select id into v_c4 from public.clients where firm_id = v_firm_id and name = 'SARL Numidia High-Tech Distribution';
  select id into v_c5 from public.clients where firm_id = v_firm_id and name = 'EURL Sahel Textile & Confection';
  select id into v_c6 from public.clients where firm_id = v_firm_id and name = 'SPA Chélif Matériaux & Quincaillerie';

  -- Client Contacts
  insert into public.client_contacts (client_id, firm_id, full_name, job_title, phone, email, is_primary) values
    (v_c1, v_firm_id, 'Karim Benali', 'Directeur Logistique', '+213 550 12 34 56', 'k.benali@medimport-dz.com', true),
    (v_c1, v_firm_id, 'Amina Mansouri', 'Responsable Achats', '+213 560 98 76 54', 'a.mansouri@medimport-dz.com', false),
    (v_c2, v_firm_id, 'Sofiane Bouzid', 'Gérant', '+213 555 22 33 44', 's.bouzid@atlas-agro.dz', true),
    (v_c3, v_firm_id, 'Rachid Khelifi', 'Chef Département Transit', '+213 661 40 50 60', 'r.khelifi@maghreb-equip.com', true),
    (v_c4, v_firm_id, 'Yacine Merad', 'Responsable Homologations', '+213 770 11 22 33', 'y.merad@numidia-ht.dz', true),
    (v_c5, v_firm_id, 'Nadia Belkacem', 'Responsable Import', '+213 558 77 88 99', 'n.belkacem@sahel-textile.dz', true),
    (v_c6, v_firm_id, 'Hocine Cherif', 'Directeur Commercial', '+213 662 30 40 50', 'h.cherif@chelif-materiaux.dz', true);

  -- 5. Insert 13 Demo Files across all 9 Stages & Customs Channels
  -- File 1: pre_domiciliation
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-001', v_c1, v_fam_gen, 'Pièces détachées pour compresseurs industriels', 'CMD-2026-089',
    v_declarant_id, v_owner_id, 'open', 'pre_domiciliation', 'FOB', 'Italie', 'Gênes', 'Port d Alger',
    'DOM-2026-0412', 'BEA Agence Rouiba', 'INV-IT-9821', 45800.00, 'EUR'
  ) returning id into v_f1;

  -- File 2: shipment (in transit at sea)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, expected_arrival_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-002', v_c5, v_fam_gen, 'Tissus polyester et doublures en rouleaux', 'CMD-TEX-004',
    v_declarant_id, v_owner_id, 'open', 'shipment', 'CFR', 'Turquie', 'Istanbul (Ambarli)', 'Port d Alger',
    'MSCU9048123', 'MSC Mediterranean Shipping', 'MSC INES', v_today + 6,
    'DOM-2026-0388', 'BADR El Eulma', 'INV-TURK-451', 32400.00, 'USD'
  ) returning id into v_f2;

  -- File 3: arrival (vessel arrived today)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-003', v_c3, v_fam_gen, 'Pompes hydrauliques et vannes haute pression', 'PO-IND-2026',
    v_port_agent_id, v_owner_id, 'open', 'arrival', 'CIF', 'Allemagne', 'Hambourg', 'Port d Annaba',
    'HLCUHAM98231', 'Hapag-Lloyd', 'BERLIN EXPRESS', v_today,
    'DOM-2026-0291', 'CPA Annaba', 'DE-48192-2026', 118500.00, 'EUR'
  ) returning id into v_f3;

  -- File 4: delivery_order (waiting for BAD from shipping line)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-004', v_c6, v_fam_gen, 'Profilés aluminium et outillage de coupe', 'MAT-CHLEF-12',
    v_port_agent_id, v_owner_id, 'open', 'delivery_order', 'CFR', 'Espagne', 'Valence', 'Port de Mostaganem',
    'CMAU4819032', 'CMA CGM', 'CMA CGM LOIRE', v_today - 3,
    'DOM-2026-0315', 'BDL Chlef', 'ES-VAL-2026-9', 28900.00, 'EUR'
  ) returning id into v_f4;

  -- File 5: declaration (BAD recorded, preparation in progress)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-005', v_c4, v_fam_it, 'Serveurs rack 2U et commutateurs réseau Gigabit', 'IT-NUM-2026-1',
    v_declarant_id, v_owner_id, 'open', 'declaration', 'FOB', 'Chine', 'Shanghai', 'Port d Alger',
    'COSCO994821', 'COSCO Shipping', 'COSCO PRIDE', v_today - 5,
    'BAD-COS-2026-441', v_today - 2,
    'in_preparation', 'Attente conformité certificat d homologation ARPCE',
    'DOM-2026-0182', 'AGB Constantine', 'CN-SH-9831', 84200.00, 'USD'
  ) returning id into v_f5;

  -- File 6: declaration (ready_to_lodge)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-006', v_c1, v_fam_gen, 'Groupes électrogènes insonorisés 50kVA', 'CMD-2026-091',
    v_declarant_id, v_owner_id, 'open', 'declaration', 'CIF', 'France', 'Marseille', 'Port d Alger',
    'CMAU7782109', 'CMA CGM', 'CMA CGM MARSEILLE', v_today - 8,
    'BAD-CMA-2026-891', v_today - 4,
    'ready_to_lodge', 'Prêt pour validation et signature par déclarant habilité',
    'DOM-2026-0245', 'BEA Rouiba', 'FR-MARS-0084', 67500.00, 'EUR'
  ) returning id into v_f6;

  -- File 7: declaration (lodged in ALCES, waiting for customs channel assignment)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-007', v_c2, v_fam_food, 'Concentré de tomate et conserves végétales', 'AGRO-2026-B',
    v_declarant_id, v_owner_id, 'open', 'declaration', 'CFR', 'Italie', 'Salerne', 'Port d Oran',
    'MSCU4819876', 'MSC Mediterranean Shipping', 'MSC PALOMA', v_today - 7,
    'BAD-MSC-OR-112', v_today - 4,
    'lodged', '101/2026/04812', v_today - 1, v_owner_id,
    'DOM-2026-0391', 'BNA Oran Port', 'IT-SAL-8831', 52000.00, 'EUR'
  ) returning id into v_f7;

  -- File 8: inspection (Red Channel: physical inspection scheduled)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, inspection_on, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-008', v_c3, v_fam_chem, 'Résines synthétiques et réactifs pour laboratoire', 'CHEM-MAG-44',
    v_port_agent_id, v_owner_id, 'open', 'inspection', 'CIF', 'Belgique', 'Anvers', 'Port d Annaba',
    'MAEU9920145', 'Maersk Line', 'MAERSK MC-KINNEY', v_today - 12,
    'BAD-MAE-2026-092', v_today - 8,
    'lodged', '201/2026/01923', v_today - 6, v_owner_id,
    'red', v_today - 5, v_today + 1, 'Circuit rouge ALCES : visite physique conjointe douane et commerce extérieur programmée',
    'DOM-2026-0156', 'CPA Annaba', 'BE-ANV-4412', 91400.00, 'EUR'
  ) returning id into v_f8;

  -- File 9: inspection (Orange Channel: documentary check)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-009', v_c4, v_fam_it, 'Câbles fibre optique et accessoires de raccordement', 'NUM-FIBRE-09',
    v_declarant_id, v_owner_id, 'open', 'inspection', 'FOB', 'Chine', 'Ningbo', 'Port d Alger',
    'ONEU8810234', 'Ocean Network Express', 'ONE OLYMPUS', v_today - 10,
    'BAD-ONE-ALG-081', v_today - 6,
    'lodged', '101/2026/03984', v_today - 4, v_owner_id,
    'orange', v_today - 3, 'Circuit orange : vérification documentaire en cours auprès du service des valeurs',
    'DOM-2026-0278', 'AGB Constantine', 'CN-NB-7721', 44600.00, 'USD'
  ) returning id into v_f9;

  -- File 10: duties (Green Channel: clearance admitted, awaiting duties payment)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-010', v_c6, v_fam_gen, 'Visserie et boulonnerie industrielle galvanisée', 'CMD-CHLEF-88',
    v_owner_id, v_owner_id, 'open', 'duties', 'CIF', 'Turquie', 'Mersin', 'Port d Alger',
    'ARKAS771923', 'Arkas Container Line', 'BERNARD A', v_today - 14,
    'BAD-ARK-2026-551', v_today - 10,
    'lodged', '101/2026/02871', v_today - 7, v_owner_id,
    'green', v_today - 6,
    'DOM-2026-0129', 'BDL Chlef', 'TR-MER-9912', 38200.00, 'EUR'
  ) returning id into v_f10;

  -- File 11: release (Duties settled, release BAE granted, removal pending)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, duties_settled_on, released_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-011', v_c1, v_fam_gen, 'Moteurs électriques asynchrones triphasés', 'MED-MOT-002',
    v_port_agent_id, v_owner_id, 'open', 'release', 'FOB', 'Italie', 'Livourne', 'Port d Alger',
    'MSCU3329182', 'MSC Mediterranean Shipping', 'MSC LIRICA', v_today - 16,
    'BAD-MSC-ALG-992', v_today - 12,
    'lodged', '101/2026/01874', v_today - 9, v_owner_id,
    'green', v_today - 8, v_today - 5, v_today - 2,
    'DOM-2026-0094', 'BEA Rouiba', 'INV-LIV-0923', 61800.00, 'EUR'
  ) returning id into v_f11;

  -- File 12: delivery_invoicing (Goods removed, ready for final invoicing and close)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, duties_settled_on, released_on, removed_on, delivered_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-012', v_c5, v_fam_gen, 'Fils à coudre industriels et accessoires textiles', 'TEX-SAHEL-88',
    v_declarant_id, v_owner_id, 'open', 'delivery_invoicing', 'CFR', 'Turquie', 'Izmir', 'Port d Alger',
    'TURK4419203', 'Turkon Line', 'LEYLA KALKAVAN', v_today - 22,
    'BAD-TUR-2026-118', v_today - 18,
    'lodged', '101/2026/00912', v_today - 15, v_owner_id,
    'green', v_today - 14, v_today - 11, v_today - 7, v_today - 4, v_today - 1,
    'DOM-2026-0041', 'BADR El Eulma', 'TR-IZM-4410', 27500.00, 'USD'
  ) returning id into v_f12;

  -- File 13: closed file (Historical archive)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, closed_at,
    incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, duties_settled_on, released_on, removed_on, delivered_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-013', v_c2, v_fam_food, 'Arômes alimentaires et levures déshydratées', 'ATLAS-LEV-01',
    v_owner_id, v_owner_id, 'closed', 'delivery_invoicing', v_now - interval '3 days',
    'CIF', 'France', 'Le Havre', 'Port d Oran',
    'CMAU1129481', 'CMA CGM', 'CMA CGM JACQUES SAADE', v_today - 35,
    'BAD-CMA-OR-082', v_today - 30,
    'lodged', '201/2026/00481', v_today - 27, v_owner_id,
    'green', v_today - 26, v_today - 22, v_today - 18, v_today - 14, v_today - 10,
    'DOM-2026-0012', 'BNA Oran Port', 'FR-HAV-9941', 48900.00, 'EUR'
  ) returning id into v_f13;

  -- 6. Insert Shipping Containers
  insert into public.file_containers (firm_id, file_id, container_no, container_type, seal_no, weight_kg, notes) values
    (v_firm_id, v_f1, 'MSCU7821943', '20ft Standard Dry', 'SL-MSC-8921', 14200.00, 'Palettes filmées sous scellé d origine'),
    (v_firm_id, v_f2, 'MSCU9048123', '40ft High Cube', 'SL-MSC-4412', 22800.00, 'Chargement textile complet'),
    (v_firm_id, v_f3, 'HLCU5519284', '20ft Open Top', 'SL-HL-99120', 18500.00, 'Équipement lourd nécessitant élingues au déchargement'),
    (v_firm_id, v_f5, 'COSU8819234', '40ft High Cube', 'SL-COS-3312', 12600.00, 'Marchandises électroniques haute valeur'),
    (v_firm_id, v_f6, 'CMAU9921456', '40ft Standard Dry', 'SL-CMA-7712', 19400.00, 'Groupes électrogènes'),
    (v_firm_id, v_f7, 'MSCU4410293', '20ft Standard Dry', 'SL-MSC-1109', 24100.00, 'Conserves en cartons'),
    (v_firm_id, v_f8, 'MAEU3319204', '20ft Standard Dry', 'SL-MAE-8821', 16800.00, 'Fûts scellés matières chimiques classe 8'),
    (v_firm_id, v_f10, 'ARKU6619283', '20ft Standard Dry', 'SL-ARK-4491', 25500.00, 'Visserie caisses bois renforcées'),
    (v_firm_id, v_f11, 'MSCU1109283', '40ft Standard Dry', 'SL-MSC-5521', 21300.00, 'Moteurs électriques sur palettes'),
    (v_firm_id, v_f12, 'TURU7719203', '40ft High Cube', 'SL-TUR-9981', 17800.00, 'Bobines de fil');

  -- 7. Insert Ministry Authorisations
  insert into public.authorisations (
    firm_id, client_id, file_id, kind, issuing_body, reference, status,
    requested_on, obtained_on, expires_on, single_window_entered_on, notes
  ) values
    -- Expiring Soon (3 days left): trigger warning chip in UI
    (v_firm_id, v_c4, v_f5, 'Homologation équipements télécoms', 'ARPCE', 'ARPCE-HOM-2026-089', 'obtained',
     v_today - 30, v_today - 15, v_today + 3, v_today - 14,
     'Autorisation d homologation délivrée par l ARPCE. Renouvellement à anticiper.'),
    -- Expired (5 days ago): triggers overdue alert chip in UI
    (v_firm_id, v_c3, v_f8, 'Autorisation d importation produits chimiques dangereux', 'Ministère de l Industrie et des Mines', 'IND-CHIM-2025-994', 'obtained',
     v_today - 90, v_today - 60, v_today - 5, v_today - 58,
     'Attention : Certificat expiré avant apurement douanier complet.'),
    -- Valid (45 days left)
    (v_firm_id, v_c2, v_f7, 'Certificat sanitaire vétérinaire d importation', 'Ministère de l Agriculture (DDSV)', 'AGR-VET-2026-4412', 'obtained',
     v_today - 20, v_today - 10, v_today + 45, v_today - 9,
     'Conforme aux normes phytosanitaires et sanitaires algériennes.'),
    -- Client-level authorisation (to_request status)
    (v_firm_id, v_c1, null, 'Agrément distributeur matériel industriel', 'Ministère du Commerce', 'COM-REG-2026-11', 'to_request',
     null, null, null, null,
     'Dossier de renouvellement annuel de la carte d importateur');

  -- 8. Insert Operational Notes on Files
  insert into public.file_notes (firm_id, file_id, body, created_by, created_at) values
    (v_firm_id, v_f1, 'Pré-domiciliation validée par la banque. En attente de confirmation de départ du navire.', v_owner_id, v_now - interval '2 days'),
    (v_firm_id, v_f5, 'Certificat ARPCE enregistré sur le Guichet unique douanier. La déclaration peut être finalisée.', v_declarant_id, v_now - interval '1 day'),
    (v_firm_id, v_f8, 'Circuit ROUGE ALCES : convocation transmise au chef de visite. Rendez-vous fixé demain matin à 09h00 quai 21.', v_port_agent_id, v_now - interval '4 hours'),
    (v_firm_id, v_f11, 'BAE accordé par le service de visite. Les bons de sortie portuaire ont été remis au transporteur.', v_port_agent_id, v_now - interval '6 hours');

  raise notice 'Demo seed data completed successfully: 6 clients, 7 contacts, 13 files, 10 containers, 4 authorisations, 4 notes.';
end $$;
