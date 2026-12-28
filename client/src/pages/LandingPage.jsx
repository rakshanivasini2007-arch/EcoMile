import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  FileSpreadsheet,
  Globe2,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trophy,
  Building2,
  GraduationCap,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import CarbonPreviewWidget from '../components/CarbonPreviewWidget';
import { useAuth } from '../context/AuthContext';

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: MapPin,
    title: 'Log or compare your route',
    description:
      'Enter origin, destination, and distance. Instantly compare CO2, ₹ cost, and EcoPoints across petrol car, motorbike, bus, metro, EV, cycling, and walking.',
  },
  {
    step: '02',
    icon: BarChart3,
    title: 'Verify impact automatically',
    description:
      'Every trip calculates carbon emitted and avoided on the server against live, admin-configurable emission factors—audit-ready and tamper-proof.',
  },
  {
    step: '03',
    icon: Trophy,
    title: 'Earn streaks, perks & ESG reports',
    description:
      'Build green commute streaks, climb the campus leaderboard, redeem EcoPoints for EV charging or canteen coupons, and export CSV reports in one click.',
  },
];

const FEATURES = [
  {
    icon: Leaf,
    title: 'Live Carbon Telemetry',
    text: 'Track kg CO2 emitted vs. petrol baseline, tree equivalents, and monthly reduction goals.',
  },
  {
    icon: Sparkles,
    title: 'Server-Verified EcoPoints',
    text: 'Tamper-proof reward points engine incentivizes public transit, EV pools, and active travel.',
  },
  {
    icon: FileSpreadsheet,
    title: 'One-Click CSV Reporting',
    text: 'Download filtered trip logs and summary totals formatted for Scope 3 commuting audits.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Admin Control',
    text: 'Sustainability teams customize kg CO2/km factors and track org-wide adoption live.',
  },
];

const PLANS = [
  {
    name: 'Individual Commuter',
    price: '₹0',
    period: 'forever',
    tagline: 'For daily commuters cutting emissions & earning perks.',
    icon: Leaf,
    highlighted: false,
    cta: 'Start Free',
    features: [
      'Unlimited trip logging & route comparator',
      'Weekly & monthly CO2 analytics dashboard',
      'Green streaks, badges & leaderboard access',
      'CSV sustainability report exports',
    ],
  },
  {
    name: 'University Campus',
    price: '₹18,000',
    period: '/ month',
    tagline: 'Built for green campuses & student clubs up to 5,000 riders.',
    icon: GraduationCap,
    highlighted: true,
    cta: 'Launch Campus Pilot',
    features: [
      'Everything in Commuter, plus campus leaderboards',
      'Canteen, transit & hostel perk redemptions',
      'Department-wise carbon challenge dashboards',
      'Customizable campus emission factors',
    ],
  },
  {
    name: 'Corporate Scope 3',
    price: '₹49,000',
    period: '/ month',
    tagline: 'Enterprise commute decarbonization & ESG compliance.',
    icon: Building2,
    highlighted: false,
    cta: 'Request Demo',
    features: [
      'Multi-office analytics & role-based admin portal',
      'Audit-ready Scope 3 Category 7 exports',
      'EV fast-charging credit & transit subsidies',
      'Dedicated sustainability advisor & SLA',
    ],
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-emerald-700">
              How It Works
            </a>
            <a href="#features" className="transition-colors hover:text-emerald-700">
              Platform
            </a>
            <a href="#pricing" className="transition-colors hover:text-emerald-700">
              Campus & B2B
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white pb-20 pt-14 sm:pt-20 lg:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-1/4 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-teal-200/30 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
              <Globe2 className="h-3.5 w-3.5" />
              Built for greener cities, campuses & enterprises
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[54px]">
              Turn every daily commute into{' '}
              <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                measurable carbon savings.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              EcoMile helps commuters compare greener transport routes, log verified
              emissions, earn redeemable EcoPoints, and empower organizations with
              audit-ready sustainability reports.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary px-6 py-3 text-sm">
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Tracking Free'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-sm">
                Try Demo Account
              </Link>
            </div>

            <div className="mt-9 grid max-w-lg grid-cols-3 gap-6 border-t border-slate-200 pt-7">
              <div>
                <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  7
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Transport modes compared
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-emerald-600 tabular-nums">
                  100%
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Server-verified CO2 math
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  CSV
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Instant Scope 3 export
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-6">
            <CarbonPreviewWidget />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-slate-100 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              From commute choice to verified impact in three steps
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="card relative p-7 transition-all hover:-translate-y-1 hover:shadow-card"
                >
                  <span className="font-display text-4xl font-extrabold text-emerald-100">
                    {item.step}
                  </span>
                  <div className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Band */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Built Like A Startup Platform
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Everything needed to drive real behavioral change
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Designed for commuter clarity and sustainability-team rigor — backed by a
                normalized database, JWT authentication, and live admin-managed emission
                factors.
              </p>
              <div className="mt-7">
                <Link to="/register" className="btn-primary px-5 py-2.5">
                  Create your account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition-colors hover:border-emerald-200"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {feat.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing / B2B Plans */}
      <section id="pricing" className="border-t border-slate-100 bg-slate-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Pricing & Plans
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Scales from one commuter to an entire city campus
            </h2>
            <p className="mt-3 text-base text-slate-400">
              Transparent plans for students, university sustainability cells, and
              corporate ESG teams.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const Icon = plan.icon;
              return (
                <div
                  key={plan.name}
                  className={`flex flex-col rounded-3xl p-7 transition-all ${
                    plan.highlighted
                      ? 'border-2 border-emerald-400 bg-gradient-to-b from-emerald-950 to-slate-900 shadow-2xl shadow-emerald-950/60'
                      : 'border border-slate-800 bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        plan.highlighted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-700 text-emerald-300'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {plan.highlighted && (
                      <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/40">
                        Most Popular
                      </span>
                    )}
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold">{plan.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-400">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-sm text-slate-400">{plan.period}</span>
                  </div>

                  <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/register"
                    className={`mt-8 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                      plan.highlighted
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'border border-slate-700 bg-slate-800 text-white hover:bg-slate-700'
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 py-12 text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <BrandLogo size="sm" dark />
            <p className="mt-2 text-xs text-slate-500">
              Transportation & Carbon Management Platform · Built for smarter commutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <a href="#how-it-works" className="hover:text-emerald-400">
              How It Works
            </a>
            <a href="#features" className="hover:text-emerald-400">
              Platform
            </a>
            <a href="#pricing" className="hover:text-emerald-400">
              Pricing
            </a>
            <Link to="/login" className="hover:text-emerald-400">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
