'use client';

import {
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  Clock3,
  DoorOpen,
  FileCheck2,
  GraduationCap,
  Laptop,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Megaphone,
  Settings,
  ShieldCheck,
  Target,
  Timer,
  UserRound,
  UserSearch,
  UsersRound,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '@/components/Avatar';
import { InstallButton } from '@/components/InstallButton';
import { Brand } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cx } from '@/lib/client';
import type { Role } from '@/lib/auth';

type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  mobileMenu?: boolean;
};

const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/staff', label: 'Staff', icon: UsersRound },
  { href: '/admin/locations', label: 'Locations & offices', shortLabel: 'Offices', icon: MapPin, mobileMenu: true },
  { href: '/admin/attendance', label: 'Attendance', icon: Clock3 },
  { href: '/admin/leaves', label: 'Leave requests', shortLabel: 'Leaves', icon: CalendarCheck2 },
  { href: '/admin/payroll', label: 'Salary sheet', shortLabel: 'Salary', icon: WalletCards, mobileMenu: true },
  { href: '/admin/holidays', label: 'Holidays', icon: CalendarDays, mobileMenu: true },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone, mobileMenu: true },
  { href: '/admin/jobs', label: 'Job openings', shortLabel: 'Jobs', icon: BriefcaseBusiness, mobileMenu: true },
  { href: '/admin/candidates', label: 'Candidates', icon: UserSearch, mobileMenu: true },
  { href: '/admin/onboarding', label: 'Onboarding', icon: ListChecks, mobileMenu: true },
  { href: '/admin/offboarding', label: 'Offboarding', icon: DoorOpen, mobileMenu: true },
  { href: '/admin/reviews', label: 'Performance', icon: Target, mobileMenu: true },
  { href: '/admin/trainings', label: 'Training', icon: GraduationCap, mobileMenu: true },
  { href: '/admin/assets', label: 'Assets', icon: Laptop, mobileMenu: true },
  { href: '/admin/documents', label: 'Documents', icon: FileCheck2, mobileMenu: true },
  { href: '/admin/settings', label: 'Company settings', shortLabel: 'Settings', icon: Settings },
  { href: '/admin/admins', label: 'Admins', icon: ShieldCheck, mobileMenu: true },
  { href: '/admin/profile', label: 'My profile', icon: UserRound, mobileMenu: true },
];

const STAFF_NAV: NavItem[] = [
  { href: '/staff', label: 'My day', icon: Timer },
  { href: '/staff/attendance', label: 'Attendance', icon: CalendarDays },
  { href: '/staff/leave', label: 'Leave', icon: CalendarCheck2 },
  { href: '/staff/workplace', label: 'Workplace', shortLabel: 'Workplace', icon: Megaphone },
  { href: '/staff/profile', label: 'Profile', icon: UserRound, mobileMenu: true },
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/admin' || href === '/staff') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  role,
  user,
  company,
  children,
}: {
  role: Role;
  user: { name: string; email: string; id?: number | null; image?: string | null };
  company?: { name: string; logo: string } | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const nav = role === 'admin' ? ADMIN_NAV : STAFF_NAV;
  const bottomNav = nav.filter((item) => !item.mobileMenu);
  const menuNav = nav.filter((item) => item.mobileMenu);
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointer(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/login';
    }
  }

  return (
    <div className="shell">
      <style>{`
        .avatar-menu-wrap { position: relative; display: inline-flex; }
        .avatar-menu-button {
          display: inline-flex; padding: 0; border: 0; border-radius: 50%;
          background: transparent; cursor: pointer; line-height: 0;
        }
        .avatar-menu { max-height: min(72vh, 560px); overflow-y: auto; min-width: 190px; }
        .avatar-menu .theme-menu-item { text-decoration: none; }
        .logo-mark-custom { object-fit: contain; background: #fff; border-radius: 13px; padding: 3px; }
        .brand-company { max-width: 175px; overflow: hidden; text-overflow: ellipsis; }
        .side-legal { display: flex; flex-wrap: wrap; gap: 5px 8px; padding: 0 10px 8px; font-size: 11.5px; line-height: 1.4; }
        .side-legal a { color: var(--side-muted, rgba(236, 241, 252, 0.62)); text-decoration: none; }
        .side-legal a:hover { color: #fff; text-decoration: underline; }
        .side-legal span { color: rgba(236, 241, 252, 0.35); }
      `}</style>
      <aside className="sidebar">
        <div className="side-decor side-decor-one" aria-hidden="true" />
        <div className="side-decor side-decor-two" aria-hidden="true" />
        <div className="sidebar-inner">
          <Brand theme="dark" subtitle={role === 'admin' ? 'HR workspace' : 'Your work space'} name={company?.name} logo={company?.logo} />
          <p className="side-kicker">{role === 'admin' ? 'Manage' : 'My work'}</p>
          <nav className="side-nav" aria-label="Main navigation">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cx('side-link', active && 'active')}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={19} strokeWidth={active ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="side-bottom">
            <div className="side-legal" aria-label="Legal">
              <Link href="/privacy">Privacy</Link><span>·</span><Link href="/terms">Terms</Link><span>·</span><Link href="/security">Security</Link>
            </div>
            <InstallButton />
            <div className="side-user">
              <Avatar name={user.name} seed={user.id ?? user.email} src={user.image} size="sm" />
              <div className="side-user-text">
                <strong>{user.name}</strong>
                <span>{role === 'admin' ? 'Administrator' : 'Staff'}</span>
              </div>
              <button type="button" className="side-logout" onClick={logout} disabled={loggingOut} aria-label="Sign out" title="Sign out">
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <header className="mobile-top">
        <Brand name={company?.name} logo={company?.logo} subtitle="HR workspace" />
        <div className="mobile-top-actions">
          <ThemeToggle compact />
          <InstallButton compact />
          <button type="button" className="icon-btn" onClick={logout} disabled={loggingOut} aria-label="Sign out">
            <LogOut size={18} />
          </button>
          <div className="avatar-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="avatar-menu-button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <Avatar name={user.name} seed={user.id ?? user.email} src={user.image} size="sm" />
            </button>
            {menuOpen ? (
              <div className="theme-menu avatar-menu" role="menu">
                {menuNav.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      className={cx('theme-menu-item', active && 'active')}
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="main">{children}</main>
      <div className="theme-floating">
        <ThemeToggle compact />
      </div>

      <nav className="bottom-nav" aria-label="Main navigation">
        {bottomNav.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx('bottom-link', active && 'active')}
              aria-current={active ? 'page' : undefined}
            >
              <span className="bottom-icon">
                <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span>{item.shortLabel || item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
