-- Additive schema only. Apply after the API implementation and staging tests.
-- Never seed balances or rewrite existing game_saves during this migration.
ALTER TABLE public.currency_ledger
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS currency_ledger_idempotency_key_uidx
  ON public.currency_ledger(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('mercadopago')),
  provider_order_id text,
  provider_payment_id text,
  package_code text NOT NULL,
  amount_mxn numeric(12,2) NOT NULL CHECK (amount_mxn > 0),
  currency text NOT NULL DEFAULT 'MXN' CHECK (currency = 'MXN'),
  rubies bigint NOT NULL CHECK (rubies > 0),
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created','pending','approved','rejected','cancelled','refunded','charged_back')),
  idempotency_key text NOT NULL UNIQUE,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_orders_provider_payment_uidx
  ON public.payment_orders(provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payment_orders_owner_created_idx
  ON public.payment_orders(owner_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.reward_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  reward_type text NOT NULL CHECK (reward_type IN ('daily_mission','weekly_goal','achievement','event_participation','event_rank')),
  reward_code text NOT NULL,
  period_key text NOT NULL,
  rubies bigint NOT NULL DEFAULT 0 CHECK (rubies >= 0),
  coins bigint NOT NULL DEFAULT 0 CHECK (coins >= 0),
  claimed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_user_id, reward_type, reward_code, period_key)
);
CREATE INDEX IF NOT EXISTS reward_claims_owner_time_idx
  ON public.reward_claims(owner_user_id, claimed_at DESC);

CREATE TABLE IF NOT EXISTS public.event_seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_code text NOT NULL UNIQUE,
  title text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','active','finalizing','closed')),
  rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  prize_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
CREATE TABLE IF NOT EXISTS public.event_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES public.event_seasons(id) ON DELETE CASCADE,
  owner_user_id text NOT NULL,
  score bigint NOT NULL DEFAULT 0 CHECK (score >= 0),
  verified_metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(season_id, owner_user_id)
);
CREATE INDEX IF NOT EXISTS event_entries_leaderboard_idx
  ON public.event_entries(season_id, score DESC, updated_at ASC);
