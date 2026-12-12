# Mi-Ô Ticket System

Mobile-friendly website for Khu vui chơi trẻ em Mi-Ô with online registration and an admin order dashboard.

## Features
- Public ticket registration form
- Child ticket price: 60,000 VND; adults are free
- Four branches: Trảng Bom, Hố Nai 3, Biên Hòa, Phạm Văn Thuận – Biên Hòa
- Orders stored in Cloudflare D1
- Admin page at `/admin` with search, status filters, and order status updates
- No online payment integration in this first version

## Cloudflare setup
1. Create a D1 database named `mio-orders`.
2. Run `schema.sql` in the D1 Console.
3. Copy the D1 database ID into `wrangler.jsonc` in place of `PASTE_YOUR_D1_DATABASE_ID_HERE`.
4. Add a Worker secret named `ADMIN_PASSWORD` and set a strong password.
5. Deploy the Worker with static assets from `public/`.
6. Add the custom domain `khuvuichoimio.com` after deployment and test `/api/health`, a test order, and `/admin`.

## Important
- Do not commit your admin password to GitHub.
- The branch labels and hours are initial content and should be checked against the final branch details before public launch.
