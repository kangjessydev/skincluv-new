import { useEffect, useCallback, useRef } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { ENABLE_MISSIONS } from '@/config/featureFlags'
import { hasPendingAgeGateConsent, recordServerAgeVerification } from '@/utils/ageGate'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { setDynamicCreditCosts } from '@/utils/subscriptionHelpers'
import type { SkinProfile, Subscription } from '@/types/database'

const ADMIN_ROLE_SET = new Set(['admin', 'super_admin', 'tech_lead', 'business_lead'])

/**
 * Initializes Supabase Auth listener and hydrates the global auth store.
 * Fetches profile, active skin profile, coin balance, and subscription
 * on sign-in. Resets store on sign-out.
 *
 * Must be mounted once at the app root.
 */
export function useAuthInit() {
  const {
    setUser,
    setSession,
    setProfile,
    setActiveSkinProfile,
    setCoinBalance,
    setSubscription,
    setIsAdmin,
    setUserRoles,
    setLoading,
    setInitialized,
    reset,
  } = useAuthStore()

  const hydratedUserIdRef = useRef<string | null>(null)
  const hydrationSeqRef = useRef(0)
  const dailyLoginTrackedUserRef = useRef<string | null>(null)

  const hydrateUserData = useCallback(
    async (userObj: User, options?: { silent?: boolean; trackLogin?: boolean }) => {
      const reqSeq = ++hydrationSeqRef.current
      if (!options?.silent) {
        setLoading(true)
      }

      const userId = userObj.id
      const nowIso = new Date().toISOString()

      try {
        // Fetch all user data in parallel dengan ketahanan parsial (Promise.allSettled)
        const [profileRes, skinProfileRes, coinRes, subRes, roleRes, featuresRes] =
          await Promise.allSettled([
            supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
            supabase
              .from('skin_profiles')
              .select('*')
              .eq('user_id', userId)
              .eq('is_active', true)
              .maybeSingle(),
            supabase.from('coin_balances').select('*').eq('user_id', userId).maybeSingle(),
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
            supabase.from('ai_features').select('slug, credit_cost'),
          ])

        if (hydrationSeqRef.current !== reqSeq) return

        if (featuresRes.status === 'fulfilled' && featuresRes.value.data) {
          const costMap: Record<string, number> = {}
          for (const f of featuresRes.value.data) {
            if (typeof f.credit_cost === 'number') {
              costMap[f.slug] = f.credit_cost
            }
          }
          setDynamicCreditCosts(costMap)
        }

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

        if (skinProfileRes.status === 'fulfilled' && !skinProfileRes.value.error) {
          setActiveSkinProfile((skinProfileRes.value.data as unknown as SkinProfile) ?? null)
        }

        if (coinRes.status === 'fulfilled' && !coinRes.value.error) {
          setCoinBalance(
            coinRes.value.data ?? {
              id: userId,
              user_id: userId,
              balance: 0,
              updated_at: new Date().toISOString(),
            }
          )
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

        // Track daily login & streak hanya saat ENABLE_MISSIONS aktif
        if (ENABLE_MISSIONS && options?.trackLogin && dailyLoginTrackedUserRef.current !== userId) {
          dailyLoginTrackedUserRef.current = userId
          void supabase.rpc('track_daily_login').then(null, (err: unknown) => {
            console.warn('[useAuthInit] Failed to track daily login:', err)
          })
        }
      } catch (err) {
        console.error('[useAuthInit] hydrateUserData error:', err)
      } finally {
        if (hydrationSeqRef.current === reqSeq) {
          setLoading(false)
          setInitialized(true)
        }
      }
    },
    [
      setLoading,
      setProfile,
      setActiveSkinProfile,
      setCoinBalance,
      setSubscription,
      setIsAdmin,
      setUserRoles,
      setInitialized,
    ]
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
        dailyLoginTrackedUserRef.current = null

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
      const shouldTrackLogin =
        event !== 'TOKEN_REFRESHED' && dailyLoginTrackedUserRef.current !== session.user.id

      void hydrateUserData(session.user, {
        silent: isSilentRefresh,
        trackLogin: shouldTrackLogin,
      })
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [setSession, setUser, hydrateUserData, reset, setLoading, setInitialized])
}
