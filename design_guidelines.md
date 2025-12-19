# Aethel Design Guidelines: Ultra-Luxury Romantic Date Orchestration Platform

## Design Philosophy
**"Digital Haute Couture"** — Inspired by Cartier and Tiffany & Co., the interface embodies refined elegance through restraint. Every element breathes. Nothing is rushed. The design whispers luxury rather than shouting it.

## Design Approach
**Reference-Based**: Drawing from luxury jewelry e-commerce (Cartier, Tiffany, Chopard) and premium lifestyle platforms (Net-A-Porter, Mr Porter). These references inform our approach to white space, refined interactions, and understated sophistication.

## Color Palette

### Foundation
- **Deep Navy**: #0A1628 - Primary dark tones, premium card backgrounds
- **Soft Cream/Ivory**: #FAF8F5 - Primary light background, creates breathing room
- **Muted Rose Gold**: #C4A484 - Accent for CTAs, borders, subtle highlights
- **Soft Blush**: #E8D5D0 - Tertiary accent, hover states, gentle emphasis

### Application Philosophy
- Avoid stark white (#FFFFFF) - always use soft cream
- Avoid pure black - use deep navy
- Rose gold sparingly - reserve for moments of significance
- Maintain low contrast for elegance (no harsh borders)

## Typography

### Font Selection (Google Fonts)
**Headings**: Cormorant Garamond (primary) or Playfair Display (alternative)
- Refined serif conveying heritage and sophistication
- Use Light (300) and Regular (400) weights only

**Body Text**: Inter or DM Sans
- Clean, modern sans-serif for clarity
- Use Light (300) for descriptions, Regular (400) for UI

### Type Scale & Hierarchy
- **Hero Titles**: text-6xl to text-7xl, font-light, tracking-tight, leading-tight
- **Section Headers**: text-4xl to text-5xl, font-light
- **Card Titles**: text-2xl to text-3xl, font-normal
- **Body Text**: text-base to text-lg, font-light, leading-relaxed
- **UI Elements**: text-sm, font-normal (sans-serif)
- **Captions**: text-xs, uppercase, tracking-widest, font-normal

## Layout System

### Spacing Primitives
Use Tailwind units: **4, 8, 12, 16, 24, 32, 48** (px-4, py-8, space-y-12, etc.)
- Generous breathing room is mandatory
- Section padding: py-24 to py-32 (desktop), py-12 to py-16 (mobile)
- Inter-element spacing: Favor 12, 16, 24 for luxurious feel

### Container Strategy
- Hero sections: Full-width with inner max-w-7xl
- Content sections: max-w-6xl, centered
- Text content: max-w-prose for optimal readability
- Cards/grids: px-4 to px-8 padding within containers

### Grid Systems
- **2-column**: For feature comparisons, split content
- **3-column**: Product/experience cards, feature highlights  
- **4-column**: Small cards, icons with descriptions
- Mobile: Always collapse to single column

## Component Library

### Navigation
**Header**: Minimal, floating on cream background
- Logo (left, refined serif logotype with rose gold accent)
- Navigation links (center, uppercase, tracking-wide, text-sm)
- User avatar + CTA (right)
- Sticky with subtle backdrop blur on scroll

### Cards & Containers
**Experience Cards**: Image-forward with generous padding
- Product image (3:4 aspect ratio)
- Title (serif, text-2xl)
- Subtitle/description (sans-serif, text-sm, muted)
- Price in rose gold, right-aligned
- Hover: Subtle elevation increase, no color change

**Information Cards**: Soft backgrounds (cream on white, navy on cream)
- Border: 1px solid rose gold (opacity 20%)
- Rounded corners: rounded-xl
- Internal padding: p-8 to p-12

### Buttons
**Primary CTA**: Rose gold background, cream text
- Padding: px-8 py-4
- Rounded: rounded-full
- Font: uppercase, tracking-wide, text-sm
- When on images: backdrop-blur-md with semi-transparent background
- No custom hover states - use component defaults

**Secondary**: Outline only (rose gold border), transparent background
- Same sizing as primary

### Forms
**Input Fields**: 
- Label above (uppercase, tracking-wide, text-xs, muted)
- Input: Large padding (px-6 py-4), rounded-lg
- Border: 1px soft gray, focus state subtle rose gold glow
- Helper text: Italic, text-xs, below field

### Icons
**Library**: Heroicons (outline style for refinement)
- Size: 20px to 24px standard
- Color: Match text color, never pure black
- Use sparingly - let white space speak

## Page-Specific Patterns

### Marketing/Landing Pages

**Hero Section**: 
- Full-width background image (luxury dinner setting, elegant couple, intimate ambiance)
- Overlay: subtle gradient (navy to transparent)
- Centered content: max-w-3xl
- H1 (text-7xl, font-light, cream color) + descriptive subtitle
- Single primary CTA with backdrop-blur
- Height: 85vh to 90vh

**Sections Structure** (5-8 comprehensive sections):
1. **How It Works** (3-column cards with numbered steps)
2. **Curated Experiences** (masonry or 3-column grid of experience categories)
3. **For Patrons** (2-column: description + visual, reversed layout)
4. **For Recipients** (2-column: visual + description, maintain asymmetry)
5. **Trust & Privacy** (centered content, icon grid for features)
6. **Testimonials** (2-column elegant quotes with attribution)
7. **Final CTA** (centered, full-width cream background section)
8. **Footer** (4-column: About, Features, Legal, Newsletter signup)

### Patron Dashboard
- Dark mode aesthetic (deep navy backgrounds)
- Date builder: Step indicator (rose gold progress bar)
- Experience selection: Large image cards (2-3 columns)
- Pricing summary: Sticky sidebar (desktop) or bottom sheet (mobile)

### Recipient Portal
- Light mode aesthetic (cream backgrounds)
- Profile setup: Single-column wizard with progress dots
- Dashboard: Mixed layout - hero stats + 2-column action cards
- Privacy controls: Prominent toggle switches with clear labels

## Images

### Hero Images
**Required**: Large, high-quality hero image for landing page
- Subject: Elegant dinner setting, sophisticated couple, luxury restaurant interior
- Treatment: Subtle overlay for text legibility
- Dimensions: Minimum 1920x1080, optimized for web

### Supporting Images
- **Experience Cards**: Professional photography of flowers, restaurants, activities
- **Lifestyle**: Candid moments of elegant dates (authentic, not stock-feeling)
- **Trust Section**: Abstract luxury imagery or subtle patterns
- **Testimonials**: Optional portrait photos (circular crop, subtle border)

All images: High-resolution, professionally lit, color-graded to match palette (warm, soft tones)

## Animations
Use with extreme restraint:
- **Fade-in**: Content on scroll (opacity transition, 400ms)
- **Micro-interactions**: Button hover (scale 1.02, 200ms)
- **Page transitions**: Smooth fade between wizard steps (300ms)
- **Avoid**: Parallax, elaborate scroll effects, loading spinners

## Accessibility
- Maintain WCAG AA contrast despite soft palette (test all text/background combinations)
- Focus states: Rose gold outline (2px, rounded)
- Skip to content link for screen readers
- ARIA labels for all interactive elements
- Keyboard navigation support throughout

## Trust & Privacy Indicators
- Subtle badges: "Encrypted" + lock icon
- Explanatory text: Italic, muted, text-sm below sensitive fields
- Privacy toggle: Clear on/off states with descriptive labels
- Secure payment: Logo lockup of payment providers (grayscale, aligned)