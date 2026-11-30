import { useEffect, useRef, useState } from 'react'

export function useListboxNavigation({ itemCount, isOpen, onOpen, onClose, onSelect }) {
  const [activeIndex, setActiveIndex] = useState(-1)
  const itemRefs = useRef([])

  useEffect(() => {
    if (isOpen && activeIndex >= 0 && itemRefs.current[activeIndex]) {
      itemRefs.current[activeIndex].scrollIntoView({ block: 'nearest' })
    }
  }, [isOpen, activeIndex])

  const handleKeyDown = (e, { allowSpace = false } = {}) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isOpen) {
        const initial = onOpen()
        setActiveIndex(typeof initial === 'number' ? initial : itemCount > 0 ? 0 : -1)
        return
      }
      if (itemCount > 0) setActiveIndex((prev) => (prev + 1) % itemCount)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isOpen) {
        const initial = onOpen(true)
        setActiveIndex(typeof initial === 'number' ? initial : itemCount > 0 ? itemCount - 1 : -1)
        return
      }
      if (itemCount > 0) setActiveIndex((prev) => (prev <= 0 ? itemCount - 1 : prev - 1))
    } else if ((e.key === 'Enter' || (allowSpace && e.key === ' ')) && isOpen && activeIndex >= 0) {
      e.preventDefault()
      onSelect(activeIndex)
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault()
      onClose()
      setActiveIndex(-1)
    }
  }

  return { activeIndex, setActiveIndex, itemRefs, handleKeyDown }
}

