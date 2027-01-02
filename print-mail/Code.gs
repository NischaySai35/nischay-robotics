/**
 * Nischay Robotics: mails the 3D files of a print order.
 *
 * Runs in Nischay's own Google account (script.google.com). The website sends
 * the zip here, and this script mails it to TO, never to anybody else.
 * Set-up steps: README.md in this folder.
 *
 * Anyone on the internet can call this address, so it trusts nothing it is
 * sent: the customer's sign-in is used to read the order from our database,
 * and the database only shows an order to the customer it belongs to.
 */

var TO = 'nischay@nischayrobotics.in'
var DATABASE = 'https://firestore.googleapis.com/v1/projects/nischay-robotics/databases/(default)/documents/orders/'

var MAX_BYTES = 14 * 1000 * 1000 // Same number as MAIL_MB in src/lib/print/mail.ts.
var PER_ORDER = 5 // Mails for one order in one day: the first, and a few more tries.
var PER_CUSTOMER = 10 // Mails for one customer in one day.
var KEEP_FREE = 10 // Google allows 100 mails a day. The last ones stay free for Nischay.

function doPost(e) {
  var result
  try {
    result = send(JSON.parse(e.postData.contents))
  } catch (error) {
    console.error(error)
    result = { ok: false, why: 'error' }
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON)
}

function send(d) {
  var orderNo = String(d.orderNo)
  if (!/^NR-\d{6}-[A-Z0-9]{4}$/.test(orderNo) || typeof d.token !== 'string' || typeof d.zip !== 'string') return { ok: false, why: 'bad' }
  if (d.zip.length > (MAX_BYTES * 4) / 3 + 4) return { ok: false, why: 'big' }

  var answer = UrlFetchApp.fetch(DATABASE + orderNo, { headers: { Authorization: 'Bearer ' + d.token }, muteHttpExceptions: true })
  if (answer.getResponseCode() !== 200) return { ok: false, why: 'order' }
  var order = JSON.parse(answer.getContentText()).fields
  var files = order.files ? order.files.stringValue : ''
  if (!order.print || order.status.stringValue !== 'placed' || files === 'arrived') return { ok: false, why: 'order' }

  if (!allowed(orderNo, order.uid.stringValue)) return { ok: false, why: 'many' }

  var bytes = Utilities.base64Decode(d.zip)
  // A zip begins with the letters PK.
  if (bytes.length < 22 || bytes.length > MAX_BYTES || bytes[0] !== 80 || bytes[1] !== 75) return { ok: false, why: 'bad' }

  MailApp.sendEmail({
    to: TO,
    subject: '3D files for order ' + orderNo,
    replyTo: order.email.stringValue,
    name: 'Nischay Robotics website',
    body:
      'The 3D files of order ' + orderNo + ' are in the zip.\n\n' +
      'Customer: ' + order.name.stringValue + ', ' + order.email.stringValue + '\n\n' +
      'Save the zip, open the order in the admin page and choose the zip there to see the parts in 3D and check the price:\n' +
      'https://nischayrobotics.in/admin\n\n' +
      'These files come from a customer. Open them only in the admin page or your slicer.',
    attachments: [Utilities.newBlob(bytes, 'application/zip', orderNo + '.zip')],
  })
  return { ok: true }
}

/** Counts today's mails. One at a time, so two calls in the same moment cannot both pass. */
function allowed(orderNo, uid) {
  var lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    if (MailApp.getRemainingDailyQuota() <= KEEP_FREE) return false
    var store = PropertiesService.getScriptProperties()
    var today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd')
    var count = JSON.parse(store.getProperty('count') || '{}')
    if (count.day !== today) count = { day: today, by: {} }
    var order = count.by[orderNo] || 0
    var customer = count.by[uid] || 0
    if (order >= PER_ORDER || customer >= PER_CUSTOMER) return false
    count.by[orderNo] = order + 1
    count.by[uid] = customer + 1
    store.setProperty('count', JSON.stringify(count))
    return true
  } finally {
    lock.releaseLock()
  }
}

/** Run this once by hand in the editor: Google then asks for the permission to send mail. It sends nothing. */
function allowMail() {
  console.log('Mails left today: ' + MailApp.getRemainingDailyQuota())
  UrlFetchApp.fetch('https://nischayrobotics.in', { muteHttpExceptions: true })
}

/** Run this by hand in the editor to see that mail arrives: it sends TO one small zip with a text file in it. */
function testMail() {
  var zip = Utilities.zip([Utilities.newBlob('Only a test. No order.', 'text/plain', 'test.txt')], 'test.zip')
  MailApp.sendEmail({ to: TO, subject: 'Test: 3D files by mail', name: 'Nischay Robotics website', body: 'This is a test from the website. There is no order.', attachments: [zip] })
}
