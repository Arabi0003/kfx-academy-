export interface NavItem {
  label: string;
  to: string;
  end?: boolean;
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

export const NAV_HOME: NavItem[] = [
  { label: 'Home', to: '/', end: true },
  { label: 'About', to: '/about' },
];

export const NAV_ACADEMY: NavItem[] = [
  { label: 'Education', to: '/education' },
  { label: 'Methodology', to: '/methodology' },
  { label: 'Market Insights', to: '/market-insights' },
  { label: 'Free Signals', to: '/signals' },
  { label: 'Mentorship', to: '/mentorship' },
];

export const NAV_MID: NavItem[] = [
  { label: 'Community', to: '/community' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Partners', to: '/partnerships' },
];

export const NAV_FOUNDER: NavItem[] = [
  { label: 'Founder Profile', to: '/founder', end: true },
  { label: 'Professional Journey', to: '/founder/journey' },
  { label: 'Trading Experience', to: '/founder/experience' },
  { label: 'Brand and Vision', to: '/founder/vision' },
];

export const NAV_END: NavItem[] = [{ label: 'Contact', to: '/contact' }];

export const NAV_MOBILE_GROUPS: NavGroup[] = [
  { items: NAV_HOME },
  { title: 'Academy', items: NAV_ACADEMY },
  { title: 'Community', items: NAV_MID },
  { title: 'Founder', items: NAV_FOUNDER },
  { items: NAV_END },
];

export const LEGAL_LINKS: NavItem[] = [
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms and Conditions', to: '/terms' },
  { label: 'Financial Risk Disclaimer', to: '/risk-disclaimer' },
];


// Desktop navigation groups. These reuse the same links as the mobile menu.
export const NAV_TREE = [
  { label: 'Explore', items: NAV_HOME },
  { label: 'Academy', items: NAV_ACADEMY },
  { label: 'Community', items: NAV_MID },
  { label: 'Founder', items: NAV_FOUNDER },
  { label: 'Contact', items: NAV_END },
];


// Grouped navigation: desktop dropdown bar and mobile accordion share these groups.
export interface NavDropGroup {
  label: string;
  items: NavItem[];
}

export const NAV_DESKTOP_GROUPS: NavDropGroup[] = [
  {
    label: 'Home',
    items: [
      { label: 'Home', to: '/', end: true },
      { label: 'About Us', to: '/about' },
      { label: 'Contact', to: '/contact' },
    ],
  },
  { label: 'Academy', items: NAV_ACADEMY },
  { label: 'Community', items: NAV_MID },
  { label: 'Founder', items: NAV_FOUNDER },
];

export const NAV_LOGIN: NavItem[] = [
  { label: 'Login', to: '/login' },
  { label: 'Create account', to: '/sign-up' },
];

export function isNavActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}
