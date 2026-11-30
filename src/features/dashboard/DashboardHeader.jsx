import { useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { Button } from '@components/ui/Button'
import { signOutUser } from '@services/authService'
import { Logout2Icon } from '@solar-icons/react/linear/logout-2'

export function DashboardHeader() {
  const toast = useToast()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOutUser()
      toast.success('Berhasil keluar')
    } catch (err) {
      toast.error(err.message || 'Gagal keluar dari akun.')
      setSigningOut(false)
    }
  }

  return (
    <header className="relative overflow-hidden border-b border-zinc-200 bg-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-3/4 sm:w-2/3"
        style={{ clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0% 100%)' }}
      >
        <div
          className="h-full w-full bg-cover bg-center opacity-30 grayscale"
          style={{ backgroundImage: "url('/images/header-bg.webp')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/75 via-45% to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src="/icons/icon-192.png"
            alt="Logo GasHub"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div>
            <h1 className="text-lg font-medium text-zinc-900">GasHub</h1>
            <p className="text-base text-zinc-700">Catatan Stok, Pelanggan, dan Uang Usaha Gas</p>
          </div>
        </div>
        <Button variant="danger" onClick={handleSignOut} loading={signingOut}>
          <span>Keluar</span>
          <Logout2Icon size={18} className="rotate-180" />
        </Button>
      </div>
    </header>
  )
}
