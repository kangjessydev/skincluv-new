import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, Session } from '@supabase/supabase-js'
import type { Profile, Subscription } from '@/types/database'

const AUTH_STORAGE_KEY = 'skincluv-auth'
const LEGACY_STORAGE_PREFIXES = ['skincluv_read_notifs_', 'skincluv_chat_att_']
const LEGACY_SUPABASE_CACHE_NAME = 'supabase-cache'

export async function clearClientSessionArtifacts(): Promise<void> {
  try {
    useAuthStore.persist.clearStorage()
  } catch {
    // Abaikan jika persist storage tidak tersedia
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const keysToRemove: string[] = []
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i)
        if (
          key &&
          (key === AUTH_STORAGE_KEY ||
            LEGACY_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix)))
        ) {
          keysToRemove.push(key)
        }
      }
      for (const key of keysToRemove) {
        window.localStorage.removeItem(key)
      }
    } catch {
      // Abaikan error akses localStorage pada mode private/terbatas
    }
  }

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      await window.caches.delete(LEGACY_SUPABASE_CACHE_NAME)
    } catch {
      // Abaikan jika Cache Storage API tidak diizinkan
    }
  }
}

interface AuthState {
  user: User | null
  session: Session | null
  profile: Profile | null
  subscription: Subscription | null
  isAdmin: boolean
  userRoles: string[]
  isLoading: boolean
  isInitialized: boolean

  // Actions
  setUser: (user: User | null) => void
  setSession: (session: Session | null) => void
  setProfile: (profile: Profile | null) => void
  setSubscription: (subscription: Subscription | null) => void
  setIsAdmin: (isAdmin: boolean) => void
  setUserRoles: (roles: string[]) => void
  setLoading: (isLoading: boolean) => void
  setInitialized: (initialized: boolean) => void
  reset: () => void
}

const initialState = {
  user: null,
  session: null,
  profile: null,
  subscription: null,
  isAdmin: false,
  userRoles: [] as string[],
  isLoading: true,
  isInitialized: false,
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...initialState,

      setUser: (user) => set({ user }),
      setSession: (session) => set({ session }),
      setProfile: (profile) => set({ profile }),
      setSubscription: (subscription) => set({ subscription }),
      setIsAdmin: (isAdmin) => set({ isAdmin }),
      setUserRoles: (userRoles) => set({ userRoles }),
      setLoading: (isLoading) => set({ isLoading }),
      setInitialized: (isInitialized) => set({ isInitialized }),
      reset: () => {
        set({ ...initialState, userRoles: [], isLoading: false, isInitialized: true })
        queueMicrotask(() => {
          try {
            useAuthStore.persist.clearStorage()
          } catch {
            // Abaikan error saat persist storage dihapus
          }
        })
      },
    }),
    {
      name: AUTH_STORAGE_KEY,
      // Only persist non-sensitive metadata for UU PDP data minimization
      partialize: (state) => ({
        profile: state.profile,
        subscription: state.subscription,
      }),
    }
  )
)
