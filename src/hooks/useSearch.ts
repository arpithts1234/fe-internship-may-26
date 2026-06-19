import { useState, useEffect, useRef } from 'react'
import type { Item } from '../types'
import { searchItems } from '../services/mockApi'

export interface UseSearchReturn {
  query: string
  setQuery: (q: string) => void
  results: Item[]
  isLoading: boolean
  error: string | null
}

export function useSearch(): UseSearchReturn {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Incremented on every new search kick-off; stale responses are discarded
  // by comparing the captured ID against the ref at resolve time.
  const requestIdRef = useRef(0)

  useEffect(() => {
    // 1. Debounce: schedule the search after 300 ms of silence
    const timerId = setTimeout(async () => {
      // 2. Capture this request's ID before going async
      const currentId = ++requestIdRef.current

      setIsLoading(true)
      setError(null)

      try {
        const data = await searchItems(query)

        // 3. Stale-response guard: drop the result if a newer request exists
        if (currentId !== requestIdRef.current) return

        setResults(data)
      } catch (err) {
        if (currentId !== requestIdRef.current) return

        setError(err instanceof Error ? err.message : 'Something went wrong')
      } finally {
        // Only clear loading for the request that is still "current"
        if (currentId === requestIdRef.current) {
          setIsLoading(false)
        }
      }
    }, 300)

    // 4. Cleanup: cancel the pending timer on every re-render and on unmount
    return () => clearTimeout(timerId)
  }, [query])

  return { query, setQuery, results, isLoading, error }
}
