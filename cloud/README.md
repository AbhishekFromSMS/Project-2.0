# Shared shop deployment

The shared sign-in and sync UI is enabled by building with `VITE_SHARED_SHOP=true`.
Serve the build with `cloud/shop-worker.mjs` as the Pages advanced-mode `_worker.js`.
Bind a private D1 database as `SHOP_DB` and apply `cloud/shop-schema.sql`.
Configure long random encrypted secrets `SHOP_PEPPER` (retain across deployments) and
`SHOP_SETUP_CODE` (used only while no shop credentials exist).
Keep this configuration separate for preview and production.

For the initial setup, use the browser containing the authoritative local register.
Export a backup first. Enter the one-time setup code and configure shared PINs and
recovery. The setup uploads the local register without clearing device data.
If upload is interrupted, sign in as owner again with the first-upload option.
New devices can sign in after the initial upload. A device containing other local
records is blocked from automatic replacement and can still export those records.

The cloud API serves records only with a secure same-origin session cookie.
PIN changes invalidate prior sessions. Active sessions sync about every ten seconds.
A conflicting edit of the same record pauses sync and preserves local records.
New logins require a network connection. Appwrite manual backups remain separate.
