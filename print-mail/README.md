# 3D files by mail

A customer orders a print on the website. The order is saved in our database. The files go in one zip to a small script in Nischay's own Google account, and the script mails the zip to nischay@nischayrobotics.in. No card, no cost, no other company in between.

- `Code.gs`: the script.
- Limit: 14 MB in the zip for one order (`MAIL_MB` in `src/content/print.ts` and `MAX_BYTES` in `Code.gs`, change both). Gmail sends at most 25 MB in one mail, and a file grows by a third inside a mail.
- Google lets a personal account mail 100 people a day from scripts: https://developers.google.com/apps-script/guides/services/quotas
- "Sent" does not mean "arrived". An order says "By mail, not checked yet" until Nischay sets it to "Arrived in my mail", and it cannot be confirmed before that.

## Set up the script (once)

1. Open https://script.google.com with the same Google account as always and press **New project**.
2. Delete what is there, paste everything from `Code.gs`, and press the save button.
3. Above the code choose **allowMail** and press **Run**. Google asks for permission: choose your account. Google may say that the app is not verified, because you wrote it yourself: press **Advanced**, then **Go to**, then **Allow**. This sends nothing.
4. Press **Deploy**, **New deployment**, and with the gear choose **Web app**. "Execute as": **Me**. "Who has access": **Anyone**. Press **Deploy**.
5. Copy the **Web app URL**. It ends with `/exec`. It is not a password: the script itself checks who calls.

After a later change of `Code.gs`: **Deploy**, **Manage deployments**, the pencil, Version **New version**, **Deploy**. The URL stays the same.

## Go live

1. The URL is in `src/lib/print/job.ts` (`VITE_PRINT_MAIL_URL` replaces it in tests). Done on 2027-01-02.
2. Publish the database rules: `npx firebase deploy --only firestore:rules`.
3. Set `PRINT_ORDERS_LIVE` in `src/content/switches.ts` to `true`, build and publish.
4. Place one small test order and look for the mail, also in Spam.
5. Later, for emails to customers: the EmailJS form below, and its ID in `VITE_EMAILJS_TEMPLATE_CUSTOMER`. Without it the admin page offers a ready email to send by hand.

## The EmailJS form for customers

To: `{{email}}`. Subject: `Nischay Robotics{{#order_no}}: order {{order_no}}{{/order_no}}`

Keep all words fixed here. The form can be called by anybody who reads the website's code, so a form that prints free text would let strangers send their own words from our address.

    {{^order_no}} (the waitlist text that is there today) {{/order_no}}
    {{#order_confirmed}}Your order is confirmed. Please pay in My account, then we start.{{/order_confirmed}}
    {{#order_changed}}We checked your order and the price is different. See it in My account, then pay or cancel.{{/order_changed}}
    {{#order_rejected}}We are sorry, we cannot do this order. The reason is in My account.{{/order_rejected}}
    {{#order_files}}Your 3D files did not reach us. Please add them again in My account.{{/order_files}}
    {{#order_shipped}}Your order is on the way. The tracking number is in My account.{{/order_shipped}}
    {{#order_no}}https://nischayrobotics.in/account{{/order_no}}

Check the `{{#...}}` and `{{^...}}` marks in the EmailJS editor's own test before saving: see "Conditional Rendering" in their help.

## Testing on this computer

No mail leaves and the real database is not touched: `tests/rules/script-host.mjs` runs `Code.gs` with pretend Google services.

    cd tests/rules && npm install && npm test        # the rules and the script
    npm run emulators                                # then, in two more windows:
    node tests/rules/script-host.mjs tests/rules/.tmp
    VITE_USE_EMULATORS=1 VITE_PRINT_ORDERS=1 VITE_PRINT_MAIL_URL=http://127.0.0.1:8795 VITE_FIREBASE_PROJECT_ID=demo-nischay-robotics npx vite
