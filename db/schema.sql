-- NodeMind — PostgreSQL schema (production mode; demo runs seeded in-browser)
-- Apply: psql "$DATABASE_URL" -f db/schema.sql && psql "$DATABASE_URL" -f db/seed.sql

create extension if not exists pgcrypto;

create table if not exists users (
  id          uuid primary key default gen_random_uuid(),
  email       text unique not null,
  display_name text not null default '',
  created_at  timestamptz not null default now()
);

create table if not exists flows (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references users(id) on delete cascade,
  name        text not null,
  description text not null default '',
  sample_input text not null default '',
  revision    int  not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists nodes (
  id       uuid primary key default gen_random_uuid(),
  flow_id  uuid not null references flows(id) on delete cascade,
  kind     text not null check (kind in
             ('input','prompt','llm','retriever','websearch','calculator','transform','condition','output')),
  title    text not null,
  x        double precision not null default 0,
  y        double precision not null default 0,
  config   jsonb not null default '{}'::jsonb,
  unique (flow_id, title)
);

create table if not exists edges (
  id        uuid primary key default gen_random_uuid(),
  flow_id   uuid not null references flows(id) on delete cascade,
  from_node uuid not null references nodes(id) on delete cascade,
  to_node   uuid not null references nodes(id) on delete cascade,
  from_port text not null default 'out' check (from_port in ('out','true','false')),
  unique (flow_id, from_node, to_node, from_port),
  check (from_node <> to_node)
);

create table if not exists runs (
  id          uuid primary key default gen_random_uuid(),
  flow_id     uuid not null references flows(id) on delete cascade,
  status      text not null default 'running' check (status in ('running','done','error','stopped')),
  input_text  text not null default '',
  provider    text not null default 'demo',       -- demo | groq | gemini | openai | anthropic
  total_ms    int,
  total_tokens int,
  started_at  timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists run_steps (
  id        uuid primary key default gen_random_uuid(),
  run_id    uuid not null references runs(id) on delete cascade,
  node_id   uuid references nodes(id) on delete set null,
  node_title text not null,
  state     text not null check (state in ('done','error','skipped')),
  output    text not null default '',
  ms        int,
  tokens    int,
  created_at timestamptz not null default now()
);

-- Retriever corpora (swap TF-IDF for pgvector embeddings in production)
create table if not exists corpus_docs (
  id        uuid primary key default gen_random_uuid(),
  corpus    text not null,
  title     text not null,
  body      text not null,
  source    text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_flows_owner   on flows(owner_id);
create index if not exists idx_nodes_flow    on nodes(flow_id);
create index if not exists idx_edges_flow    on edges(flow_id);
create index if not exists idx_runs_flow     on runs(flow_id, started_at desc);
create index if not exists idx_steps_run     on run_steps(run_id);
create index if not exists idx_corpus_name   on corpus_docs(corpus);
