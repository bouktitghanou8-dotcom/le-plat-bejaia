---
name: Gourmet Béjaïa
colors:
  surface: '#fff8f6'
  surface-dim: '#efd5ca'
  surface-bright: '#fff8f6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#fff1eb'
  surface-container: '#ffeae1'
  surface-container-high: '#fee3d8'
  surface-container-highest: '#f8ddd2'
  on-surface: '#261812'
  on-surface-variant: '#5a4136'
  inverse-surface: '#3d2d26'
  inverse-on-surface: '#ffede6'
  outline: '#8e7164'
  outline-variant: '#e2bfb0'
  surface-tint: '#a04100'
  primary: '#a04100'
  on-primary: '#ffffff'
  primary-container: '#ff6b00'
  on-primary-container: '#572000'
  inverse-primary: '#ffb693'
  secondary: '#b7102a'
  on-secondary: '#ffffff'
  secondary-container: '#db313f'
  on-secondary-container: '#fffbff'
  tertiary: '#0062a1'
  on-tertiary: '#ffffff'
  tertiary-container: '#059eff'
  on-tertiary-container: '#003357'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbcc'
  primary-fixed-dim: '#ffb693'
  on-primary-fixed: '#351000'
  on-primary-fixed-variant: '#7a3000'
  secondary-fixed: '#ffdad8'
  secondary-fixed-dim: '#ffb3b1'
  on-secondary-fixed: '#410007'
  on-secondary-fixed-variant: '#92001c'
  tertiary-fixed: '#d0e4ff'
  tertiary-fixed-dim: '#9ccaff'
  on-tertiary-fixed: '#001d35'
  on-tertiary-fixed-variant: '#00497b'
  background: '#fff8f6'
  on-background: '#261812'
  surface-variant: '#f8ddd2'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '800'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.3'
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Be Vietnam Pro
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-bold:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1.2'
  label-sm:
    fontFamily: Be Vietnam Pro
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1.2'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  container-max: 1280px
  gutter: 24px
---

## Brand & Style
This design system is built to evoke hunger, speed, and local hospitality. The brand personality is **Energetic, Welcoming, and Appetizing**, bridging the gap between modern tech and the rich culinary culture of Béjaïa. 

The design style follows a **Modern / Corporate** aesthetic with a heavy focus on **Soft Tactility**. It uses high-quality food photography paired with generous whitespace to ensure the interface never feels cluttered. The UI is designed to feel as fresh as the ingredients being delivered, using subtle depth to guide the user's eye toward the most delicious options.

## Colors
The palette is dominated by **Vibrant Orange**, chosen to stimulate appetite and signal urgency/action. **Deep Red** serves as a secondary accent for highlighting special offers, loyalty rewards, or critical alerts. 

The background strategy uses a "Paper and Stone" approach: pure White for the primary cards and containers where food is showcased, and a very light gray (`#F8F9FA`) for the page background to provide a soft contrast. This ensures that the primary brand colors pop without causing visual fatigue.

## Typography
The typography utilizes **Plus Jakarta Sans** for headings to provide a friendly, rounded, and contemporary feel that scales beautifully. For body text and functional labels, **Be Vietnam Pro** is used to maintain high readability and a warm, approachable tone.

Hierarchy is strictly enforced: large, bold headers in French (e.g., "Découvrez les délices de Béjaïa") lead the user, while lighter weights are reserved for descriptions and nutritional info.

## Layout & Spacing
The layout follows a **12-column Fixed Grid** for desktop, centering the content at a maximum width of 1280px to maintain focus. A 4px baseline grid ensures vertical rhythm.

Spacing is generous around food imagery to allow the products to "breathe." Margins between menu categories are set to `xl` (48px) to create clear section breaks, while items within a category use `md` (16px) spacing to feel related.

## Elevation & Depth
This design system uses **Ambient Shadows** to create a sense of physical layers. Shadows are never pure black; they are tinted with the primary orange or a deep neutral to keep the UI looking "appetizing" and warm.

- **Level 1 (Resting Cards):** Very soft, wide blur (Y: 4px, Blur: 20px, 5% Opacity).
- **Level 2 (Hover/Active):** Slightly deeper (Y: 8px, Blur: 24px, 10% Opacity) to invite interaction.
- **Level 3 (Modals/Cart):** High elevation with a backdrop blur (Glassmorphism light) to focus the user on the final checkout steps.

## Shapes
In line with the 8-12px requirement, the base roundedness is set to `0.5rem` (8px). 

- **Small Components (Buttons, Inputs):** 8px radius for a precise but friendly feel.
- **Large Components (Food Cards, Promo Banners):** 12px or 16px radius to emphasize softness and comfort.
- **Interactive Icons:** Circular containers to contrast against the rectangular grid.

## Components

### Buttons
- **Primary:** Vibrant Orange background, White text, 8px border radius. Bold typography.
- **Secondary:** White background, Vibrant Orange border (2px), Orange text.
- **Icon Buttons:** Circular with a subtle gray background (`#F8F9FA`).

### Cards (Le Plat)
Food items are housed in white cards with Level 1 shadows. The image should occupy the top 60% of the card with no padding, while the title, price, and "Ajouter" button sit in a padded area below.

### Chips (Les Tags)
Used for cuisines (e.g., "Traditionnel", "Pizza", "Sain"). Pill-shaped, light gray background, dark text. When active, they switch to the Primary Orange.

### Input Fields
Soft gray backgrounds with a 1px border that turns Orange on focus. Labels are always visible above the field in `label-bold` style.

### Specific Components for Béjaïa
- **Delivery Tracker:** A vertical timeline using the Primary Orange to show the route from the restaurant to the user's specific neighborhood in Béjaïa.
- **Promo Badge:** A Deep Red corner ribbon for "Offre Spéciale" or "Remise".