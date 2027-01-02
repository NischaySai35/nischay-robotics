// REUSE-CHECKED: switch|flag|live -> nothing held site-wide switches; lib/account/types.ts read only a build setting, which content files used by the Node build scripts cannot read.

/**
 * Customer accounts and saved orders: login, My account, the order window, the
 * orders part of the admin page, and the account lines in the privacy policy.
 *
 * `false` = visitors see the WhatsApp order buttons, as before.
 * Turn it on only after the database rules in firestore.rules are live
 * (firebase deploy --only firestore:rules), or every order is refused.
 */
export const ACCOUNTS_LIVE = false
