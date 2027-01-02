// REUSE-CHECKED: order button -> ui/primitives Button is the look; lib/account/orderContext decides what the press does. This joins the two for places that cannot call the hook themselves (a product that may be missing, a card in a list).

import type { ReactNode } from 'react'
import { Button } from '@/components/ui/primitives'
import type { CatalogItem, Variant } from '@/content/catalog'
import { useOrderButton } from '@/lib/account/orderContext'

/**
 * One line under an Order button: what happens with the money.
 * The same words as the order window, so nobody is surprised there.
 * Shows nothing while the button still opens WhatsApp.
 */
export function PayNote({ item, variant, className = '' }: { item: CatalogItem; variant?: Variant; className?: string }) {
  const order = useOrderButton(item, variant)
  if (!order.saved) return null
  return <p className={`text-chalk/65 text-[13px] leading-relaxed ${className}`}>No payment now. We confirm your order on WhatsApp and then tell you how to pay.</p>
}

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
