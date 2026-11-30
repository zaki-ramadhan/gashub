import { Button } from '@components/ui/Button'

export function NotFoundPage({ onBackHome }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-slate-50">
      <h1 className="text-xl font-medium text-zinc-900">Halaman Tidak Ditemukan</h1>
      <p className="mt-2 max-w-md text-base text-zinc-700">
        Alamat halaman yang Anda buka tidak tersedia. Silakan kembali ke halaman utama untuk melanjutkan pencatatan.
      </p>
      <div className="mt-4">
        <Button onClick={onBackHome}>Kembali ke Dasbor</Button>
      </div>
    </main>
  )
}

