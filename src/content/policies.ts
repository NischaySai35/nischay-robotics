// REUSE-CHECKED: policy|terms|privacy|refund|shipping -> only productSection.shippingNote in site.ts (one sentence); no policy pages existed.

/* ============================================================================
   Store policies — shipping, returns, privacy, terms, seller details.

   Google Merchant Center will not list products from a site without clear
   shipping and return policies and contact details, and India's Consumer
   Protection (E-Commerce) Rules 2020 require seller details, a grievance
   contact and a return policy. Numbers come from `store` in catalog.ts, so
   the pages, product pages and Google data always agree.

   ⚠ Read every page before you sell anything and change what isn't true for
   you.
   ========================================================================= */

import { shopDeliveryLine, store } from './catalog.ts'
import { kits, rupees } from './prices.ts'
import { contact, founder } from './site.ts'
import { ACCOUNTS_LIVE, ORDER_MAIL_LIVE, PRINT_ORDERS_LIVE } from './switches.ts'

export const seller = {
  name: 'Nischay Robotics',
  owner: founder.name,
  // Full postal address — required by the e-commerce rules, and where returns go.
  address: 'No. 16/4, 2nd Main Road, Marenahalli, Vijayanagar, Bengaluru, Karnataka 560040, India',
  email: contact.support,
  phone: contact.phone,
}

export type Policy = {
  id: 'shipping' | 'returns' | 'warranty' | 'safety' | 'privacy' | 'terms' | 'app' | 'seller'
  title: string
  summary: string
  sections: readonly { heading: string; body: readonly string[] }[]
}

const s = store.shipping
const r = store.returns

export const policies: readonly Policy[] = [
  {
    id: 'shipping',
    title: 'Shipping policy',
    summary: `${shopDeliveryLine}. Free over ${rupees(s.freeAbove)}. ${kits.mega.name} is made to order.`,
    sections: [
      {
        heading: 'Where we ship',
        body: ['We ship to every state and union territory in India. We do not ship outside India.'],
      },
      {
        heading: 'Cost',
        body: [
          `Free shipping on orders of ${rupees(s.freeAbove)} or more. Below that, a flat ${rupees(s.fee)} per order.`,
          'The shipping cost is shown before you pay. Product prices already include all taxes.',
        ],
      },
      {
        heading: 'How long it takes',
        body: [
          `Orders are delivered in ${s.deliveryDays.join('–')} days. That includes building, testing and packing your order, and the courier from Bengaluru.`,
          `SO-101 arms, DIY kits and printed parts are on backorder. They are delivered within ${s.backorder.days} days.`,
          `The ST3215 servo is also on backorder, within ${s.backorder.days} days, except the 12V strong version.`,
          `${kits.mega.name} is made to order, without a fixed time. We confirm the delivery date on WhatsApp.`,
          'You get the tracking number by email or WhatsApp as soon as it ships.',
        ],
      },
      {
        heading: 'Pre-orders',
        body: [
          'Products marked "Pre-order · waitlist" (the self-reconfiguring R&D line) are not charged or shipped yet. Joining the waitlist only reserves your place; you are asked to pay when your unit is ready.',
        ],
      },
      {
        heading: 'Damaged in transit',
        body: [
          'If the parcel arrives damaged, take a photo before opening it fully and contact us within 48 hours. We will replace or refund it at no cost to you.',
        ],
      },
    ],
  },
  {
    id: 'returns',
    title: 'Returns & refunds',
    summary: 'No returns for a change of mind. Damaged, faulty or wrong items are repaired, replaced or refunded free.',
    sections: [
      {
        heading: 'No returns for a change of mind',
        body: [
          'We do not take an item back because you changed your mind or no longer need it. Please read the product page and ask us anything before you order.',
          'You can still cancel before your order ships: see Cancelling an order below.',
        ],
      },
      {
        heading: 'Damaged, faulty or wrong items',
        body: [
          `If an item arrives damaged, does not work, or is not what you ordered or not as described, tell us within ${r.reportDays} days of delivery. Send your order details and a photo or short video to ${contact.support} or WhatsApp ${contact.phone}.`,
          'We repair or replace it free. If we cannot do that, we refund you in full, including the shipping you paid.',
          'If the item has to come back to us, we pay the courier both ways. Message us before sending anything so we can give you the address.',
          'This does not cover damage after delivery: items that were soldered, modified, dropped, or damaged by wrong voltage or wiring.',
        ],
      },
      {
        heading: 'Late delivery',
        body: [
          'If your order has not reached you by the delivery time we gave you, you can cancel it for a full refund instead of waiting.',
          'This does not apply when the delay is outside our control, such as floods, strikes or a courier shutdown.',
        ],
      },
      {
        heading: 'Cancelling an order',
        body: ['Cancel before an order ships and you are refunded in full. We do not charge a cancellation fee.'],
      },
      {
        heading: 'Refunds',
        body: [
          'Refunds go back to the original payment method within 7 business days. The 7 days count from the day we agree the refund, or from the day the item reaches us if it has to come back.',
        ],
      },
      {
        heading: `Faults after the first ${r.reportDays} days`,
        body: [
          `TETROBOT kits, modules and tool tips have a ${store.kitWarrantyMonths}-month warranty, and assembled SO-101 arms ${store.armWarrantyMonths} months. The Warranty page says what is covered and how to claim.`,
          'Other products, such as DIY kits, single servos, printed parts and wires, have no warranty period. They are covered only if they arrive damaged, faulty or wrong.',
        ],
      },
      {
        heading: 'Orders placed earlier',
        body: [`This policy applies to orders placed from ${r.noReturnsFrom}. Earlier orders keep the return terms shown on this page when they were placed.`],
      },
      {
        heading: 'Your legal rights',
        body: ['Nothing on this page takes away your rights under Indian consumer law.'],
      },
    ],
  },
  {
    id: 'warranty',
    title: 'Warranty',
    summary: `TETROBOT: ${store.kitWarrantyMonths} months on motors and electronics. Assembled SO-101 arms: ${store.armWarrantyMonths} months.`,
    sections: [
      {
        heading: 'TETROBOT kits, modules and tool tips',
        body: [
          `TETROBOT V1.0 kits, modules and tool tips carry a ${store.kitWarrantyMonths}-month warranty from the day of delivery, on the motors and the electronics. If one fails in normal use, we repair or replace it free.`,
          'In Bengaluru we come to you and repair it. Anywhere else in India, you courier the part to us, we repair it and send it back.',
          'We pay the courier both ways when the fault is covered.',
          'A repaired or replaced part is covered for the rest of the original warranty.',
        ],
      },
      {
        heading: 'Printed parts and the battery',
        body: [
          `These wear with use, so the warranty period above does not apply to them. If one is faulty when it arrives, tell us within ${r.reportDays} days of delivery and we replace it free.`,
        ],
      },
      {
        heading: 'Assembled SO-101 arms',
        body: [
          `Assembled SO-101 arms carry a ${store.armWarrantyMonths}-month warranty from the day of delivery, on the servos and electronics. If one fails in normal use, tell us and we repair or replace it.`,
          'It does not cover drops, wrong voltage or wiring, modification, or wear on printed parts.',
          'SO-101 DIY kits and loose parts are covered if they are faulty on arrival: see Returns & refunds.',
        ],
      },
      {
        heading: 'What the TETROBOT warranty does not cover',
        body: [
          'Damage from joining or separating parts while the power is on, or from forcing a part on crooked.',
          'A twist joint turned by hand more than half a turn from its straight position.',
          'Charging with a charger we did not supply or approve.',
          'Water, drops, or loads that are too heavy.',
          'Parts that were opened, soldered or changed, or boards running firmware that is not ours.',
          'Normal wear and scratches.',
          'Controlling the robot with your own code does not end the warranty. Damage caused by that code is not covered.',
        ],
      },
      {
        heading: 'How to claim',
        body: [
          `Write to ${contact.support} or WhatsApp ${contact.phone} before you send anything. Include your order details, what happened, and a photo or short video. For TETROBOT, the Send report button in the app helps us find the fault.`,
          'Many problems are solved without sending anything back. If a part has to come to us, we give you the address and tell you how long the repair should take.',
        ],
      },
      {
        heading: 'Your legal rights',
        body: ['This warranty is in addition to your rights under Indian consumer law. It does not take any of them away.'],
      },
    ],
  },
  {
    id: 'safety',
    title: 'Safety',
    summary: `Read this before you switch TETROBOT on. For age ${store.kitMinAge} and above.`,
    sections: [
      {
        heading: 'Who it is for',
        body: [
          `TETROBOT is lab equipment for age ${store.kitMinAge} and above. It is not a toy.`,
          'In a class or workshop, the teacher or trainer makes sure everyone has read this page. Never leave the robot running with nobody watching.',
        ],
      },
      {
        heading: 'Before you switch on',
        body: [
          'Switch the master box off before you join or separate any part. Line up the marks on the two faces and push each part straight on until it locks. To take a part off, press all four buttons on the connector and pull it straight off.',
          'Put the robot on the floor or on a wide table, away from the edge, and keep an arm’s length free around it.',
          'Keep fingers, hair and loose clothes away from the joints, the gripper and the wheels. The motors are strong and do not feel you.',
          'Never turn a twist joint by hand more than half a turn from its straight position, even when the robot is off. The wires inside can break.',
          'Use it in dry rooms only.',
        ],
      },
      {
        heading: 'How to stop it',
        body: [
          'Press the emergency stop button on the master box, or E-STOP in the app. On a computer, the space bar or Esc does the same.',
          'An emergency stop makes the motors go limp. It does not cut the power. A lifted arm will fall, so keep clear of it.',
          'If the robot still does something you do not want, switch it off at the power switch. The arm falls then too.',
        ],
      },
      {
        heading: 'Battery and charging',
        body: [
          'Charge with the master box switched off, and only with the charger we supplied or approved for your kit.',
          'Stay in the room while it charges. Do not charge on a bed or carpet or near anything that burns easily. Unplug it when it is full.',
          'When the app says the battery is low, put the arm down, switch off and charge. If you keep going, the motors go limp and a lifted arm falls.',
          'Always switch the power off when you finish. A battery left on for days runs flat and is damaged.',
          'Never charge or use a battery that is swollen, dented, wet or smells, or that has run completely flat. Write to us instead.',
          'Do not open the master box. Take old batteries to an e-waste or battery collection point, never the household bin.',
        ],
      },
      {
        heading: 'If something gets hot, smokes or smells',
        body: [
          'Switch off, unplug the charger and take your hands away. Do not use that part again. Write to us with a photo.',
          'If a battery burns, get everyone out of the room and call 112.',
        ],
      },
      {
        heading: 'Wi-Fi and camera',
        body: [
          'Keep your robot’s Wi-Fi password private. Anyone on the same network can control the robot and see its camera, so do not connect it to a shared network such as a school, office or hostel Wi-Fi.',
        ],
      },
      {
        heading: 'Help',
        body: [`Not sure if something is safe? Stop and ask us first: ${contact.support} or WhatsApp ${contact.phone}.`],
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy policy',
    summary: 'What we collect, why, and who else sees it.',
    sections: [
      {
        heading: 'What we collect',
        body: [
          'Waitlist and enquiry forms: your name, email and anything you choose to add (country, organisation, quantity, a note).',
          'Reviews: the name and text you submit, and the rating. These are published on the product page once approved.',
          'Orders: the name, address, phone and email needed to deliver your order.',
          ...(ACCOUNTS_LIVE
            ? ['Accounts: when you sign in with Google we get your name and email from Google, never your password. You add your mobile number and delivery addresses.']
            : []),
        ],
      },
      {
        heading: 'How it is stored and used',
        body: [
          'Form entries and reviews are stored in Google Firebase. Waitlist confirmation emails are sent through EmailJS.',
          ...(ACCOUNTS_LIVE ? ['Accounts and orders are stored in Google Firebase. Only you and Nischay Robotics can read them.'] : []),
          ...(ORDER_MAIL_LIVE
            ? ['When you place an order, an email with your name, phone, address and what you ordered is sent to us through EmailJS, so that we see the order at once.']
            : []),
          ...(PRINT_ORDERS_LIVE
            ? ['Emails to you about your order are sent through EmailJS.', '3D files you send with a print order are stored in Google Firebase. Only you and Nischay Robotics can open them. We use them only to print your order, and they are deleted 90 days after you send them.']
            : []),
          'We use your details only to answer you, deliver your order and tell you when products you asked about are ready. We never sell or share them for marketing.',
        ],
      },
      {
        heading: 'Cookies and tracking',
        body: [
          `The site has no advertising or analytics trackers. Your browser stores your theme choice, your tick for the app terms and the short “You looked at” list of products you opened, which you can clear with the button beside that list.${ACCOUNTS_LIVE ? ' Your cart and the products you save with the heart are kept in your browser too. If you sign in, it also keeps you signed in on that device until you sign out, and remembers the first letter of your name for the account button.' : ''} These stay on your device. YouTube videos load only when you press play.`,
        ],
      },
      {
        heading: 'Your choices',
        body: [
          `Email ${contact.support} to see, correct or delete anything we hold about you.`,
          ...(ACCOUNTS_LIVE
            ? ['You can change your details or delete your account on the My account page. Orders you placed stay in our records.']
            : []),
        ],
      },
    ],
  },
  {
    id: 'terms',
    title: 'Terms of sale',
    summary: 'The short version of the deal when you buy from us.',
    sections: [
      {
        heading: 'Prices',
        body: [
          'All prices are in Indian rupees and include all taxes. Shipping is shown separately before you pay.',
          'If a price on the site is clearly wrong, we will contact you before shipping and you can cancel for a full refund.',
        ],
      },
      {
        heading: 'Orders',
        body: [
          'An order is confirmed once payment is received and we have confirmed it with you. If we cannot fulfil it, you are refunded in full.',
        ],
      },
      {
        heading: 'Use of products',
        body: [
          'Robotics parts involve motors, batteries and electricity. Follow the documentation, use the correct power supply and supervise children.',
          `TETROBOT is lab equipment for age ${store.kitMinAge} and above, not a toy. Read the Safety page before you switch it on.`,
        ],
      },
      {
        heading: 'Contact',
        body: ['Questions about an order: see Seller details below for every way to reach us.'],
      },
    ],
  },
  {
    // The download panel asks for a tick on this page. After a change here, change TERMS_VERSION in DownloadPanel.tsx too.
    id: 'app',
    title: 'App terms',
    summary: 'What you may do with the Tetrobot app, the robot programs and the design files.',
    sections: [
      {
        heading: 'Free to use',
        body: [
          'Use them free at home and for hobby projects, learning, school, college and research.',
          'If you bought a TETROBOT, you may use the app and the robot programs with it anywhere, also in a company.',
          'Anyone, also a company, may try the app with its demo robot before buying.',
        ],
      },
      {
        heading: 'Ask us first',
        body: [
          `You need written permission from Nischay Robotics before you sell the app, the robot programs, the circuits or the 3D designs, or anything made from them. You also need it to use them in a business without a TETROBOT bought from us. Write to ${contact.email}.`,
          'Permission counts only when you have it in writing from us. No reply means no permission.',
        ],
      },
      {
        heading: 'Names and logos',
        body: [
          'If you change a design or a program, take the Nischay Robotics and TETROBOT names and logos off your version. People must not think that we made it.',
        ],
      },
      {
        heading: 'Safety',
        body: [
          'The app moves real motors. Read the Safety page before you connect a robot.',
          'If you are under 18, ask a parent or guardian to read these terms and agree to them for you.',
        ],
      },
      {
        heading: 'No promise, and your rights',
        body: [
          'The app is free and comes as it is. We cannot promise that it has no faults or works on every device.',
          'This does not change the warranty on a kit you bought from us, or any right the law gives you.',
          'Parts of the app made by others keep their own licences, and those licences apply to those parts.',
        ],
      },
    ],
  },
  {
    id: 'seller',
    title: 'Seller details',
    summary: 'Who you are buying from, and who handles complaints.',
    sections: [
      {
        heading: 'Seller',
        body: [`${seller.name}, run by ${seller.owner}.`, seller.address],
      },
      {
        heading: 'Contact',
        body: [`Email: ${seller.email}`, `Phone / WhatsApp: ${seller.phone}`],
      },
      {
        heading: 'Grievance officer',
        body: [
          `${seller.owner} — ${seller.email}, ${seller.phone}.`,
          'Complaints are acknowledged within 48 hours and resolved within one month, as required by the Consumer Protection (E-Commerce) Rules, 2020.',
        ],
      },
    ],
  },
]

export const findPolicy = (id: string) => policies.find((p) => p.id === id)
