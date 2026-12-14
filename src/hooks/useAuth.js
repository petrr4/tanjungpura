import { useCallback, useEffect, useState } from 'react'
import { supabase, supabaseConfigured } from '../lib/supabase.js'

export function useAuth() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null)
      return null
    }

    const { data, error: queryError } = await supabase
      .from('profiles')
      .select('user_id, full_name, email, created_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle()

    if (queryError) throw queryError
    setProfile(data || null)
    return data || null
  }, [])

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      setLoading(false)
      return undefined
    }

    let active = true

    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      const currentSession = data?.session || null
      setSession(currentSession)
      if (currentSession?.user?.id) {
        try {
          await loadProfile(currentSession.user.id)
        } catch (profileError) {
          if (active) setError(profileError.message || 'Profil tidak dapat dimuat.')
        }
      }
      if (active) setLoading(false)
    }).catch((sessionError) => {
      if (active) {
        setError(sessionError.message || 'Sesi pengguna tidak dapat dimuat.')
        setLoading(false)
      }
    })

const { data: authListener } =
  supabase.auth.onAuthStateChange((event, nextSession) => {

    if (!active) return

    setSession(nextSession || null)

    if (!nextSession) {
      setProfile(null)
      setLoading(false)
      return
    }

    // Hindari pemuatan profil kosong secara bersamaan
    // ketika pengguna baru berhasil mendaftar.
    if (event === 'SIGNED_IN') {
      setLoading(false)
      return
    }

    Promise.resolve().then(async () => {
      try {
        await loadProfile(nextSession.user.id)
      } catch (profileError) {
        if (active) {
          setError(
            profileError.message || 'Profil tidak dapat dimuat.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    })
  })

    return () => {
      active = false
      authListener?.subscription?.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(async (name, email) => {
    const fullName = String(name || '').trim().replace(/\s+/g, ' ')
    const normalizedEmail = String(email || '').trim().toLowerCase()

    if (!fullName) throw new Error('Nama lengkap wajib diisi.')
    if (fullName.length > 100) throw new Error('Nama maksimal 100 karakter.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('Masukkan alamat email dengan format yang benar.')
    }
    if (!supabaseConfigured || !supabase) {
      throw new Error('Supabase belum dikonfigurasi. Isi URL dan Publishable Key pada file .env.local, lalu jalankan ulang website.')
    }

    setBusy(true)
    setError('')
    try {
      let currentUser = session?.user || null

      if (!currentUser) {
        const { data: authData, error: authError } = await supabase.auth.signInAnonymously()
        if (authError) throw authError
        currentUser = authData?.user || authData?.session?.user || null
      }

      if (!currentUser?.id) throw new Error('ID pengguna tidak berhasil dibuat. Silakan coba kembali.')

      const { data, error: profileError } = await supabase
        .from('profiles')
        .upsert({
          user_id: currentUser.id,
          full_name: fullName,
          email: normalizedEmail,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
        .select('user_id, full_name, email, created_at, updated_at')
        .single()

      if (profileError) throw profileError
      setProfile(data)
      setError('')
      return data
    } catch (signInError) {
      const message = signInError?.message || 'Login gagal. Periksa konfigurasi Supabase dan koneksi internet.'
      setError(message)
      throw new Error(message)
    } finally {
      setBusy(false)
    }
  }, [session])

  const signOut = useCallback(async () => {
    if (!supabase) return
    setBusy(true)
    setError('')
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) throw signOutError
      setSession(null)
      setProfile(null)
    } catch (signOutError) {
      setError(signOutError.message || 'Tidak dapat mengakhiri sesi.')
      throw signOutError
    } finally {
      setBusy(false)
    }
  }, [])

  const clearError = useCallback(() => setError(''), [])

  return {
    user: session?.user || null,
    session,
    profile,
    loading,
    busy,
    error,
    configured: supabaseConfigured,
    signIn,
    signOut,
    clearError,
    refreshProfile: () => loadProfile(session?.user?.id),
  }
}
