-- =============================================
-- Example Seed: Team Members
-- Replace SLACK_ID_* with real Slack user IDs from your workspace
-- =============================================

INSERT INTO users (slack_id, slack_name, display_name, email, birthday, start_date, balance, is_admin, is_qa_starter, country) VALUES
  ('SLACK_ID_ALICE', 'alice', 'Alice Johnson', 'alice@yourcompany.com', '1995-01-31', '2024-01-29', 0, true, true, 'US'),
  ('SLACK_ID_BOB', 'bob', 'Bob Smith', 'bob@yourcompany.com', '1998-08-20', '2024-03-11', 0, true, true, 'US'),
  ('SLACK_ID_CHARLIE', 'charlie', 'Charlie Brown', 'charlie@yourcompany.com', '1997-03-08', '2024-05-08', 0, false, false, 'US'),
  ('SLACK_ID_DIANA', 'diana', 'Diana Prince', 'diana@yourcompany.com', '1994-02-25', '2024-09-02', 0, false, false, 'France'),
  ('SLACK_ID_EVE', 'eve', 'Eve Williams', 'eve@yourcompany.com', '1997-11-25', '2025-04-21', 0, false, false, 'France'),
  ('SLACK_ID_FRANK', 'frank', 'Frank Miller', 'frank@yourcompany.com', '1997-03-01', '2025-04-14', 0, false, true, 'US'),
  ('SLACK_ID_GRACE', 'grace', 'Grace Lee', 'grace@yourcompany.com', '1996-01-10', '2024-03-04', 0, false, true, 'Argentina'),
  ('SLACK_ID_HENRY', 'henry', 'Henry Davis', 'henry@yourcompany.com', '1997-02-14', '2025-08-11', 0, false, false, 'Argentina');

-- =============================================
-- Seed: Shop Items (Personal Gifts)
-- =============================================

INSERT INTO rewards (name, description, price, category, is_active) VALUES
  ('1 Year Spotify', 'Premium Spotify subscription for one year', 20, 'personal', true),
  ('ClassPass Gift Card', '10-class pack', 50, 'personal', true),
  ('Nice Backpack', 'Premium laptop backpack', 80, 'personal', true),
  ('Amazon Gift Card $50', 'Spend it however you want', 100, 'personal', true),
  ('AirPods 4', 'Active Noise Cancellation', 200, 'personal', true),
  ('Whoop Band', '12-month membership included', 250, 'personal', true),
  ('Oura Ring', 'Heritage model, one year membership', 300, 'personal', true),
  ('DJI Mini Drone', 'DJI Mini 4K', 350, 'personal', true),
  ('AirPods Max', 'Over-ear noise cancelling headphones', 500, 'personal', true),
  ('Flip Phone', 'Samsung Galaxy Z Flip', 600, 'personal', true),
  ('iPad Air', 'M3 chip, 11-inch', 700, 'personal', true),
  ('iPhone 17 Pro', 'Latest iPhone', 900, 'personal', true),
  ('Apple Studio Display', 'Or equivalent 5K monitor', 1000, 'personal', true);

-- =============================================
-- Seed: Shop Items (Team Gifts)
-- =============================================

INSERT INTO rewards (name, description, price, category, is_active) VALUES
  ('Trackpad', 'Apple Magic Trackpad for the office', 30, 'team', true),
  ('Insta360 Webcam', 'Link 2 AI webcam for meetings', 50, 'team', true),
  ('Nintendo Switch Controllers', '2x Pro controllers for office gaming', 60, 'team', true),
  ('Team Lunch', 'Lunch for the whole team (~$50/person)', 80, 'team', true),
  ('Luxury Coffee Machine', 'Nespresso Vertuo for the office', 100, 'team', true),
  ('Devialet Speaker', 'Phantom Reactor for the office', 150, 'team', true),
  ('Ping Pong Table', 'Pro-grade table for the office', 200, 'team', true),
  ('Karting Activity', 'Go-karting outing for the whole team', 120, 'team', true),
  ('Paintball Activity', 'Paintball day for the whole team', 120, 'team', true);

-- =============================================
-- System settings
-- =============================================

INSERT INTO system_settings (key, value) VALUES
  ('last_daily_reset', '2026-01-01'),
  ('last_yearly_reset', '2025-12-31');
