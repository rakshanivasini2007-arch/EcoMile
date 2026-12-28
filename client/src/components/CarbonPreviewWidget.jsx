import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, Sparkles } from 'lucide-react';
import { factorApi } from '../api/services';
import ModeIcon from './ModeIcon';
import { formatInr, getModeMeta } from '../utils/format';

const FALLBACK_FACTORS = [
  { mode: 'car', kgPerKm: 0.17, costPerKmInr: 8.5, label: 'Petrol Car' },
  { mode: 'bike', kgPerKm: 0.08, costPerKmInr: 3.2, label: 'Motorbike' },
  { mode: 'bus', kgPerKm: 0.05, costPerKmInr: 1.5, label: 'City Bus' },
  { mode: 'metro', kgPerKm: 0.03, costPerKmInr: 2.0, label: 'Metro Rail' },
  { mode: 'ev', kgPerKm: 0.02, costPerKmInr: 1.2, label: 'Electric Vehicle' },
  { mode: 'cycle', kgPerKm: 0, costPerKmInr: 0, label: 'Bicycle' },
];

export default function CarbonPreviewWidget() {
  const [distance, setDistance] = useState(11.4);
  const [selectedMode, setSelectedMode] = useState('metro');
  const [factors, setFactors] = useState(FALLBACK_FACTORS);

  useEffect(() => {
    factorApi
      .list()
      .then((res) => {
        if (res.data?.factors?.length) {
          setFactors(res.data.factors.filter((f) => f.mode !== 'walk'));
        }
      })
      .catch(() => {
        // Keep fallback preview values gracefully if API isn't started yet
      });
  }, []);

  const carFactor = factors.find((f) => f.mode === 'car') || {
    kgPerKm: 0.17,
    costPerKmInr: 8.5,
  };
  const chosen = factors.find((f) => f.mode === selectedMode) || factors[3] || factors[0];

  const carCo2 = distance * carFactor.kgPerKm;
  const chosenCo2 = distance * chosen.kgPerKm;
  const savedKg = Math.max(0, carCo2 - chosenCo2);
  const savedCost = Math.max(0, distance * (carFactor.costPerKmInr - chosen.costPerKmInr));
  const points =
    selectedMode === 'car'
      ? 0
      : Math.round(savedKg * 50 + (selectedMode === 'cycle' ? distance * 2 : 0));
  const annualSavedKg = savedKg * 240; // ~240 commute days/yr

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl shadow-slate-900/10 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <Sparkles className="h-3 w-3" />
            Live Route Preview
          </span>
          <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
            RS Puram → Tidel Park Coimbatore
          </h3>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Distance
          </p>
          <p className="font-display text-xl font-extrabold text-slate-900 tabular-nums">
            {distance.toFixed(1)} km
          </p>
        </div>
      </div>

      {/* Distance slider */}
      <div className="mb-5">
        <input
          type="range"
          min="2"
          max="30"
          step="0.2"
          value={distance}
          onChange={(e) => setDistance(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
          aria-label="Commute distance in kilometers"
        />
        <div className="mt-1 flex justify-between text-[11px] font-medium text-slate-400">
          <span>2 km</span>
          <span>15 km</span>
          <span>30 km</span>
        </div>
      </div>

      {/* Mode chips */}
      <div className="mb-5 grid grid-cols-3 gap-2">
        {factors.slice(0, 6).map((f) => {
          const meta = getModeMeta(f.mode);
          const active = f.mode === selectedMode;
          return (
            <button
              key={f.mode}
              type="button"
              onClick={() => setSelectedMode(f.mode)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm'
                  : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <ModeIcon mode={f.mode} className="h-3.5 w-3.5" />
              <span>{meta.short}</span>
            </button>
          );
        })}
      </div>

      {/* Comparison output */}
      <div className="rounded-2xl bg-slate-900 p-5 text-white">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-[11px] font-medium text-slate-400">CO2 Saved</p>
            <p className="mt-1 font-display text-xl font-extrabold text-emerald-400 tabular-nums">
              {savedKg.toFixed(2)} kg
            </p>
          </div>
          <div className="border-x border-slate-700/80 px-2">
            <p className="text-[11px] font-medium text-slate-400">Cost Saved</p>
            <p className="mt-1 font-display text-xl font-extrabold text-white tabular-nums">
              {formatInr(savedCost)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">EcoPoints</p>
            <p className="mt-1 font-display text-xl font-extrabold text-amber-300 tabular-nums">
              +{points}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3.5 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Leaf className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              Annualized:{' '}
              <strong className="text-white tabular-nums">
                {annualSavedKg.toFixed(0)} kg CO2
              </strong>{' '}
              (~{(annualSavedKg / 21).toFixed(1)} trees/yr)
            </span>
          </span>
        </div>
      </div>

      <Link
        to="/trips/new"
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
      >
        <span>Compare all modes & log trip</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
