import React from 'react';
import { Link, Mail } from 'lucide-react';

const FOOTER_LINKS = {
  projects: [
    { name: 'Enterprise Portal', href: '#' },
    { name: 'E-commerce Platform', href: '#' },
    { name: 'SaaS Dashboard', href: '#' },
  ],
  services: [
    { name: 'UI/UX Design', href: '#' },
    { name: 'Frontend Development', href: '#' },
    { name: 'System Architecture', href: '#' },
  ],
  resources: [
    { name: 'Blog', href: '#' },
    { name: 'Technology Stack', href: '#' },
    { name: 'Experience', href: '#' },
  ],
};

const SOCIAL_LINKS = [
  { icon: Link, href: '#', label: 'GitHub' },
  { icon: Link, href: '#', label: 'Twitter' },
  { icon: Link, href: '#', label: 'LinkedIn' },
  { icon: Mail, href: '#', label: 'Email' },
];

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border bg-background pt-16 pb-8">
      <div className="container mx-auto max-w-6xl px-4 md:px-8">
        
        {/* Top Logo Section */}
        <div className="mb-6">
          <a href="/" className="inline-flex items-center">
            <img
              src="/logo-Black.png"
              alt="LOGO"
              className="h-8 w-auto object-contain dark:invert"
            />
          </a>
        </div>

        {/* Links Table (Grid) */}
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 md:grid-cols-4 lg:gap-16">
          
          {/* Bio & Socials */}
          <div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              Crafting premium, enterprise-grade web applications with a focus on sophisticated design,
              scalable architecture, and exceptional user experience.
            </p>
            <div className="flex items-center gap-4">
              {SOCIAL_LINKS.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Links Sections */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-foreground mb-2">
              Projects
            </h3>
            <ul className="space-y-2">
              {FOOTER_LINKS.projects.map((link) => (
                <li key={link.name}>
                  <a href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-sm font-semibold text-foreground mb-2">
              Services
            </h3>
            <ul className="space-y-2">
              {FOOTER_LINKS.services.map((link) => (
                <li key={link.name}>
                  <a href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-sm font-semibold text-foreground mb-2">
              Resources
            </h3>
            <ul className="space-y-2">
              {FOOTER_LINKS.resources.map((link) => (
                <li key={link.name}>
                  <a href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-16 flex flex-col items-center justify-between border-t border-border pt-4 sm:flex-row gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Modther Abdalhag. All rights reserved.
          </p>
          <div className="flex gap-6 flex-wrap justify-center">
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
