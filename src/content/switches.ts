// REUSE-CHECKED: switch|flag|live -> nothing held site-wide switches; lib/account/types.ts read only a build setting, which content files used by the Node build scripts cannot read.

/**
 * Customer accounts and saved orders: login, My account, the order window, the
 * orders part of the admin page, and the account lines in the privacy policy.
 *
 * `false` = visitors see the WhatsApp order buttons, as before.
 * Turn it on only after the database rules in firestore.rules are live
 * (firebase deploy --only firestore:rules), or every order is refused.
 */
export const ACCOUNTS_LIVE = true

/**
 * A mail to Nischay Robotics for every new order, so none is missed. It carries
 * the customer's name, phone, address and what was ordered, and goes through
 * EmailJS; the privacy policy says so while this is on.
 *
 * The order is saved first. If the mail fails, or the month's free mails are
 * used up, the order is still saved and still shows on the admin page.
 */
export const ORDER_MAIL_LIVE = true

/**
 * 3D printing orders with files: "Place order" on /3d-printing uploads the
 * customer's files into private storage and saves the order like a shop order.
 *
 * `false` = the page orders on WhatsApp, as before.
 * Turn it on only after all of these (steps: storage/README.md):
 * the storage bucket exists, storage.rules and firestore.rules are deployed,
 * and the bucket has its download and clean-up settings.
 */
export const PRINT_ORDERS_LIVE = false
