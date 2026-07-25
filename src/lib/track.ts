import { apiPost } from './api'

export interface TrackUser {
  id?: string
  name?: string
  email?: string
  phone?: string
}

function readGeo() {
  try {
    const raw = sessionStorage.getItem('vgf_geo')
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

export function trackClick(
  type: string,
  page: string,
  label?: string,
  user?: TrackUser | null,
) {
  apiPost('/track', {
    click_type: type,
    source_page: page,
    event_label: label ?? null,
    referrer: document.referrer,
    user_id: user?.id ?? null,
    user_name: user?.name ?? null,
    user_email: user?.email ?? null,
    user_phone: user?.phone ?? null,
    geo: readGeo(),
  }).catch(() => {})
}
