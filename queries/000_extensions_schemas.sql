-- =============================================================================
-- 000_extensions_schemas.sql
-- Transit DZ — Extensions and Schemas Setup
-- Prerequisites: None.
-- Safe to run more than once.
-- =============================================================================

-- Extensions schema
create schema if not exists extensions;

-- PostgreSQL Trigram extension for text matching
create extension if not exists pg_trgm with schema extensions;

-- Unaccent extension for accent-insensitive search
create extension if not exists unaccent with schema extensions;

-- Private schema for internal security-definer helper functions
create schema if not exists private;

-- Schema usage grants
grant usage on schema public to authenticated, anon;
grant usage on schema private to authenticated;
grant usage on schema extensions to authenticated, anon;
