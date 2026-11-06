-- SmartHomeLatvija: clients, their remote-access connections, support tickets and leads.

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  site TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'lv',
  invite_code TEXT UNIQUE,
  invite_expires_at INTEGER,
  session_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE connections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  hostname TEXT NOT NULL,
  service TEXT NOT NULL,
  tunnel_id TEXT NOT NULL,
  dns_record_id TEXT,
  state TEXT NOT NULL DEFAULT 'active',          -- active | revoked
  last_status TEXT,                               -- online | degraded | offline | pending
  last_status_at INTEGER,
  token_issued_at INTEGER NOT NULL,
  token_rotations INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE UNIQUE INDEX connections_active_name ON connections(name) WHERE state = 'active';
CREATE INDEX connections_user ON connections(user_id);

CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  connection_id INTEGER,
  user_id INTEGER,
  actor TEXT NOT NULL,                            -- client | admin | system
  type TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX events_connection ON events(connection_id, created_at);

CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  connection_id INTEGER REFERENCES connections(id),
  status TEXT NOT NULL DEFAULT 'open',            -- open | closed
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX tickets_user ON tickets(user_id);

CREATE TABLE ticket_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  author TEXT NOT NULL,                           -- client | admin
  body TEXT NOT NULL,
  diagnostics TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX ticket_messages_ticket ON ticket_messages(ticket_id);

CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'lv',
  status TEXT NOT NULL DEFAULT 'new',             -- new | done
  created_at INTEGER NOT NULL
);

CREATE TABLE rate_limits (
  key TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX rate_limits_key ON rate_limits(key, created_at);

-- Used only when DEMO_MODE = "true" (simulated Cloudflare API).
CREATE TABLE demo_tunnels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  secret TEXT NOT NULL,
  config TEXT,
  created_at INTEGER NOT NULL,
  connected_at INTEGER,
  disconnected_at INTEGER,
  deleted INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE demo_dns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  proxied INTEGER NOT NULL DEFAULT 1,
  comment TEXT NOT NULL DEFAULT ''
);
