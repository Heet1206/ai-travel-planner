"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Menu, Plane, X } from "lucide-react";
import AccountNav from "./account-nav";
import ThemeSwitcher from "./theme-switcher";

export default function SiteHeader({
  showHomeAnchorLinks = false,
}: {
  showHomeAnchorLinks?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <Link href="/" className="brand">
        <span className="brand-icon">
          <Plane size={23} />
        </span>
        <span>
          Trip<span className="brand-highlight">Wise</span>
        </span>
      </Link>

      <nav
        className={menuOpen ? "nav-links mobile-open" : "nav-links"}
        aria-label="Main navigation"
        id="main-navigation"
      >
        {showHomeAnchorLinks ? (
          <>
            <a href="#home" onClick={() => setMenuOpen(false)}>
              Home
            </a>
            <a href="#field-notes" onClick={() => setMenuOpen(false)}>
              Field notes
            </a>
            <a href="#destinations" onClick={() => setMenuOpen(false)}>
              Destinations
            </a>
            <a href="#features" onClick={() => setMenuOpen(false)}>
              Our approach
            </a>
          </>
        ) : (
          <>
            <Link
              href="/"
              className="nav-back-home"
              onClick={() => setMenuOpen(false)}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Home
            </Link>
            <Link href="/#planner" onClick={() => setMenuOpen(false)}>
              Plan a trip
            </Link>
          </>
        )}
        <AccountNav onNavigate={() => setMenuOpen(false)} />
      </nav>

      <ThemeSwitcher />

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls="main-navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>
    </header>
  );
}
