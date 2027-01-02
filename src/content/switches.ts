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
 * 3D printing orders with files: "Place order" on /3d-printing saves the
 * order like a shop order and mails the customer's files to Nischay.
 *
 * `false` = the page orders on WhatsApp, as before.
 * Turn it on only after all of these (steps: print-mail/README.md):
 * the mail script works, its address is in lib/print/job.ts, and firestore.rules are deployed.
 */
export const PRINT_ORDERS_LIVE = false
