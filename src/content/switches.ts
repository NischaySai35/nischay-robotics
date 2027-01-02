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
 * 3D printing orders with files: "Place order" on /3d-printing uploads the
 * customer's files into private storage and saves the order like a shop order.
 *
 * `false` = the page orders on WhatsApp, as before.
 * Turn it on only after all of these (steps: storage/README.md):
 * the storage bucket exists, storage.rules and firestore.rules are deployed,
 * and the bucket has its download and clean-up settings.
 */
export const PRINT_ORDERS_LIVE = false
