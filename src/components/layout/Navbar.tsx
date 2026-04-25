import React, { useState } from 'react';
import { Search, Star, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { name: 'Projects', href: '#projects' },
  { name: 'Contact', href: '#contact' },
  { name: 'Technology', href: '#technology' },
  { name: 'Blog', href: '#blog' },
  { name: 'Experience', href: '#experience' },
  { name: 'Services', href: '#services' },
];

export const Navbar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container  max-w-6xl mx-auto px-4 md:px-8">
        <nav className="flex h-13 items-center justify-between">

          {/* Logo Section */}
          <div className="flex-shrink-0 flex items-center gap-4">
            {/* The icons from the screenshot are placed near the logo or on the right. We place them here to match the visual if it was left-aligned, otherwise we can move them right. Assuming right-aligned icons for standard UX, but wait, the screenshot crop had icons on the left. Let's put logo on left. */}
            <a
              href="/"
              className="flex items-center"
            >
              <img
                src="/logo-Black.png"
                alt="LOGO"
                className="h-8 w-auto object-contain dark:invert"
              />
            </a>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.name}
              </a>
            ))}
          </div>

          {/* Action Icons - Desktop */}
          <div className="hidden md:flex md:items-center md:gap-6">
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center rounded-full border border-transparent hover:border-border p-2"
              aria-label="Toggle Theme or Favorite"
            >
              <Star className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center rounded-full border border-transparent hover:border-border p-2"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center md:hidden gap-4">
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-background">
          <div className="space-y-4 px-4 pb-6 pt-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="block text-base font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.name}
              </a>
            ))}
            <div className="pt-4 border-t border-border">
              <button className="flex items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
                <Star className="h-5 w-5" />
                Favorite / Theme
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
