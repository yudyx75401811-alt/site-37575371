-- 0002：联系留言表（owner-accounts.md 固定收件箱形状：id/path/payload/created_at）。
-- 后端合同的 0001 不建平台固定表，这里单独补上，供 /api/_site/contact 写入。

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
