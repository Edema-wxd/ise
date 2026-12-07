-- Reordering is recorded in the history like every other change.
--
-- Run with: npm run db:migrate

-- The action list is a check constraint, so allowing 'move' means replacing
-- it. Dropped and re-added rather than altered, which keeps this file safe to
-- re-run: the constraint name is the one Postgres gave the inline check in
-- db/002_content.sql.
alter table content_revisions drop constraint if exists content_revisions_action_check;

alter table content_revisions add constraint content_revisions_action_check check (
  action in ('save', 'publish', 'unpublish', 'revert', 'delete', 'restore', 'move')
);
