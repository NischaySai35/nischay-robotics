// REUSE-CHECKED: pdf|datasheet -> nothing on the site makes a PDF. share_images.py draws pictures only.

/* ============================================================================
   THE SO-101 DATASHEET: public/datasheets/so101-nischay-robotics.pdf

       node scripts/so101_datasheet.ts

   Run it again after changing an SO-101 or servo fact in src/content/catalog.ts.
   Box contents, warranty and servo figures come from there. Needs Chrome or
   Edge. The two small photos next to this file keep the PDF light. No prices and no delivery time in the PDF on purpose: people keep a
   PDF for years, so it points to the website for both.

   Not confirmed, so not in the sheet: payload, reach, size and weight of an
   arm, power supply rating, driver board model, servo mix of the leader arm.
   ========================================================================= */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { catalog, store } from '../src/content/catalog.ts'
import { contact, seo } from '../src/content/site.ts'

const root = resolve(import.meta.dirname, '..')
const out = join(root, 'public/datasheets/so101-nischay-robotics.pdf')
const file = (p: string) => pathToFileURL(join(root, p)).href
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const item = (slug: string) => {
  const p = catalog.find((x) => x.slug === slug)
  if (!p) throw new Error(`No product ${slug}`)
  return p
}
const pair = item('so101-leader-follower-kit')
const one = item('so101-follower-arm')
const diyPair = item('so101-diy-kit-leader-follower')
const diyOne = item('so101-diy-kit-follower')
const servo = item('feetech-st3215-servo-12v-30kg')
const spec = (sku: string, name: string) => {
  const v = servo.variants?.find((x) => x.sku === sku)?.specs?.find(([k]) => k === name)?.[1]
  if (!v) throw new Error(`No ${name} for ${sku}`)
  return v
}
const servoRows = ['Supply voltage', 'Stall torque', 'Speed, no load', 'Gear ratio', 'Stall current'].map((k) => [k, spec('NR-ST3215-7V', k), spec('NR-ST3215-12V', k)])
const common = ['Angle sensor', 'Interface', 'Feedback'].map((k) => [k, servo.specs.find(([n]) => n === k)![1]])
const box = (p: typeof pair) => `<div class="card"><h3>${esc(p.name.replace('—', '·'))}</h3><ul>${p.inBox.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`
const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const foot = (n: number) => `<footer><span>SO-101 datasheet · Nischay Robotics · ${date}</span><span>${n} / 4</span></footer>`

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>SO-101 robot arm datasheet, Nischay Robotics</title><style>
@font-face{font-family:Inter;src:url(${file('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')});font-weight:100 900}
@font-face{font-family:Grotesk;src:url(${file('node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2')});font-weight:300 700}
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0}
body{font:10.5pt/1.55 Inter;color:#241c10;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:18mm 18mm 22mm;position:relative;break-after:page;overflow:hidden}
.page:last-child{break-after:auto}
footer{position:absolute;left:18mm;right:18mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8.5pt;color:#6b5f4c;border-top:1px solid #e6dcc6;padding-top:2.5mm}
h1,h2,h3{font-family:Grotesk;line-height:1.15;font-weight:700}
h1{font-size:34pt;letter-spacing:-.02em}h2{font-size:17pt;margin-bottom:5mm}h3{font-size:11.5pt;margin-bottom:2mm}
section+section{margin-top:10mm}
.brand{font-weight:700;color:#9a5b00;font-size:11pt}
.cover{background:#fff6dd}.cover .pics{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin:12mm 0 10mm}
figure{background:#fff;border-radius:5mm;overflow:hidden}figure img{display:block;width:100%;height:84mm;object-fit:cover}figcaption{padding:3mm 4mm;font-weight:600}
.lead{font-size:13pt;line-height:1.5;margin-top:5mm;max-width:150mm}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}.facts b{display:block;font:700 17pt Grotesk}.facts span{font-size:9pt;color:#54482f}
ul{padding-left:5mm}li{margin:1.2mm 0}
table{width:100%;border-collapse:collapse;font-size:9.8pt}th,td{text-align:left;padding:2.3mm 3mm;border-bottom:1px solid #e9e0cc;vertical-align:top}
th:first-child{width:42mm;color:#6b5f4c;font-weight:500}thead th{background:#ffe7a8;color:#241c10!important;font-weight:700}
.two{display:grid;grid-template-columns:1fr 1fr;gap:5mm}.card{background:#fdf8ec;border-radius:4mm;padding:5mm}.card ul{font-size:9.5pt}
.note{font-size:9pt;color:#54482f;margin-top:3mm}
</style>
<div class="page cover"><p class="brand">NISCHAY ROBOTICS · DATASHEET</p>
<h1 style="margin-top:8mm">SO-101 robot arms</h1>
<p class="lead">The open-source LeRobot arm, as a leader and follower pair, a single follower arm or a DIY kit. Built and tested in Bengaluru, with the motor numbers set.</p>
<div class="pics"><figure><img src="${file('scripts/so101_datasheet/leader.jpg')}"><figcaption>Leader: you move it by hand</figcaption></figure><figure><img src="${file('scripts/so101_datasheet/follower.jpg')}"><figcaption>Follower: it copies every move</figcaption></figure></div>
<div class="facts"><div><b>6</b><span>servos per arm: 5 joints and the gripper</span></div><div><b>7.4V or 12V</b><span>servo versions</span></div><div><b>4,096</b><span>steps per turn, read by a magnetic sensor</span></div><div><b>LeRobot</b><span>Python, open source</span></div></div>
<p class="note" style="margin-top:10mm">Photos: the SO-101 open-source project. Yours is printed in the colour you choose.</p>${foot(1)}</div>
<div class="page"><section><h2>What it is for</h2><p>SO-101 is the robot arm the LeRobot community learns on. Move the leader arm by hand and the follower copies it at once. Record those moves, train a policy on them, and the follower can then do the task by itself.</p>
<ul style="margin-top:3mm"><li>Teleoperation: control the follower with the leader arm</li><li>Recording demonstrations and training policies with Hugging Face LeRobot</li><li>Your own Python code on a real arm</li><li>Teaching and lab work in robotics and AI</li></ul></section>
<section><h2>Arm specifications</h2><table><tbody>
<tr><th>Degrees of freedom</th><td>6 per arm: 5 joints and the gripper</td></tr>
<tr><th>Servos</th><td>6 STS3215 / ST3215 serial bus servos per arm</td></tr>
<tr><th>Connection</th><td>USB to your computer, through a bus servo driver board. One board per arm</td></tr>
<tr><th>Power</th><td>From the power supply in the box, one per arm. Use only the supply that came with your version: 7.4V and 12V arms must not be mixed up</td></tr>
<tr><th>Software</th><td>Hugging Face LeRobot (Python, open source)</td></tr>
<tr><th>Body</th><td>3D-printed parts, in any colour you choose</td></tr>
<tr><th>Table clamps, camera</th><td>Not included</td></tr>
<tr><th>Design</th><td>Open-source SO-101 by TheRobotStudio and Hugging Face (Apache-2.0)</td></tr></tbody></table></section>
<section class="two"><div><h2>Before use</h2><ul><li>Assembled arms are tested in LeRobot first, and we send you the test video</li><li>Fix the arm to the table with clamps before you switch it on</li><li>Keep hands and cables away from the joints while the follower moves</li><li>Stop when a servo gets hot or stays blocked</li></ul></div>
<div><h2>Support</h2><ul><li>Setup call and WhatsApp support for assembled arms, build help on WhatsApp for DIY kits</li><li>${store.armWarrantyMonths}-month warranty on servos and electronics of assembled arms</li><li>DIY kits and loose parts: replaced if faulty on arrival</li><li>Country of origin: ${esc(pair.countryOfOrigin)}</li></ul></div></section>${foot(2)}</div>
<div class="page"><section><h2>7.4V or 12V</h2><table><thead><tr><th>Each servo</th><th>7.4V version</th><th>12V version</th></tr></thead><tbody>${servoRows.map(([k, a, b]) => `<tr><th>${k}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}
<tr><th>Right for</th><td>Learning, teleoperation and light objects</td><td>Heavier objects, and holding a pose more firmly</td></tr></tbody></table>
<p class="note">Figures from the servo maker, for the servo with 1:345 gears. Stall torque is the most a servo can give for a moment, not what it can hold for long.</p></section>
<section><h2>Same in both versions</h2><table><tbody>${common.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>
<section><h2>Which one to order</h2><table><thead><tr><th>Product</th><th>You get</th><th>You need to add</th></tr></thead><tbody>
<tr><th>Leader + follower</th><td>Both arms assembled, motor numbers set, and tested together</td><td>A computer</td></tr>
<tr><th>Follower arm</th><td>One working arm, assembled, motor numbers set and tested</td><td>A computer, and a leader arm if you want to teleoperate</td></tr>
<tr><th>DIY kits</th><td>Every part, unassembled. About an evening of work per arm</td><td>A computer and your time</td></tr>
<tr><th>Printed parts</th><td>Printed parts only, in PLA+ or PETG</td><td>Servos, driver board, screws, power supply</td></tr></tbody></table></section>${foot(3)}</div>
<div class="page"><section><h2>In the box</h2><div class="two">${[pair, one, diyPair, diyOne].map(box).join('')}</div></section>
<section><h2>Contact</h2><p>Price and delivery time: ${seo.url.replace('https://', '')}/shop<br>Email: ${contact.support}<br>Phone and WhatsApp: ${contact.phone}</p></section>${foot(4)}</div></html>`

const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].find(existsSync)
if (!browser) throw new Error('Chrome or Edge not found')
const work = mkdtempSync(join(tmpdir(), 'so101-'))
try {
  const page = join(work, 'sheet.html')
  writeFileSync(page, html)
  mkdirSync(join(root, 'public/datasheets'), { recursive: true })
  rmSync(out, { force: true })
  execFileSync(browser, ['--headless=new', '--disable-gpu', `--user-data-dir=${join(work, 'profile')}`, '--allow-file-access-from-files', '--virtual-time-budget=5000', '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 50_000 })
  console.log(`${out} (${Math.round(statSync(out).size / 1024)} KB)`)
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
