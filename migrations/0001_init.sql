-- 0001_init（后端合同迁移）：登录会话、支付订单/授权、全站事件表。
-- google_sessions / pay_orders / licenses 的列名与后端合同一致。

CREATE TABLE IF NOT EXISTS google_sessions (
  session_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_account ON google_sessions(account_id);

CREATE TABLE IF NOT EXISTS pay_orders (
  order_id TEXT PRIMARY KEY,
  account_id TEXT,
  billing_period TEXT,
  status TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS licenses (
  account_id TEXT PRIMARY KEY,
  plan TEXT,
  billing_period TEXT,
  active_until INTEGER
);

-- 全站事件（owner-accounts.md 固定形状）：id 形如 evt_<16hex>，occurred_at 为 ISO 时间。
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  props TEXT,
  occurred_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_occurred_at ON shipsite_events(occurred_at);
