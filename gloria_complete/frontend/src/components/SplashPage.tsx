import React from 'react';
import { Navbar } from './Navbar';
import { Hero } from '../sections/Hero';
import { Primer } from '../sections/Primer';
import { HowItWorks } from '../sections/HowItWorks';
import { Demo } from '../sections/Demo';
import { WhyGloria } from '../sections/WhyGloria';
import { Privacy } from '../sections/Privacy';
import { Testimonials } from '../sections/Testimonials';
import { FAQ } from '../sections/FAQ';
import { CTASection } from '../sections/CTASection';
import { Footer } from '../sections/Footer';

export function SplashPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <Primer />
      <HowItWorks />
      <Demo />
      <WhyGloria />
      <Privacy />
      <Testimonials />
      <FAQ />
      <CTASection />
      <Footer />
    </div>
  );
}
