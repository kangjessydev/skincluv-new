-- ==============================================================================
-- Migration 103: Batch D-1 Contact CS Inbox Schema, Rate-Limit Indexes & RBAC
-- Routes public contact submissions strictly through `submit-contact` Edge
-- Function (server-side Turnstile siteverify + email rate limit), while opening
-- CS Inbox read/status updates strictly to CRM staff (`has_users_crm_role`).
-- ==============================================================================

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created
  ON public.contact_messages (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_messages_email_created
  ON public.contact_messages (lower(email), created_at DESC);

-- Close direct PostgREST anonymous inserts so bots cannot bypass Turnstile siteverify
DROP POLICY IF EXISTS "contact_messages_public_insert" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_messages_admin_all" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_messages_crm_select" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_messages_crm_update" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_messages_super_delete" ON public.contact_messages;

CREATE POLICY "contact_messages_crm_select" ON public.contact_messages
  FOR SELECT TO authenticated
  USING (public.has_users_crm_role());

CREATE POLICY "contact_messages_crm_update" ON public.contact_messages
  FOR UPDATE TO authenticated
  USING (public.has_users_crm_role())
  WITH CHECK (public.has_users_crm_role());

CREATE POLICY "contact_messages_super_delete" ON public.contact_messages
  FOR DELETE TO authenticated
  USING (public.is_super_admin());
