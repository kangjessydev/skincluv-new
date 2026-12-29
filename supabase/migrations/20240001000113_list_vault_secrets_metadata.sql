-- ==============================================================================
-- Migration 113: Read-Only Vault Secrets Metadata RPC (Service Role Only)
-- Purpose: Expose ONLY non-secret metadata (name, description, created_at,
--          updated_at) from vault.secrets so Admin Console can list saved API
--          keys without ever decrypting or returning secret values.
-- Safety : Purely additive (0 changes to migrations 001-112).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.list_vault_secrets_metadata()
RETURNS TABLE (
  name        text,
  description text,
  created_at  timestamptz,
  updated_at  timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, vault, pg_temp
AS $$
DECLARE
  v_is_service_role boolean := (
    COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    OR COALESCE(current_setting('role', true), '') = 'service_role'
    OR COALESCE(auth.role(), '') = 'service_role'
  );
BEGIN
  IF NOT v_is_service_role THEN
    RAISE EXCEPTION 'Unauthorized: only service_role can list vault secret metadata'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    s.name,
    COALESCE(s.description, '')::text AS description,
    s.created_at,
    s.updated_at
  FROM vault.secrets s
  WHERE s.name IS NOT NULL
  ORDER BY s.updated_at DESC NULLS LAST, s.name ASC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.list_vault_secrets_metadata() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.list_vault_secrets_metadata() FROM anon;
REVOKE EXECUTE ON FUNCTION public.list_vault_secrets_metadata() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.list_vault_secrets_metadata() TO service_role;
