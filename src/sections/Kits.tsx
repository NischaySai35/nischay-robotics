// REUSE-CHECKED: home kits|pricing band -> KitCards and CompareTable already exist for the shop; this only puts them on the home page.

import { CompareTable, KitCards } from '@/components/shop/KitParts'
import { Section, SectionHeading } from '@/components/ui/primitives'

/** The three kits, straight under the opening screen. */
export function Kits() {
  return (
    <Section id="kits" className="!pt-10 md:!pt-14">
      <SectionHeading
        kicker="Kits in one box"
        title={
          <>
            Pick your <span className="text-gold-grad">kit</span>.
          </>
        }
        lead="Every kit has a Master Box, modules, tool tips and a manual. You join the parts by hand and control the robot from the free app."
      />
      <div className="mt-10 space-y-10">
        <KitCards />
        <CompareTable />
      </div>
    </Section>
  )
}
