-- Ephemeral CI integration schema for E4. Never run as a production migration.
BEGIN;

CREATE TABLE IF NOT EXISTS ai_user_budget_caps (
  user_id text PRIMARY KEY,
  currency text NOT NULL DEFAULT 'EUR' CHECK (currency = 'EUR'),
  cap_micros bigint NOT NULL CHECK (cap_micros > 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE IF NOT EXISTS ai_cost_quotes (
  quote_id text PRIMARY KEY,
  user_id text NOT NULL,
  action_digest text NOT NULL,
  currency text NOT NULL CHECK (currency = 'EUR'),
  estimated_cost_micros bigint NOT NULL CHECK (estimated_cost_micros > 0),
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  UNIQUE (quote_id, user_id, action_digest, currency, estimated_cost_micros)
);

CREATE TABLE IF NOT EXISTS ai_paid_approvals (
  approval_id text PRIMARY KEY,
  event_id text NOT NULL UNIQUE,
  user_id text NOT NULL,
  quote_id text NOT NULL,
  action_digest text NOT NULL,
  currency text NOT NULL CHECK (currency = 'EUR'),
  estimated_cost_micros bigint NOT NULL CHECK (estimated_cost_micros > 0),
  user_budget_cap_micros bigint NOT NULL CHECK (user_budget_cap_micros > 0),
  confirmed boolean NOT NULL CHECK (confirmed),
  cost_disclosed boolean NOT NULL CHECK (cost_disclosed),
  cap_disclosed boolean NOT NULL CHECK (cap_disclosed),
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  signature text NOT NULL,
  key_version text NOT NULL,
  consumed_at timestamptz,
  FOREIGN KEY (quote_id, user_id, action_digest, currency, estimated_cost_micros)
    REFERENCES ai_cost_quotes (quote_id, user_id, action_digest, currency, estimated_cost_micros)
);

CREATE INDEX IF NOT EXISTS ai_paid_approvals_quote_idx
  ON ai_paid_approvals (quote_id, approval_id);

CREATE OR REPLACE FUNCTION ai_consume_paid_approvals(
  p_user_id text,
  p_quote_id text,
  p_action_digest text,
  p_approval_ids text[]
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $astral_e4$
DECLARE
  v_quote ai_cost_quotes%ROWTYPE;
  v_cap ai_user_budget_caps%ROWTYPE;
  v_locked integer;
  v_valid integer;
  v_first timestamptz;
  v_second timestamptz;
  v_updated integer;
BEGIN
  IF p_user_id IS NULL OR p_quote_id IS NULL OR p_action_digest IS NULL
     OR p_approval_ids IS NULL OR cardinality(p_approval_ids) <> 2
     OR p_approval_ids[1] IS NULL OR p_approval_ids[2] IS NULL
     OR p_approval_ids[1] = p_approval_ids[2] THEN
    RETURN false;
  END IF;

  -- Lock quote and cap in a stable order; this serializes attempts for one quote.
  SELECT * INTO v_quote
    FROM public.ai_cost_quotes
   WHERE quote_id = p_quote_id
   FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  SELECT * INTO v_cap
    FROM public.ai_user_budget_caps
   WHERE user_id = p_user_id
   FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  IF v_quote.user_id <> p_user_id
     OR v_quote.action_digest <> p_action_digest
     OR v_quote.currency <> 'EUR'
     OR v_quote.created_at > clock_timestamp()
     OR v_quote.expires_at <= clock_timestamp()
     OR v_quote.estimated_cost_micros > v_cap.cap_micros
     OR v_cap.currency <> 'EUR' THEN
    RETURN false;
  END IF;

  -- Lock both approval rows deterministically. A competing transaction waits here.
  PERFORM 1
    FROM public.ai_paid_approvals
   WHERE approval_id = ANY (p_approval_ids)
   ORDER BY approval_id
   FOR UPDATE;
  GET DIAGNOSTICS v_locked = ROW_COUNT;
  IF v_locked <> 2 THEN RETURN false; END IF;

  SELECT count(*), min(created_at), max(created_at)
    INTO v_valid, v_first, v_second
    FROM public.ai_paid_approvals
   WHERE approval_id = ANY (p_approval_ids)
     AND user_id = p_user_id
     AND quote_id = p_quote_id
     AND action_digest = p_action_digest
     AND currency = 'EUR'
     AND estimated_cost_micros = v_quote.estimated_cost_micros
     AND user_budget_cap_micros = v_cap.cap_micros
     AND confirmed
     AND cost_disclosed
     AND cap_disclosed
     AND consumed_at IS NULL
     AND created_at <= clock_timestamp()
     AND expires_at > clock_timestamp();

  IF v_valid <> 2 OR v_first IS NULL OR v_first >= v_second THEN
    RETURN false;
  END IF;

  UPDATE public.ai_paid_approvals
     SET consumed_at = clock_timestamp()
   WHERE approval_id = ANY (p_approval_ids)
     AND consumed_at IS NULL;
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  -- Raising rolls back the entire statement/transaction, never leaving one used row.
  IF v_updated <> 2 THEN
    RAISE EXCEPTION 'atomic approval consumption invariant failed';
  END IF;
  RETURN true;
END;
$astral_e4$;

-- Do not expose the privileged transaction function to PUBLIC by default.
REVOKE ALL ON FUNCTION ai_consume_paid_approvals(text, text, text, text[]) FROM PUBLIC;

-- CI-only least-privilege role model. The owner is never a runtime login.
DO $astral_roles$
BEGIN
  CREATE ROLE astral_e4_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
EXCEPTION WHEN duplicate_object THEN NULL;
END
$astral_roles$;

DO $astral_migrator$
BEGIN
  CREATE ROLE astral_e4_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL;
END
$astral_migrator$;

DO $astral_runtime$
BEGIN
  CREATE ROLE astral_e4_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL;
END
$astral_runtime$;

DO $astral_issuer$
BEGIN
  CREATE ROLE astral_e4_issuer LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL;
END
$astral_issuer$;

ALTER ROLE astral_e4_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE astral_e4_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE astral_e4_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE astral_e4_issuer LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

-- Only the migration identity may SET ROLE to the non-login owner.
GRANT astral_e4_owner TO astral_e4_migrator WITH INHERIT FALSE, SET TRUE;

-- Ownership is separated from the CI bootstrap/admin identity.
GRANT CREATE ON SCHEMA public TO astral_e4_owner;
ALTER TABLE public.ai_user_budget_caps OWNER TO astral_e4_owner;
ALTER TABLE public.ai_cost_quotes OWNER TO astral_e4_owner;
ALTER TABLE public.ai_paid_approvals OWNER TO astral_e4_owner;
ALTER FUNCTION public.ai_consume_paid_approvals(text, text, text, text[]) OWNER TO astral_e4_owner;
-- The non-login owner may create/alter owned schema objects. Runtime and PUBLIC may not.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Runtime receives only schema lookup and the one SECURITY DEFINER operation.
REVOKE ALL ON TABLE public.ai_user_budget_caps, public.ai_cost_quotes, public.ai_paid_approvals
  FROM PUBLIC, astral_e4_runtime;
REVOKE ALL ON FUNCTION public.ai_consume_paid_approvals(text, text, text, text[])
  FROM PUBLIC, astral_e4_runtime;
GRANT USAGE ON SCHEMA public TO astral_e4_runtime;
GRANT EXECUTE ON FUNCTION public.ai_consume_paid_approvals(text, text, text, text[])
  TO astral_e4_runtime;

-- The approval issuer may append signed approval records, but cannot read,
-- alter, delete, consume, or administer existing approvals.
REVOKE ALL ON TABLE public.ai_user_budget_caps, public.ai_cost_quotes, public.ai_paid_approvals
  FROM astral_e4_issuer;
GRANT USAGE ON SCHEMA public TO astral_e4_issuer;
GRANT INSERT (
  approval_id, event_id, user_id, quote_id, action_digest, currency,
  estimated_cost_micros, user_budget_cap_micros, confirmed, cost_disclosed,
  cap_disclosed, created_at, expires_at, signature, key_version
) ON TABLE public.ai_paid_approvals TO astral_e4_issuer;
REVOKE ALL ON FUNCTION public.ai_consume_paid_approvals(text, text, text, text[])
  FROM astral_e4_issuer;

COMMIT;
