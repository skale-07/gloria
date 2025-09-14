# Gloria Landing Page

A polished, production-ready React landing page for Gloria — a gentle, non-invasive AI companion that helps people preserve, connect, and make sense of their most important life moments.

## Features

- **Modern Design**: Clean, accessible design with soft neutrals and hopeful accents
- **Responsive**: Fully responsive design that works on all devices
- **Accessible**: WCAG AA compliant with keyboard navigation and screen reader support
- **Performant**: Optimized for speed with lazy loading and reduced motion support
- **Interactive Demo**: Live demo section with mock AI story generation
- **Smooth Animations**: Tasteful micro-animations using Framer Motion
- **SEO Optimized**: Proper meta tags, structured data, and semantic HTML

## Tech Stack

- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **shadcn/ui** for UI components
- **Lucide React** for icons
- **Vite** for build tooling

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

4. **Preview production build:**
   ```bash
   npm run preview
   ```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components
│   ├── BadgeRow.tsx    # Trusted by badges
│   ├── IconCard.tsx    # Feature cards
│   ├── QuoteCard.tsx   # Testimonial cards
│   ├── SectionHeading.tsx # Section headers
│   └── Navbar.tsx      # Navigation
├── sections/           # Page sections
│   ├── Hero.tsx        # Hero section
│   ├── Primer.tsx      # What is Gloria
│   ├── HowItWorks.tsx  # 3-step process
│   ├── Demo.tsx        # Interactive demo
│   ├── WhyGloria.tsx   # Differentiators
│   ├── Privacy.tsx     # Privacy & safety
│   ├── Testimonials.tsx # Customer quotes
│   ├── FAQ.tsx         # Frequently asked questions
│   ├── CTASection.tsx  # Final call-to-action
│   └── Footer.tsx      # Footer
├── lib/
│   └── utils.ts        # Utility functions
├── App.tsx             # Main app component
├── main.tsx            # Entry point
└── index.css           # Global styles
```

## Design System

### Colors
- **Primary**: Blue (#278DCF) - Main brand color
- **Secondary**: Light blue (#5BA3D9) - Accent color
- **Background**: Off-white (#EFEFEF) - Page background
- **Text**: Dark gray (#1A6BA3) - Primary text

### Typography
- **Headings**: Playfair Display (serif)
- **Body**: Inter (sans-serif)

### Components
- **Cards**: Rounded corners (rounded-2xl), soft shadows
- **Buttons**: Rounded corners (rounded-xl), hover effects
- **Spacing**: Consistent rhythm with py-16/20 for sections

## Accessibility Features

- Semantic HTML structure
- Keyboard navigation support
- Screen reader compatibility
- High contrast mode support
- Reduced motion preferences
- Skip-to-content link
- Focus management
- Alt text for all images
- ARIA labels where needed

## Performance Optimizations

- Lazy loading for non-critical content
- Optimized images with proper sizing
- Font display optimization
- Reduced motion for users who prefer it
- Efficient animations with Framer Motion
- Minimal bundle size

## Analytics

The app includes a stub analytics system that logs events to the console. In production, you would integrate with a real analytics service.

Tracked events:
- CTA button clicks
- Demo form submissions
- Navigation interactions

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

This project is part of the Gloria memory management platform.
