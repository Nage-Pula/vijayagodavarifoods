import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'

export interface SiteSettings {
  // Contact
  whatsapp_number: string
  phone1: string
  phone2: string
  email: string
  address: string
  // Social (empty = hidden)
  social_instagram: string
  social_facebook: string
  social_youtube: string
  social_twitter: string
  // Homepage — Hero
  hero_badge: string
  hero_title: string
  hero_subtitle: string
  // Homepage — Story
  story_quote: string
  story_para1: string
  story_para2: string
  // Homepage — Origin
  origin_title: string
  origin_text: string
  origin_location: string
  // About page
  about_para1: string
  about_para2: string
  about_para3: string
  // Business hours
  hours_weekday: string
  hours_weekend: string
  // Homepage — Hero dish image
  hero_dish_image: string
  // Pulasa landing page
  pulasa_price_per_kg: string
  pulasa_available: string
  pulasa_delivery_areas: string
  pulasa_min_order: string
  pulasa_sourcing_town: string
  pulasa_hero_image: string
}

const DEFAULTS: SiteSettings = {
  whatsapp_number: '919676666354',
  phone1: '+91 96766 66354',
  phone2: '+91 99597 66354',
  email: 'vijayagodavarifoods@gmail.com',
  address: 'D.No 4-99, Main Road,\nUbalanka, Konaseema Dist,\nAndhra Pradesh 533344',
  social_instagram: 'https://www.instagram.com/vijayagodavarifoods/',
  social_facebook: 'https://www.facebook.com/vijayagodavarifoods/',
  social_youtube: '',
  social_twitter: '',
  hero_badge: 'PULASA SEASON • JULY – SEPTEMBER',
  hero_title: 'The taste of the Godavari on your plate.',
  hero_subtitle: 'Authentic Andhra recipes, monsoon-caught Pulasa, and family traditions from Ubalanka — delivered fresh to your home.',
  story_quote: '"Pustelu ammina Pulasa thinali"',
  story_para1: 'An old Telugu saying — "even pawn your wedding necklace to taste Pulasa." That\'s how prized this monsoon delicacy is. Found only when the Godavari floods between July and September, the Pulasa (Hilsa) absorbs the river\'s silt and emerges richer, fattier, and unmatched in flavour.',
  story_para2: 'Our family curry is slow-cooked overnight in a clay pot — letting the spices, tamarind, and gingelly oil seep into every flake. The next day, it tastes even better.',
  origin_title: 'Where the Godavari meets the Bay of Bengal',
  origin_text: 'Our kitchen sits in Ubalanka, a small village in the Konaseema district of Andhra Pradesh — where the Godavari delta fans out into a maze of rivers, canals, and coconut groves. This is where Pulasa is caught, cleaned, and cooked by the same families who have done it for generations.',
  origin_location: 'Ubalanka, Konaseema District, Andhra Pradesh',
  about_para1: 'Vijaya Godavari Foods was born from a simple love — the love for authentic Godavari cuisine that our family has been perfecting for generations in the small village of Ubalanka, in the Konaseema district of Andhra Pradesh.',
  about_para2: 'What started as family recipes shared during festivals and gatherings has now become a mission: to deliver the unmistakable taste of the Godavari delta to homes across India. Every dish we prepare carries the same care, the same slow-cooking methods, and the same traditional spices that our grandmothers used.',
  about_para3: 'The Godavari river isn\'t just a water body for us — it\'s our livelihood, our culture, and our identity. The fish that swim in its monsoon floods, the prawns from its estuaries, the crabs from its mudflats — each is a gift that we treat with the respect it deserves.',
  hours_weekday: 'Monday – Saturday: 9:00 AM – 7:00 PM IST',
  hours_weekend: 'Sunday: 10:00 AM – 2:00 PM IST',
  hero_dish_image: '',
  pulasa_price_per_kg: '',
  pulasa_available: 'true',
  pulasa_delivery_areas: 'Hyderabad and across the Godavari belt',
  pulasa_min_order: '500 g minimum order',
  pulasa_sourcing_town: 'Rajamahendravaram and Dowleswaram on the Godavari',
  pulasa_hero_image: '',
}

export function useSettings() {
  const { data, isLoading } = useQuery({
    queryKey: ['site-settings'],
    queryFn: () => apiGet<SiteSettings>('/settings'),
    staleTime: 5 * 60 * 1000,
    placeholderData: DEFAULTS,
  })
  return { settings: data ?? DEFAULTS, isLoading }
}
