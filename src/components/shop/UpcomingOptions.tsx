// REUSE-CHECKED: options|choices|add-ons -> the real version buttons are in pages/Product.tsx; these grey ones are shared by the product pages and the kit pages.

import { Upcoming } from '@/components/ui/Upcoming'
import type { CategoryId } from '@/content/catalog'
import { upcomingOptions } from '@/content/upcoming'

/** Choices we do not offer yet, under the real ones. */
export function UpcomingOptions({ category }: { category: CategoryId }) {
  const options = upcomingOptions[category]
  if (!options) return null
  return (
    <div className="mt-5">
      <p className="text-chalk/60 text-[13px]">{options.label}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {options.names.map((name) => (
          <li key={name}>
            <Upcoming className="rounded-xl px-3 py-1.5 text-[13px] font-semibold">{name}</Upcoming>
          </li>
        ))}
      </ul>
    </div>
  )
}
