-- Phase 6: textbook chapters. Run once in the Supabase SQL Editor, after phase5.sql.

-- A chapter is uploaded straight to Storage, then the server reads each page's text.
alter table documents
  add column status text not null default 'ready' check (status in ('uploading', 'reading', 'ready', 'failed')),
  add column page_count int not null default 0,
  add column empty_pages int not null default 0,  -- pages with no readable text (scanned images)
  add column error text,
  add column uploaded_by uuid references people(id) on delete set null;
create index documents_class_idx on documents (class_id, created_at desc);

-- A lesson can use up to 3 chapters; each question remembers which chapter (and page) it came from.
alter table lessons add column document_ids uuid[] not null default '{}';
alter table questions add column source_doc_id uuid references documents(id) on delete set null;

-- A private bucket for the PDFs. Only the server (secret key) can read or write it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 20971520, array['application/pdf'])
on conflict (id) do nothing;
