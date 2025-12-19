# Aethel - Romantic Date Orchestration Platform

## Overview
Aethel is a privacy-first platform for organizing romantic dates. It enables men ("patrons") to plan perfect date experiences while protecting women's ("recipients") sensitive data like addresses and sizes.

## Current State
- Landing page with dual user paths (patron/recipient)
- **Mandatory registration system**: New users must complete phone, email, birth date, and gender before accessing main features
- Recipient dashboard: private profile with sizes, preferences, addresses, wishlist, and safety controls
- Patron dashboard: date session management, recipient linking via share codes
- Privacy-first architecture: patrons never see recipient addresses or sizes directly
- Russian language interface with neo-romantic design aesthetic
- **All notifications via Telegram only** (no SMS/email channels)
- Shopping cart system for selecting date items before checkout

## Security Features
- **Locked registration fields**: Phone, email, birth date, and gender are immutable after registration (unless user is admin)
- **Server-side validation**: All registration data validated on backend (phone format, email regex, age 18+, future date prevention)
- **profileCompleted flag protection**: Cannot be modified by client requests
- **isAdmin flag protection**: Cannot be modified by client requests directly
- **Admin system**: Bootstrap admin (trkrvmr@gmail.com) gets admin rights on first registration only
- Privacy scoping in storage layer for sensitive recipient data

## Admin System
- **Bootstrap admin**: trkrvmr@gmail.com automatically becomes admin during first registration (only if no admins exist)
- **Admin privileges**:
  - Can edit their own locked fields (phone, email, birthDate, gender) even after registration
  - Can grant/revoke admin rights to other users via `/api/admin/privileges`
  - Can grant/revoke partner status to users via `/api/admin/set-partner-status`
  - Cannot remove their own admin rights if they are the last admin
- **Admin endpoints**:
  - `GET /api/admin/users` - List all admins
  - `POST /api/admin/privileges` - Grant/revoke admin rights (body: { targetUserId, makeAdmin: boolean })
  - `GET /api/admin/find-user?email=...` - Find user by email
  - `POST /api/admin/set-partner-status` - Grant/revoke partner status (body: { userId, isPartner: boolean })
  - `GET /api/admin/partner-users` - List all partner users

## Partner System
- **Partner status**: Users with `isPartner=true` can access the Partner Dashboard
- **Access control**: Partner Dashboard visible to admins and partners via "Партнерская" tab in sidebar
- **Partner features**:
  - Statistics dashboard (monthly earnings, orders, average check, ratings)
  - Order management (accept, process, complete, cancel)
  - Finance tracking (earnings, payouts, balance)
  - Review management (view and respond to product reviews)
  - Shop profile settings (contact info, bank details, legal info)
- **Commission**: Default 15%, configurable per partner

## Design Philosophy
**"Neo-Romanticism in the Digital Age"** - Balances luxury private club aesthetics with premium app interface. Key colors:
- **Night Indigo**: #0F1A2B (dark backgrounds for patron portal)
- **Ivory**: #F8F5F0 (light backgrounds for recipient portal)  
- **Muted Ruby**: #B03060 (CTAs, accents)
- **Gold/Bronze**: #FFD700, #CD7F32 (premium indicators)

## Tech Stack
- **Frontend**: React + TypeScript + Vite
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Styling**: Tailwind CSS + shadcn/ui components
- **Auth**: Replit Auth (OIDC)
- **Fonts**: Bebas Neue (headings), Playfair Display (body), Inter (UI)

## Project Structure
```
client/src/
  components/
    registration-form.tsx - Mandatory registration modal for new users
  pages/
    home.tsx              - Landing page with dual user paths
    recipient-dashboard.tsx - Recipient profile, wishlist, safety controls
    patron-dashboard.tsx  - Date planning, session management
    partner-dashboard.tsx - Partner cabinet (stats, orders, reviews, finances)
  hooks/
    use-auth.ts           - Authentication hook
    use-toast.ts          - Toast notifications

server/
  routes.ts               - API endpoints for both user types
  storage.ts              - Database operations with privacy scoping
  db.ts                   - Database connection

shared/
  schema.ts               - Database models (profiles, sessions, options, etc.)
  models/auth.ts          - User and session models
```

## Key Features

### For Recipients (Women)
- Private profile with sizes, preferences, dietary restrictions
- Encrypted address storage (home/work)
- Share code to link with partners
- Wishlist management
- Freeze surprises toggle
- Taxi request button for safety

### For Patrons (Men)
- Link to recipient via share code (never sees address/sizes)
- Date builder wizard with curated options
- Single payment for complete experience
- Session history and tracking

## API Endpoints
- `GET/PATCH /api/user-profile` - User base profile
- `POST /api/register-profile` - Complete mandatory registration (phone, email, birthDate, gender)
- `GET/PATCH /api/recipient-profile` - Recipient private data
- `GET/PATCH /api/patron-profile` - Patron data
- `GET /api/recipient/lookup/:code` - Find recipient by share code
- `GET/POST/DELETE /api/wishlist` - Wishlist management
- `GET /api/experience-options` - Curated date options
- `GET/POST/PATCH /api/date-sessions` - Date session CRUD
- `POST /api/date-sessions/:id/options` - Add options to session
- `GET/PATCH /api/notifications` - User notifications
- `POST /api/taxi-request/:sessionId/confirm` - Safety taxi feature
- `GET/POST /api/admin/scenarios` - Scenario management (admin only)
- `PATCH/DELETE /api/admin/scenarios/:id` - Update/delete scenario (admin only)
- `GET/POST /api/admin/scenario-categories` - Category management (admin only)
- `DELETE /api/admin/scenario-categories/:id` - Delete category (admin only)
- `GET/POST /api/admin/boxes` - Box (date template) management (admin only)
- `PATCH/DELETE /api/admin/boxes/:id` - Update/delete box (admin only)
- `GET/POST /api/admin/partners` - Partner management (admin only)
- `PATCH/DELETE /api/admin/partners/:id` - Update/delete partner (admin only)
- `GET /api/partner/stats` - Partner statistics (partner/admin only)
- `GET/POST /api/partner/profile` - Partner shop profile (partner/admin only)
- `GET/PATCH /api/partner/orders` - Partner orders management (partner/admin only)
- `GET /api/partner/finance` - Partner finance transactions (partner/admin only)
- `GET /api/partner/balance` - Partner balance (partner/admin only)
- `GET /api/partner/reviews` - Partner product reviews (partner/admin only)
- `POST /api/partner/reviews/:id/respond` - Respond to review (partner/admin only)

## Database Tables
- `user_profiles` - Base user info (includes isAdmin, isPartner flags)
- `recipient_profiles` - Private sizes, addresses, preferences
- `patron_profiles` - Billing info, linked recipients
- `wishlist_items` - Recipient wish items
- `experience_options` - Curated services (dress, flowers, restaurant, etc.)
- `date_templates` - Pre-made date packages
- `date_sessions` - Active date planning sessions
- `date_session_options` - Options selected for a session
- `notifications` - User notifications
- `taxi_requests` - Safety taxi feature tracking
- `scenarios` - Date scenarios with min/max price, category, availability
- `scenario_categories` - Categories for organizing scenarios (name, slug, displayOrder)
- `partners` - Partner companies (name, description, logoUrl, websiteUrl, category)
- `partner_shop_profiles` - Detailed partner shop info (bank details, legal, contact)
- `partner_orders` - Orders fulfilled by partners
- `partner_finance_transactions` - Partner earnings and payouts
- `partner_product_reviews` - Reviews on partner products

## Future Enhancements
- **Payment Integration**: Stripe integration needed for checkout (use Replit's Stripe connector)
- Date builder wizard UI with step-by-step flow
- Partner API integrations (florists, restaurants, transport)
- Real-time notifications via WebSocket
- Admin panel for option management

## Development Commands
- `npm run dev` - Start development server
- `npm run db:push` - Push schema to database
