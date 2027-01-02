# 3D printing orders: switching them on

The code is ready but off (`PRINT_ORDERS_LIVE` in `src/content/switches.ts`). Do these in order.

1. Firebase console: put the project on the Blaze (pay as you go) plan and set a budget alert.
2. Firebase console, Storage: make the default bucket in `us-central1`, `us-east1` or `us-west1` (the free amount counts only there). Choose "production mode".
3. Check that `VITE_FIREBASE_STORAGE_BUCKET` in `.env` is the name of that bucket.
4. `npx firebase deploy --only firestore:rules,storage`. Say yes when it asks to let the storage rules read the database.
5. Let the website download files, and delete files after 90 days:

       gcloud storage buckets update gs://BUCKET --cors-file=storage/cors.json
       gcloud storage buckets update gs://BUCKET --lifecycle-file=storage/lifecycle.json

6. Customer emails: in EmailJS, change the confirm form to the text below, then set `VITE_EMAILJS_TEMPLATE_CUSTOMER` to its ID. It also keeps the waitlist email, so the two forms of the free plan are enough. Without this, the admin page offers a ready email to send by hand.
7. Set `PRINT_ORDERS_LIVE` to `true`, build, publish, and place one small test order.

## The EmailJS form for customers

To: `{{email}}`. Subject: `Nischay Robotics{{#order_no}}: order {{order_no}}{{/order_no}}`

Keep all words fixed here. The form can be called by anybody who reads the website's code, so a form that prints free text would let strangers send their own words from our address.

    {{^order_no}} (the waitlist text that is there today) {{/order_no}}
    {{#order_confirmed}}Your order is confirmed. Please pay in My account, then we start.{{/order_confirmed}}
    {{#order_changed}}We checked your order and the price is different. See it in My account, then pay or cancel.{{/order_changed}}
    {{#order_rejected}}We are sorry, we cannot do this order. The reason is in My account.{{/order_rejected}}
    {{#order_shipped}}Your order is on the way. The tracking number is in My account.{{/order_shipped}}
    {{#order_no}}https://nischayrobotics.in/account{{/order_no}}

Check the `{{#...}}` and `{{^...}}` marks in the EmailJS editor's own test before saving: see "Conditional Rendering" in their help.

## Testing on this computer

Nothing here touches the real database or storage.

    cd tests/rules && npm install && npm test        # the rules
