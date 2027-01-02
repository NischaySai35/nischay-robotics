// REUSE-CHECKED: provider|order window -> WaitlistProvider does the same job for the waitlist window; this one holds the order window and loads it only when an Order button is pressed.

import { Part } from '@/components/ui/Part'
import { lazy, Suspense, useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import type { CatalogItem, Variant } from '@/content/catalog'
import { OrderContext } from '@/lib/account/orderContext'
import type { OpenOrder } from '@/lib/account/orderContext'

const OrderDialog = lazy(() => import('@/components/account/OrderDialog'))

export function OrderProvider({ children }: { children: ReactNode }) {
  const [asked, setAsked] = useState<{ item: CatalogItem; variant?: Variant } | null>(null)
  const open = useCallback<OpenOrder>((item, variant) => setAsked({ item, variant }), [])
  const close = useCallback(() => setAsked(null), [])

  return (
    <OrderContext.Provider value={open}>
      {children}
      {asked && (
        <Part onFail={close}>
          <Suspense fallback={null}>
            <OrderDialog item={asked.item} variant={asked.variant} onClose={close} />
          </Suspense>
        </Part>
      )}
    </OrderContext.Provider>
  )
}
