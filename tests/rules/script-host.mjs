// REUSE-CHECKED: mock server|Apps Script -> nothing; print-mail/Code.gs runs only at Google, so tests need a stand-in.

// Runs print-mail/Code.gs on this computer with pretend Google services, on the
// local test database. No mail leaves: each one is kept in `mails`.
// As a program it is a local address for the website: node script-host.mjs

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

export function host() {
  const mails = []
  const saved = new Map()
  const world = vm.createContext({
    console,
    quota: 100,
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text) => ({ text, setMimeType() { return this } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => saved.get(k) ?? null, setProperty: (k, v) => saved.set(k, v) }) },
    MailApp: { getRemainingDailyQuota: () => world.quota, sendEmail: (m) => mails.push(m) },
    Utilities: {
      formatDate: (d) => d.toISOString().slice(0, 10),
      // Google gives signed bytes, like here.
      base64Decode: (s) => new Int8Array(Buffer.from(s, 'base64')),
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
    },
    UrlFetchApp: {
      fetch(url, o) {
        const local = url.replace('https://firestore.googleapis.com', `http://${process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8791'}`).replace('projects/nischay-robotics/', 'projects/demo-nischay-robotics/')
        if (!local.startsWith('http://127.0.0.1')) throw new Error('only the local database')
        const out = execFileSync('curl', ['-s', '-w', '\n%{http_code}', '-H', `Authorization: ${o.headers.Authorization}`, local]).toString()
        const cut = out.lastIndexOf('\n')
        return { getResponseCode: () => Number(out.slice(cut + 1)), getContentText: () => out.slice(0, cut) }
      },
    },
  })
  vm.runInContext(readFileSync(new URL('../../print-mail/Code.gs', import.meta.url), 'utf8'), world)
  return { mails, saved, world, post: (body) => JSON.parse(world.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const h = host()
  createServer((req, res) => {
    // Like Google: a question before the real call (OPTIONS) gets no permission.
    if (req.method !== 'POST') return res.writeHead(405).end()
    const parts = []
    req.on('data', (d) => parts.push(d))
    req.on('end', () => {
      const answer = h.post(Buffer.concat(parts).toString())
      const mail = h.mails.pop()
      if (mail) writeFileSync(`${process.argv[2] ?? '.tmp'}/${mail.attachments[0].name}`, Buffer.from(mail.attachments[0].bytes))
      console.log(new Date().toISOString(), JSON.stringify(answer), mail ? `${mail.to} | ${mail.subject} | ${mail.attachments[0].bytes.length} bytes` : '')
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }).end(JSON.stringify(answer))
    })
  }).listen(8795, '127.0.0.1', () => console.log('print mail stand-in on http://127.0.0.1:8795'))
}
