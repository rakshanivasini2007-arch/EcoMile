export const MODE_META = {
  car: {
    label: 'Petrol Car',
    short: 'Car',
    color: '#ef4444',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    borderClass: 'border-rose-200',
    badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  },
  bike: {
    label: 'Motorbike',
    short: 'Bike',
    color: '#f97316',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-700',
    borderClass: 'border-orange-200',
    badgeClass: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-600/20',
  },
  bus: {
    label: 'City Bus',
    short: 'Bus',
    color: '#eab308',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    badgeClass: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
  },
  metro: {
    label: 'Metro Rail',
    short: 'Metro',
    color: '#3b82f6',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200',
    badgeClass: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20',
  },
  ev: {
    label: 'Electric Vehicle',
    short: 'EV',
    color: '#10b981',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  },
  cycle: {
    label: 'Bicycle',
    short: 'Cycle',
    color: '#059669',
    bgClass: 'bg-green-50',
    textClass: 'text-green-700',
    borderClass: 'border-green-200',
    badgeClass: 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20',
  },
  walk: {
    label: 'Walking',
    short: 'Walk',
    color: '#0d9488',
    bgClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    borderClass: 'border-teal-200',
    badgeClass: 'bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/20',
  },
};

export const MODE_LIST = Object.entries(MODE_META).map(([value, meta]) => ({
  value,
  ...meta,
}));

export function getModeMeta(mode) {
  return MODE_META[mode] || MODE_META.car;
}

export function formatKg(value, decimals = 2) {
  const num = Number(value) || 0;
  return `${num.toFixed(decimals)} kg`;
}

export function formatInr(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function todayInputValue() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toInputDate(dateInput) {
  if (!dateInput) return todayInputValue();
  return new Date(dateInput).toISOString().split('T')[0];
}

export const COIMBATORE_LOCATIONS = [
  'Gandhipuram',
  'RS Puram',
  'Kuniamuthur',
  'Peelamedu',
  'Tidel Park Coimbatore',
  'Singanallur',
  'Ukkadam',
  'Race Course',
  'Saravanampatti',
  'Kovaipudur',
  'Saibaba Colony',
  'PSG Tech Campus',
  'Coimbatore Junction',
  'Hope College',
  'Vadavalli',
  'Brookefields Mall',
  'Coimbatore Airport',
];
