// REUSE-CHECKED: order button -> ui/primitives Button is the look; lib/account/orderContext decides what the press does. This joins the two for places that cannot call the hook themselves (a product that may be missing, a card in a list).

import type { ReactNode } from 'react'
import { Button } from '@/components/ui/primitives'
import type { CatalogItem, Variant } from '@/content/catalog'
import { useOrderButton } from '@/lib/account/orderContext'

/** An Order button for one product. `children` come after the words, e.g. an arrow. */
export function OrderNow({
  item, variant, look = 'primary', className, children,
}: { item: CatalogItem; variant?: Variant; look?: 'primary' | 'glass'; className?: string; children?: ReactNode }) {
  const order = useOrderButton(item, variant)
  return (
    <Button {...order.props} variant={look} className={className}>
      {order.label}
      {children}
    </Button>
  )
}
