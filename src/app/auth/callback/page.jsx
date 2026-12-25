"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { ensureProfileForUser } from "@/lib/supabase/profile"
import { useAuthStore } from "@/store/auth-store"

export default function AuthCallbackPage() {
  const router = useRouter()
  const supabaseRef = useRef(null)
  if (!supabaseRef.current) {
    supabaseRef.current = createClient()
  }
  const supabase = supabaseRef.current
  const handledRef = useRef(false)
  const { setUser, setProfile } = useAuthStore()

  useEffect(() => {
    if (handledRef.current) return
    handledRef.current = true

    const finalizeUser = async (user) => {
      if (!user) return
      setUser(user)
      const profile = await ensureProfileForUser(supabase, user)
      if (profile) setProfile(profile)
    }

    const handleAuthCallback = async () => {
      try {
        const { hash, searchParams } = new URL(window.location.href)
        const next = searchParams.get("next") || "/dashboard"
        const hashParams = hash ? new URLSearchParams(hash.replace(/^#/, "")) : null

        const authError =
          searchParams.get("error_description") ||
          searchParams.get("error") ||
          hashParams?.get("error_description") ||
          hashParams?.get("error")

        if (authError) {
          throw new Error(authError)
        }

        // Email invite or magic link implicit flow (#access_token=...)
        if (hashParams) {
          const access_token = hashParams.get("access_token")
          const refresh_token = hashParams.get("refresh_token")

          if (access_token && refresh_token) {
            const { data, error } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            })
            if (error) throw error

            await finalizeUser(data.session?.user ?? data.user)
            router.refresh()
            return router.push(next)
          }
        }

        // Email OTP / magic link token_hash flow (?token_hash=...&type=...)
        const token_hash = searchParams.get("token_hash")
        const type = searchParams.get("type")
        if (token_hash && type) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash,
            type,
          })
          if (error) throw error

          await finalizeUser(data.session?.user ?? data.user)
          router.refresh()
          return router.push(next)
        }

        // OAuth / PKCE flow (?code=...)
        const code = searchParams.get("code")
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) {
            // detectSessionInUrl may have already exchanged the code
            const { data: existing } = await supabase.auth.getUser()
            if (!existing?.user) throw error
            await finalizeUser(existing.user)
          } else {
            await finalizeUser(data.session?.user ?? data.user)
          }

          router.refresh()
          return router.push(next)
        }

        // Fallback if session was already established by detectSessionInUrl
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          await finalizeUser(user)
          router.refresh()
          return router.push(next)
        }

        throw new Error("No authentication tokens found in URL")
      } catch (error) {
        console.error("Authentication error:", error)
        router.push(`/auth/error?message=${encodeURIComponent(error.message)}`)
      }
    }

    handleAuthCallback()
  }, [router, supabase, setUser, setProfile])

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-semibold mb-4">Completing sign in...</h2>
        <p className="text-muted-foreground">You will be redirected automatically.</p>
      </div>
    </div>
  )
}
