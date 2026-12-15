CREATE TABLE public.study_progress (
  owner_key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.study_progress TO service_role;
ALTER TABLE public.study_progress ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.study_progress IS 'Private browser-owned study progress; server handlers verify the opaque cookie and hash it before access. No direct browser access.';