import { useEffect } from 'react'

const SITE_NAME = 'Vijaya Godavari Foods'

function setMeta(selector: string, attr: string, value: string) {
  const el = document.querySelector(selector)
  if (el) (el as HTMLElement & Record<string, string>)[attr] = value
}

export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
    document.title = fullTitle

    const url = window.location.origin + window.location.pathname

    setMeta('meta[name="description"]', 'content', description)
    setMeta('link[rel="canonical"]', 'href', url)
    setMeta('meta[property="og:title"]', 'content', fullTitle)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:url"]', 'content', url)
    setMeta('meta[name="twitter:title"]', 'content', fullTitle)
    setMeta('meta[name="twitter:description"]', 'content', description)
  }, [title, description])
}
