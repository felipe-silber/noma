---
name: MESA Gastronomic Diary
colors:
  surface: '#fdf9f5'
  surface-dim: '#ddd9d6'
  surface-bright: '#fdf9f5'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f3ef'
  surface-container: '#f1ede9'
  surface-container-high: '#ebe7e4'
  surface-container-highest: '#e5e2de'
  on-surface: '#1c1c19'
  on-surface-variant: '#544244'
  inverse-surface: '#31302e'
  inverse-on-surface: '#f4f0ec'
  outline: '#877273'
  outline-variant: '#dac0c2'
  surface-tint: '#9a414f'
  primary: '#5d1223'
  on-primary: '#ffffff'
  primary-container: '#7b2938'
  on-primary-container: '#ff95a3'
  inverse-primary: '#ffb2ba'
  secondary: '#99452d'
  on-secondary: '#ffffff'
  secondary-container: '#ff9477'
  on-secondary-container: '#762b16'
  tertiary: '#00381b'
  on-tertiary: '#ffffff'
  tertiary-container: '#00512a'
  on-tertiary-container: '#7dc391'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffd9dc'
  primary-fixed-dim: '#ffb2ba'
  on-primary-fixed: '#400011'
  on-primary-fixed-variant: '#7c2a39'
  secondary-fixed: '#ffdbd1'
  secondary-fixed-dim: '#ffb5a1'
  on-secondary-fixed: '#3b0900'
  on-secondary-fixed-variant: '#7b2e19'
  tertiary-fixed: '#abf3bd'
  tertiary-fixed-dim: '#90d6a3'
  on-tertiary-fixed: '#00210e'
  on-tertiary-fixed-variant: '#02522b'
  background: '#fdf9f5'
  on-background: '#1c1c19'
  surface-variant: '#e5e2de'
  bordeaux: '#7B2938'
  paper-cream: '#FBF7F3'
  charcoal-ink: '#282324'
  divider-silk: '#E8E0DA'
typography:
  display-hero:
    fontFamily: Fraunces
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 52px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Fraunces
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Fraunces
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Fraunces
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.1em
  meta-data:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  meta-caps:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 12px
    letterSpacing: 0.08em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 12px
  margin-mobile: 16px
  margin-desktop: 48px
  stack-sm: 8px
  stack-md: 16px
  divider-weight: 0.5px
---

## Brand & Style

This design system is inspired by the curated, high-density aesthetic of professional film archives and editorial journals. The brand personality is intellectual, obsessive, and sophisticated, targeting the "gastronomic enthusiast" who treats dining as a form of cultural study. 

The design style is a hybrid of **Modern Editorial** and **High-Density Minimalism**. It moves away from the bubbly, spacious "SaaS" look toward a "Social Light" interface that prioritizes information density and typographic contrast. It evokes the feeling of a well-worn field notes diary or a high-end menu—utilitarian yet deeply refined. The interface should feel like high-quality paper, with every element serving a deliberate purpose in the storytelling of a meal.

## Colors

The palette is rooted in the "Bordeaux" (#7B2938) accent, used with clinical precision for ratings, highlights, and critical interaction points. The primary surface is "Paper Cream" (#FBF7F3), providing a high-quality tactile feel that is softer than digital white but more sophisticated than beige. 

Typography is rendered in "Charcoal Ink" (#282324) to ensure high contrast without the harshness of pure black. Secondary accents like Coral are used sparingly for discovery states. Dividers and structural lines use a faint "Divider Silk" (#E8E0DA) at low weights to maintain a clean, organized grid.

## Typography

This system relies on extreme contrast between the expressive **Fraunces** serif and the utilitarian **Inter** sans-serif. 

**Fraunces** is the "voice" of the entry—used for restaurant titles, ratings, and hero statements. 
**Inter** is the "data"—used for descriptions, UI controls, and all metadata.

A strict rule for this design system is the use of **All-Caps** for all labels and metadata (Categories, Dates, Location tags, Stats). This creates an archival, database-like feel. Line heights are kept tighter than typical modern web standards to facilitate higher information density.

## Layout & Spacing

The layout is a **Fixed Grid** model optimized for high density. Rather than wide-open spaces, we use deliberate, tight gutters (12px) to pack more information onto the screen, mimicking the "Poster Grid" layout of film databases.

- **Mobile:** 4-column grid, 16px margins.
- **Desktop:** 12-column grid, centered, 1024px max-width to maintain a readable editorial column.

Use **0.5px dividers** to separate entries. These should be subtle "Divider Silk" lines that provide structure without creating heavy visual boxes. Whitespace should be used strategically to group related metadata tightly, while leaving larger gaps between distinct "Journal Entries."

## Elevation & Depth

Depth is achieved through **Tonal Layering** and **Fine Outlines**, never through drop shadows.

- **Base Layer:** Paper Cream (#FBF7F3).
- **Interactive Layer:** Pure White (#FFFFFF) with a 0.5px or 1px border.
- **Structural Depth:** Use "surface-dim" or slight tonal shifts to differentiate the header from the content.

Elements should feel flat and printed on the page. If an element is "raised" (like a modal), it is defined by a crisp border and a background blur rather than a shadow. This reinforces the archival, tactile paper aesthetic.

## Shapes

To differentiate from "generic" AI or social interfaces, this system uses **sharper corners**. 

- **Cards & Primary Containers:** Use a strict 4px (rounded-sm) or 6px radius.
- **Buttons:** Rectangular with minimal rounding (4px). Avoid pills.
- **Images:** "Poster" style images should have very small (4px) or even 0px corners to look like physical prints.

Avoid circular avatars where possible; use "squircled" frames or sharp-cornered squares to maintain the architectural consistency of the grid.

## Components

### Buttons
Buttons are rectangular and functional. **Primary Buttons** use the Bordeaux background with white `label-caps` text. **Secondary Buttons** use a 0.5px Charcoal border. Avoid large, bubbly padding; use a compact 8px/16px padding ratio.

### Entry Cards ("Posters")
Redesigned to mimic film posters. The image is the hero, with the rating (Bordeaux serif) overlaid or tucked immediately below. Metadata (Location, Date, Price) is grouped in a dense block using `meta-caps` typography. The card itself has no shadow and uses a 0.5px border only if it needs to sit on a non-contrasting background.

### Inputs
Fields are simple rectangles with 0.5px borders. Focus states are indicated by a weight increase to 1px in Bordeaux. Labels always sit above the field in `label-caps`.

### Ratings
The signature component. Use the Bordeaux color and Fraunces font. For star/icon-based ratings, use a 1:1 scale where the icon size matches the `headline-md` height.

### Dividers
Use 0.5px horizontal rules in `#E8E0DA`. In long-form text or list views, these lines should span the full container width to create a "ledger" or "logbook" effect.

### Lists & Feed
Information density is prioritized. Usernames in `body-md` (bold), followed immediately by the rating and restaurant name in `headline-md`. Description text uses `body-md` with no extra paragraph spacing before the metadata row.