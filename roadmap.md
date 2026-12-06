# Petals Crystal Store — Migration & Feature Roadmap

## Core Migration (from GitHub)
- [x] Enable Lovable Cloud database, RLS, grants, and seeded catalog
- [x] Port storefront components, assets, and API routes to TanStack Start
- [x] Verify zero build errors and live storefront rendering

## Admin & Storefront Features (from uploaded spec)
- [x] Dynamic Website Name in Admin Settings linked across every page & browser tab title
- [x] Currency Management in Admin Settings (default currency + toggle INR/USD/EUR/GBP on/off)
- [x] Product Ratings & Reviews ON/OFF toggle in Admin Settings
- [x] Manual Order / Devotee Booking form in Admin Orders tab
- [x] Customer Enable/Disable access toggle in Admin Customers tab
- [x] Dedicated `/login-admin` route
- [x] Anti-spam phone number validation on checkout (10-digit Indian mobile check, blocks repeated/sequential fake numbers)
- [x] Native Coupons & Discounts (Admin CRUD + checkout coupon code application)
- [x] CMS Posts & Pages manager in Admin + public API
- [x] Bulk CSV Export for Products in Admin
- [x] Verify build, tests, and browser rendering end-to-end

## Restore Authentication Options
- [x] Restore Google, Microsoft, and Lovable sign-in with admin visibility switches
- [ ] Add custom OIDC SSO later (owner deferred setup on 2026-12-06; keep the option off)
- [x] Restore optional authenticator enrollment and login verification
- [ ] Add typed emailed-code recovery after sender-domain setup (secure reset link sent to Yahoo; order@yadvi.com is bounce-blocked until 2027-01-04)
- [x] Verify authentication controls, tests, and preview
- [x] Enable real administrator access and changeable credentials (demo/demo rejected by password requirements)
- [x] Replace the bounced administrator address with vicky_8882002@yahoo.com and send its secure setup link
