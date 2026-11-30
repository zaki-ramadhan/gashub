import { useNetworkStatus } from '@hooks/useNetworkStatus'

export function OfflineBanner() {
  const online = useNetworkStatus()

  if (online) return null

  return (
    <div
      role="status"
      aria-live="assertive"
      className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-900"
    >
      Tidak ada koneksi internet. Perubahan belum bisa disimpan sampai sinyal kembali.
    </div>
  )
}

