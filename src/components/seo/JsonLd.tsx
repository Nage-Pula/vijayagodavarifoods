import { useEffect, useRef } from 'react'

export function JsonLd({ schema, id }: { schema: object; id: string }) {
  const scriptRef = useRef<HTMLScriptElement | null>(null)

  useEffect(() => {
    const existing = document.getElementById(`jsonld-${id}`)
    if (existing) existing.remove()

    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = `jsonld-${id}`
    script.textContent = JSON.stringify(schema)
    document.head.appendChild(script)
    scriptRef.current = script

    return () => {
      scriptRef.current?.remove()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return null
}
