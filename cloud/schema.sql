-- Sill cloud tables. Safe to run more than once.

-- One row per signed-in user: their whole planner as JSON, with a revision
-- number so two devices can never overwrite each other's changes by accident.
CREATE TABLE IF NOT EXISTS planners (
  user_id    text PRIMARY KEY,
  revision   integer NOT NULL DEFAULT 0,
  data       jsonb NOT NULL,
  bytes      integer NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Paid licences. Step 11 (checkout) writes rows here; step 10 only reads them.
CREATE TABLE IF NOT EXISTS licences (
  user_id    text PRIMARY KEY,
  status     text NOT NULL CHECK (status IN ('active', 'refunded')),
  order_id   text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Website waitlist. One row per email.
CREATE TABLE IF NOT EXISTS waitlist (
  email      text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
