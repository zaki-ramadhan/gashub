import { useEffect } from 'react'

export function useClickOutside(ref, isOpen, onClose) {
  useEffect(() => {
    if (!isOpen) return undefined
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [ref, isOpen, onClose])
}

