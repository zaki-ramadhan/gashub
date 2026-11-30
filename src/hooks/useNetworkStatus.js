import { useEffect, useRef, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { isOnline } from '@lib/network'
import { queryClient } from '@lib/queryClient'

export function useNetworkStatus() {
  const toast = useToast()
  const [online, setOnline] = useState(() => isOnline())
  const wasOfflineRef = useRef(!isOnline())

  useEffect(() => {
    const handleOffline = () => {
      wasOfflineRef.current = true
      setOnline(false)
      toast.warn('Koneksi internet terputus. Periksa sinyal Anda.', 5000)
    }

    const handleOnline = () => {
      setOnline(true)
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false
        toast.success('Koneksi internet tersambung kembali')
        queryClient.invalidateQueries()
      }
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [toast])

  return online
}

