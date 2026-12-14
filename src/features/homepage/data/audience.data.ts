import creators from '../../../assets/images/homepage/creators.webp'
import influencers from '../../../assets/images/homepage/influencers.webp'
import brands from '../../../assets/images/homepage/brands.webp'
import influencerManagers from '../../../assets/images/homepage/influencer-managers.webp'
import brandManagers from '../../../assets/images/homepage/brand-managers.webp'
import companiesIndividuals from '../../../assets/images/homepage/companies-individuals.webp'
import type { PublicRole } from '../../../constants/roles'

export type Audience = { title: string; description: string; image: string; role?: PublicRole }

export const audiences: Audience[] = [
  { title: 'Creators', description: 'Find people who can help bring your next idea to life.', image: creators, role: 'INFLUENCER' },
  { title: 'Influencers', description: 'Meet brands that fit your content and the audience you’ve built.', image: influencers, role: 'INFLUENCER' },
  { title: 'Brands', description: 'Discover creative partners who understand your products and audience.', image: brands, role: 'BRAND' },
  { title: 'Influencer Managers', description: 'Find opportunities that fit the talent you represent.', image: influencerManagers, role: 'INFLUENCER_MANAGER' },
  { title: 'Brand Managers', description: 'Find the right creators for each campaign brief.', image: brandManagers, role: 'BRAND_MANAGER' },
  { title: 'Companies & Individuals', description: 'Find collaborators for a single project or a long-term partnership.', image: companiesIndividuals },
]
