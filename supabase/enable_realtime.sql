-- Run this AFTER schema.sql has succeeded and the games table exists.
--
-- Kept separate from schema.sql on purpose: the Supabase SQL editor runs a
-- script as one transaction, so if this statement errors it would roll back
-- the table creation along with it. Standalone, a failure here costs nothing.
alter publication supabase_realtime add table public.games;
