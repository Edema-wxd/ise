-- Working the inbox from the studio: where each inquiry stands, and the
-- studio's own notes on it.
--
-- Run with: npm run db:migrate

-- 'new' until someone in the studio has read it. Existing rows start as new,
-- which is what they are: nothing has recorded them as read.
alter table inquiries add column if not exists status text not null default 'new'
  check (status in ('new', 'read', 'replied', 'archived'));

-- Internal only. Never shown to the person who wrote in.
alter table inquiries add column if not exists notes text not null default ''
  check (length(notes) <= 4000);

-- When the studio last changed the status or the notes.
alter table inquiries add column if not exists updated_at timestamptz;

-- The inbox lists by status, newest first, and the studio nav counts new ones.
create index if not exists inquiries_status_created_at_idx
  on inquiries (status, created_at desc);
