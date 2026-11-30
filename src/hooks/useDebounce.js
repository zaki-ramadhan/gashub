import { useEffect, useState } from 'react'

export function useDebounce(value, delayMs = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value)
  const isDebouncing = value !== debouncedValue

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delayMs)

    return () => clearTimeout(timer)
  }, [value, delayMs])

  return { debouncedValue, isDebouncing }
}

