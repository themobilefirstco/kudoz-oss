-- =============================================
-- KUDOZ Database Schema
-- =============================================

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slack_id TEXT UNIQUE NOT NULL,
  slack_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  country TEXT,
  birthday DATE,
  start_date DATE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  is_admin BOOLEAN NOT NULL DEFAULT false,
  is_qa_starter BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_slack_id ON users(slack_id);

-- Transaction types
CREATE TYPE transaction_type AS ENUM (
  'give',
  'bank_give',
  'birthday',
  'anniversary',
  'purchase',
  'cagnote_contribution',
  'cagnote_refund'
);

-- Transactions
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID REFERENCES users(id),  -- null = bank
  to_user_id UUID NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  description TEXT NOT NULL DEFAULT '',
  type transaction_type NOT NULL DEFAULT 'give',
  qa_session_id UUID,
  multiplier INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX idx_transactions_from_user ON transactions(from_user_id);
CREATE INDEX idx_transactions_to_user ON transactions(to_user_id);

-- Daily allowances
CREATE TABLE daily_allowances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  date DATE NOT NULL,
  remaining INTEGER NOT NULL DEFAULT 6 CHECK (remaining >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE INDEX idx_daily_allowances_user_date ON daily_allowances(user_id, date);

-- Late reports
CREATE TABLE late_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES users(id),
  late_user_id UUID NOT NULL REFERENCES users(id),
  minutes INTEGER NOT NULL CHECK (minutes >= 1 AND minutes <= 60),
  meeting_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_late_reports_late_user ON late_reports(late_user_id);
CREATE INDEX idx_late_reports_created_at ON late_reports(created_at DESC);

-- Rewards (shop items)
CREATE TABLE rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price > 0),
  category TEXT NOT NULL CHECK (category IN ('personal', 'team')),
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  stock INTEGER, -- null = unlimited
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Purchases
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  reward_id UUID NOT NULL REFERENCES rewards(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'fulfilled', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  fulfilled_at TIMESTAMPTZ
);

CREATE INDEX idx_purchases_user ON purchases(user_id);

-- Cagnotes (group purchases)
CREATE TABLE cagnotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id UUID NOT NULL REFERENCES rewards(id),
  created_by UUID NOT NULL REFERENCES users(id),
  goal_amount INTEGER NOT NULL CHECK (goal_amount > 0),
  current_amount INTEGER NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  deadline TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'failed', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cagnote contributions
CREATE TABLE cagnote_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cagnote_id UUID NOT NULL REFERENCES cagnotes(id),
  user_id UUID NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cagnote_contributions_cagnote ON cagnote_contributions(cagnote_id);

-- QA sessions
CREATE TABLE qa_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_by UUID NOT NULL REFERENCES users(id),
  multiplier INTEGER NOT NULL CHECK (multiplier >= 2 AND multiplier <= 5),
  description TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ends_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_qa_sessions_active ON qa_sessions(is_active) WHERE is_active = true;

-- System settings
CREATE TABLE system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- RPC: send_kudoz — atomic give transaction
-- =============================================
CREATE OR REPLACE FUNCTION send_kudoz(
  p_from_slack_id TEXT,
  p_to_slack_ids TEXT[],
  p_total_amount INTEGER,
  p_description TEXT,
  p_type transaction_type DEFAULT 'give'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_from_user users%ROWTYPE;
  v_to_user users%ROWTYPE;
  v_to_slack_id TEXT;
  v_per_person INTEGER;
  v_today DATE := (now() AT TIME ZONE 'America/New_York')::date;
  v_allowance daily_allowances%ROWTYPE;
  v_qa qa_sessions%ROWTYPE;
  v_multiplier INTEGER := 1;
  v_final_amount INTEGER;
  v_transactions JSONB := '[]'::jsonb;
  v_recipient_count INTEGER;
BEGIN
  -- Get sender
  SELECT * INTO v_from_user FROM users WHERE slack_id = p_from_slack_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Sender not found');
  END IF;

  v_recipient_count := array_length(p_to_slack_ids, 1);
  IF v_recipient_count IS NULL OR v_recipient_count = 0 THEN
    RETURN jsonb_build_object('error', 'No recipients specified');
  END IF;

  -- Check self-send (skip for bank-originated types: birthday, anniversary, bank_give)
  IF p_type = 'give' AND p_from_slack_id = ANY(p_to_slack_ids) THEN
    RETURN jsonb_build_object('error', 'You cannot give kudoz to yourself');
  END IF;

  -- Calculate per-person amount (even split, drop remainder)
  v_per_person := p_total_amount / v_recipient_count;

  IF v_per_person <= 0 THEN
    RETURN jsonb_build_object('error', format('Cannot split %s kudoz across %s people — each person would get 0', p_total_amount, v_recipient_count));
  END IF;

  -- For regular gives, check daily allowance
  IF p_type = 'give' THEN
    -- Get or create today's allowance
    INSERT INTO daily_allowances (user_id, date, remaining)
    VALUES (v_from_user.id, v_today, 6)
    ON CONFLICT (user_id, date) DO NOTHING;

    SELECT * INTO v_allowance FROM daily_allowances
    WHERE user_id = v_from_user.id AND date = v_today;

    IF v_allowance.remaining < v_per_person * v_recipient_count THEN
      RETURN jsonb_build_object('error', format('You only have %s kudoz left today (tried to give %s)', v_allowance.remaining, v_per_person * v_recipient_count));
    END IF;

    -- Deduct actual spend from allowance
    UPDATE daily_allowances
    SET remaining = remaining - (v_per_person * v_recipient_count)
    WHERE id = v_allowance.id;
  END IF;

  -- Check for active QA session
  SELECT * INTO v_qa FROM qa_sessions
  WHERE is_active = true AND ends_at > now()
  LIMIT 1;

  IF FOUND AND (
    lower(p_description) LIKE '%qa%'
    OR lower(p_description) LIKE '%bug%'
    OR lower(p_description) LIKE '%test%'
    OR lower(p_description) LIKE '%fix%'
    OR lower(p_description) LIKE '%issue%'
  ) THEN
    v_multiplier := v_qa.multiplier;
  END IF;

  -- Distribute to each recipient
  FOREACH v_to_slack_id IN ARRAY p_to_slack_ids
  LOOP
    SELECT * INTO v_to_user FROM users WHERE slack_id = v_to_slack_id AND is_active = true;
    IF NOT FOUND THEN
      -- Skip unknown users
      CONTINUE;
    END IF;

    v_final_amount := v_per_person * v_multiplier;

    -- Credit recipient
    UPDATE users SET balance = balance + v_final_amount, updated_at = now()
    WHERE id = v_to_user.id;

    -- Insert transaction
    INSERT INTO transactions (from_user_id, to_user_id, amount, description, type, qa_session_id, multiplier)
    VALUES (
      CASE WHEN p_type IN ('bank_give', 'birthday', 'anniversary') THEN NULL ELSE v_from_user.id END,
      v_to_user.id,
      v_final_amount,
      p_description,
      p_type,
      CASE WHEN v_multiplier > 1 THEN v_qa.id ELSE NULL END,
      v_multiplier
    );

    v_transactions := v_transactions || jsonb_build_object(
      'to_slack_id', v_to_slack_id,
      'to_name', v_to_user.display_name,
      'amount', v_final_amount,
      'multiplier', v_multiplier
    );
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'from_name', v_from_user.display_name,
    'transactions', v_transactions,
    'multiplier', v_multiplier,
    'qa_active', v_multiplier > 1
  );
END;
$$;

-- =============================================
-- RPC: purchase_reward — atomic purchase
-- =============================================
CREATE OR REPLACE FUNCTION purchase_reward(
  p_user_slack_id TEXT,
  p_reward_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user users%ROWTYPE;
  v_reward rewards%ROWTYPE;
BEGIN
  SELECT * INTO v_user FROM users WHERE slack_id = p_user_slack_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'User not found');
  END IF;

  SELECT * INTO v_reward FROM rewards WHERE id = p_reward_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Reward not found or inactive');
  END IF;

  IF v_reward.stock IS NOT NULL AND v_reward.stock <= 0 THEN
    RETURN jsonb_build_object('error', 'Reward out of stock');
  END IF;

  IF v_user.balance < v_reward.price THEN
    RETURN jsonb_build_object('error', format('Insufficient balance. You have %s but need %s', v_user.balance, v_reward.price));
  END IF;

  -- Deduct balance
  UPDATE users SET balance = balance - v_reward.price, updated_at = now() WHERE id = v_user.id;

  -- Decrease stock if applicable
  IF v_reward.stock IS NOT NULL THEN
    UPDATE rewards SET stock = stock - 1 WHERE id = v_reward.id;
  END IF;

  -- Create purchase record
  INSERT INTO purchases (user_id, reward_id, amount)
  VALUES (v_user.id, v_reward.id, v_reward.price);

  -- Create transaction
  INSERT INTO transactions (from_user_id, to_user_id, amount, description, type)
  VALUES (v_user.id, v_user.id, v_reward.price, format('Purchased: %s', v_reward.name), 'purchase');

  RETURN jsonb_build_object(
    'success', true,
    'user_name', v_user.display_name,
    'reward_name', v_reward.name,
    'amount', v_reward.price,
    'remaining_balance', v_user.balance - v_reward.price
  );
END;
$$;

-- =============================================
-- RPC: contribute_cagnote — atomic contribution
-- =============================================
CREATE OR REPLACE FUNCTION contribute_cagnote(
  p_user_slack_id TEXT,
  p_cagnote_id UUID,
  p_amount INTEGER
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user users%ROWTYPE;
  v_cagnote cagnotes%ROWTYPE;
BEGIN
  SELECT * INTO v_user FROM users WHERE slack_id = p_user_slack_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'User not found');
  END IF;

  SELECT * INTO v_cagnote FROM cagnotes WHERE id = p_cagnote_id AND status = 'active';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Cagnote not found or not active');
  END IF;

  IF v_user.balance < p_amount THEN
    RETURN jsonb_build_object('error', 'Insufficient balance');
  END IF;

  -- Don't overshoot the goal
  IF v_cagnote.current_amount + p_amount > v_cagnote.goal_amount THEN
    p_amount := v_cagnote.goal_amount - v_cagnote.current_amount;
  END IF;

  IF p_amount <= 0 THEN
    RETURN jsonb_build_object('error', 'Cagnote is already fully funded');
  END IF;

  -- Deduct from user
  UPDATE users SET balance = balance - p_amount, updated_at = now() WHERE id = v_user.id;

  -- Add to cagnote
  UPDATE cagnotes SET current_amount = current_amount + p_amount WHERE id = v_cagnote.id;

  -- Record contribution
  INSERT INTO cagnote_contributions (cagnote_id, user_id, amount)
  VALUES (v_cagnote.id, v_user.id, p_amount);

  -- Create transaction
  INSERT INTO transactions (from_user_id, to_user_id, amount, description, type)
  VALUES (v_user.id, v_user.id, p_amount, 'Cagnote contribution', 'cagnote_contribution');

  -- Check if goal reached
  IF v_cagnote.current_amount + p_amount >= v_cagnote.goal_amount THEN
    UPDATE cagnotes SET status = 'completed' WHERE id = v_cagnote.id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'amount', p_amount,
    'new_total', v_cagnote.current_amount + p_amount,
    'goal', v_cagnote.goal_amount,
    'remaining_balance', v_user.balance - p_amount
  );
END;
$$;

-- =============================================
-- RLS Policies (public read, service role write)
-- =============================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_allowances ENABLE ROW LEVEL SECURITY;
ALTER TABLE late_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE cagnotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cagnote_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE qa_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Public SELECT on all tables
CREATE POLICY "Public read users" ON users FOR SELECT USING (true);
CREATE POLICY "Public read transactions" ON transactions FOR SELECT USING (true);
CREATE POLICY "Public read daily_allowances" ON daily_allowances FOR SELECT USING (true);
CREATE POLICY "Public read late_reports" ON late_reports FOR SELECT USING (true);
CREATE POLICY "Public read rewards" ON rewards FOR SELECT USING (true);
CREATE POLICY "Public read purchases" ON purchases FOR SELECT USING (true);
CREATE POLICY "Public read cagnotes" ON cagnotes FOR SELECT USING (true);
CREATE POLICY "Public read cagnote_contributions" ON cagnote_contributions FOR SELECT USING (true);
CREATE POLICY "Public read qa_sessions" ON qa_sessions FOR SELECT USING (true);
CREATE POLICY "Public read system_settings" ON system_settings FOR SELECT USING (true);

-- Enable Realtime on key tables
ALTER PUBLICATION supabase_realtime ADD TABLE transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE cagnotes;
