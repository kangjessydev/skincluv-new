import { useEffect, useCallback, useRef } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { hasPendingAgeGateConsent, recordServerAgeVerification } from '@/utils/ageGate'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import type { Subscription } from '@/types/database'

const ADMIN_ROLE_SET = new Set(['admin', 'super_admin', 'tech_lead', 'business_lead'])

/**
 * Initializes Supabase Auth listener and hydrates the global auth store.
 * Fetches profile, active subscription, and RBAC roles on sign-in.
 * Resets store on sign-out.
 *
 * Must be mounted once at the app root.
 */
export function useAuthInit() {
  const {
    setUser,
    setSession,
    setProfile,
    setSubscription,
    setIsAdmin,
    setUserRoles,
    setLoading,
    setInitialized,
    reset,
  } = useAuthStore()

  const hydratedUserIdRef = useRef<string | null>(null)
  const hydrationSeqRef = useRef(0)

  const hydrateUserData = useCallback(
    async (userObj: User, options?: { silent?: boolean }) => {
      const reqSeq = ++hydrationSeqRef.current
      if (!options?.silent) {
        setLoading(true)
      }

      const userId = userObj.id
      const nowIso = new Date().toISOString()

      try {
        // Fetch all user data in parallel dengan ketahanan parsial (Promise.allSettled)
        const [profileRes, subRes, roleRes] = await Promise.allSettled([
          supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
          supabase
            .from('subscriptions')
            .select('*, subscription_tiers(slug, name)')
            .eq('user_id', userId)
            .eq('status', 'active')
            .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase.from('user_roles').select('role').eq('user_id', userId),
        ])

        if (hydrationSeqRef.current !== reqSeq) return

        if (profileRes.status === 'fulfilled' && !profileRes.value.error) {
          let profileData = profileRes.value.data
          const metaName =
            userObj.user_metadata?.full_name ||
            userObj.email?.split('@')[0] ||
            'Pengguna Skincluv'

          if (!profileData) {
            const { data: newProf, error: upsertErr } = await supabase
              .from('profiles')
              .upsert({ id: userId, full_name: metaName })
              .select()
              .maybeSingle()
            if (upsertErr) {
              console.warn('[useAuthInit] Failed self-healing profile upsert:', upsertErr)
            }
            profileData = newProf
          } else if (!profileData.full_name && metaName) {
            const { data: updatedProf } = await supabase
              .from('profiles')
              .update({ full_name: metaName })
              .eq('id', userId)
              .select()
              .maybeSingle()
            profileData = updatedProf
          }

          if (profileData && !profileData.age_verified_at && hasPendingAgeGateConsent()) {
            const { verifiedAt } = await recordServerAgeVerification(supabase)
            if (verifiedAt) {
              profileData = { ...profileData, age_verified_at: verifiedAt }
            }
          }

          if (hydrationSeqRef.current !== reqSeq) return
          setProfile(profileData ?? null)
        }

        if (subRes.status === 'fulfilled' && !subRes.value.error) {
          setSubscription((subRes.value.data as unknown as Subscription) ?? null)
        }

        if (roleRes.status === 'fulfilled') {
          if (roleRes.value.error) {
            console.error('[useAuthInit] Gagal mengambil role pengguna:', roleRes.value.error)
          } else {
            const assignedRoles: string[] = (roleRes.value.data || []).map((r) => r.role)
            const hasAdminRole = assignedRoles.some((r) => ADMIN_ROLE_SET.has(r))
            setUserRoles(assignedRoles)
            setIsAdmin(hasAdminRole)
          }
        }

        hydratedUserIdRef.current = userId
      } catch (err) {
        console.error('[useAuthInit] hydrateUserData error:', err)
      } finally {
        if (hydrationSeqRef.current === reqSeq) {
          setLoading(false)
          setInitialized(true)
        }
      }
    },
    [setLoading, setProfile, setSubscription, setIsAdmin, setUserRoles, setInitialized]
  )

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      setUser(session?.user ?? null)

      if (!session?.user) {
        hydrationSeqRef.current += 1
        hydratedUserIdRef.current = null

        if (event === 'SIGNED_OUT') {
          reset()
          void clearClientSessionArtifacts()
        } else {
          setLoading(false)
          setInitialized(true)
        }
        return
      }

      const alreadyHydratedSameUser = hydratedUserIdRef.current === session.user.id
      const isSilentRefresh = event === 'TOKEN_REFRESHED' || alreadyHydratedSameUser

      void hydrateUserData(session.user, {
        silent: isSilentRefresh,
      })
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [setSession, setUser, hydrateUserData, reset, setLoading, setInitialized])
}
