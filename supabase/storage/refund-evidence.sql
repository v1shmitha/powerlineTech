-- Private storage bucket for refund evidence photos.
--
-- Run once in the Supabase SQL Editor. Safe to re-run.
--
-- The bucket is PRIVATE: photos can show customers' homes, address labels and
-- device serial numbers. Nothing here grants public or customer access; the app
-- uploads and reads with the service-role key on the server only, and admins
-- view photos through short-lived signed links.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'refund-evidence',
  'refund-evidence',
  false,
  2097152, -- 2 MB per file (photos are shrunk in the browser before upload)
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
