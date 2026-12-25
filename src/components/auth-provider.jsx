"use client"

import { createContext, useContext, useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { ensureProfileForUser } from "@/lib/supabase/profile"
import { useAuthStore } from "@/store/auth-store"

// Create a context with default values
const AuthContext = createContext()

const EMPTY_PROFILE = {
  full_name: "",
  profile_image_url: "",
  user_type: "",
}

export function AuthProvider({ children }) {
  const {
    user,
    profile,
    loading,
    error,
    initialized,
    setUser,
    setProfile,
    setLoading,
    setError,
    setInitialized,
    logout,
  } = useAuthStore()

  const supabaseRef = useRef(null)
  if (!supabaseRef.current) {
    supabaseRef.current = createClient()
  }
  const supabase = supabaseRef.current

  useEffect(() => {
    const syncUserProfile = async (authUser) => {
      if (!authUser) {
        setProfile(EMPTY_PROFILE)
        return
      }
      const profileData = await ensureProfileForUser(supabase, authUser)
      if (profileData) {
        setProfile(profileData)
      }
    }

    const fetchSession = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser()
        setUser(userData.user ?? null)
        await syncUserProfile(userData.user ?? null)
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred during authentication")
      } finally {
        setLoading(false)
        setInitialized(true)
      }
    }

    fetchSession()

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const sessionUser = session?.user ?? null
      setUser(sessionUser)
      await syncUserProfile(sessionUser)
      setLoading(false)
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [supabase, setUser, setProfile, setLoading, setError, setInitialized])

  // We still provide the context for backward compatibility
  return <AuthContext.Provider value={useAuthStore()}>{children}</AuthContext.Provider>
}

// Updated useAuth hook that combines context and store
export function useAuth() {
  const contextValue = useContext(AuthContext)
  const storeValue = useAuthStore()

  // If the context has values (meaning we're inside the provider), use those
  // Otherwise fall back to the store directly
  return Object.keys(contextValue).length > 0 ? contextValue : storeValue
}