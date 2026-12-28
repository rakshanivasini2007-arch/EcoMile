import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Leaf,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Sparkles,
} from 'lucide-react';
import { factorApi, routingApi, tripApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ModeIcon from '../components/ModeIcon';
import LocationAutocomplete from '../components/LocationAutocomplete';
import {
  COIMBATORE_LOCATIONS,
  formatInr,
  getModeMeta,
  todayInputValue,
} from '../utils/format';

const QUICK_ROUTES = [
  { origin: 'Gandhipuram', destination: 'Kuniamuthur', distanceKm: 8.8 },
  { origin: 'RS Puram', destination: 'Tidel Park Coimbatore', distanceKm: 11.4 },
  { origin: 'Gandhipuram', destination: 'PSG Tech Campus', distanceKm: 6.2 },
  { origin: 'RS Puram', destination: 'Race Course', distanceKm: 3.1 },
];

export default function TripLoggerPage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    origin: '',
    destination: '',
    distanceKm: '10',
    mode: user?.defaultMode || 'metro',
    tripDate: todayInputValue(),
    notes: '',
  });
  const [originCoords, setOriginCoords] = useState(null);
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');

  const [comparisons, setComparisons] = useState([]);
  const [comparing, setComparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch real route distance & duration via OpenRouteService backend proxy
  const fetchRouteDirections = useCallback(
    async (orig, dest, mode) => {
      if (!orig || !dest) return;
      setRouteLoading(true);
      setRouteError('');
      try {
        const res = await routingApi.directions({
          origin: { lat: orig.lat, lon: orig.lon },
          destination: { lat: dest.lat, lon: dest.lon },
          mode,
        });
        const route = res.data?.route;
        if (route) {
          setRouteInfo(route);
          setForm((prev) => ({
            ...prev,
            distanceKm: String(route.distanceKm),
          }));
        }
      } catch (err) {
        setRouteInfo(null);
        setRouteError(
          err.message || 'Could not calculate route. You can enter distance manually.'
        );
      } finally {
        setRouteLoading(false);
      }
    },
    []
  );

  // Recalculate ORS route whenever pinned coordinates or routing profile family change
  const routingProfileKey =
    form.mode === 'cycle'
      ? 'cycling-regular'
      : form.mode === 'walk'
      ? 'foot-walking'
      : 'driving-car';

  useEffect(() => {
    if (originCoords && destinationCoords) {
      fetchRouteDirections(originCoords, destinationCoords, form.mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originCoords, destinationCoords, routingProfileKey, fetchRouteDirections]);

  // Debounced real-time server-side route comparison
  useEffect(() => {
    const dist = Number(form.distanceKm);
    if (!Number.isFinite(dist) || dist <= 0 || dist > 2000) {
      setComparisons([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setComparing(true);
      try {
        const res = await factorApi.compare(dist);
        setComparisons(res.data.comparisons || []);
      } catch {
        // Silently skip live preview errors while typing
      } finally {
        setComparing(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [form.distanceKm]);

  const applyQuickRoute = (route) => {
    setOriginCoords(null);
    setDestinationCoords(null);
    setRouteInfo(null);
    setRouteError('');
    setForm((prev) => ({
      ...prev,
      origin: route.origin,
      destination: route.destination,
      distanceKm: String(route.distanceKm),
    }));
  };

  const swapLocations = () => {
    setOriginCoords(destinationCoords);
    setDestinationCoords(originCoords);
    setRouteError('');
    setForm((prev) => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
    }));
  };

  const selectedComparison = comparisons.find((c) => c.mode === form.mode);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const dist = Number(form.distanceKm);
    if (!form.origin.trim() || !form.destination.trim()) {
      setError('Please enter both origin and destination locations.');
      return;
    }
    if (!Number.isFinite(dist) || dist <= 0) {
      setError('Distance must be greater than 0 km.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await tripApi.create({
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        distanceKm: dist,
        mode: form.mode,
        tripDate: form.tripDate,
        notes: form.notes.trim() || null,
      });

      updateLocalUser({ ecoPoints: res.data.ecoPoints });
      const earned = res.data.trip.ecoPointsEarned;
      toast.success(
        earned > 0
          ? `Trip logged! You earned +${earned} EcoPoints.`
          : 'Trip logged to your sustainability tracker.'
      );
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to save trip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Quick Presets */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900">
            Trip Logger & Route Comparator
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Compare live emissions, fuel costs, and EcoPoints side by side before saving.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_ROUTES.map((r) => (
            <button
              key={`${r.origin}-${r.destination}`}
              type="button"
              onClick={() => applyQuickRoute(r)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
            >
              {r.origin.split(' ')[0]} → {r.destination.split(' ')[0]} ({r.distanceKm} km)
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Trip Form */}
        <form onSubmit={handleSubmit} className="card space-y-5 p-6 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Trip Details
            </h3>
            <p className="text-xs text-slate-500">
              Calculations are verified on the server upon submission.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="label-text" htmlFor="trip-origin">
                From Location
              </label>
              <LocationAutocomplete
                id="trip-origin"
                value={form.origin}
                selectedCoords={originCoords}
                onChangeText={(text) => {
                  setForm((prev) => ({ ...prev, origin: text }));
                  setOriginCoords(null);
                  setRouteInfo(null);
                  setRouteError('');
                }}
                onSelectLocation={(loc) => {
                  setForm((prev) => ({ ...prev, origin: loc.label }));
                  setOriginCoords({ lat: loc.lat, lon: loc.lon });
                }}
                onClear={() => {
                  setForm((prev) => ({ ...prev, origin: '' }));
                  setOriginCoords(null);
                  setRouteInfo(null);
                  setRouteError('');
                }}
                placeholder="Search origin (e.g., Gandhipuram)"
                icon={MapPin}
                iconClassName="text-emerald-600"
                fallbackSuggestions={COIMBATORE_LOCATIONS}
                required
              />
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={swapLocations}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
              >
                <ArrowRightLeft className="h-3 w-3" />
                Swap
              </button>
            </div>

            <div>
              <label className="label-text" htmlFor="trip-destination">
                To Location
              </label>
              <LocationAutocomplete
                id="trip-destination"
                value={form.destination}
                selectedCoords={destinationCoords}
                onChangeText={(text) => {
                  setForm((prev) => ({ ...prev, destination: text }));
                  setDestinationCoords(null);
                  setRouteInfo(null);
                  setRouteError('');
                }}
                onSelectLocation={(loc) => {
                  setForm((prev) => ({ ...prev, destination: loc.label }));
                  setDestinationCoords({ lat: loc.lat, lon: loc.lon });
                }}
                onClear={() => {
                  setForm((prev) => ({ ...prev, destination: '' }));
                  setDestinationCoords(null);
                  setRouteInfo(null);
                  setRouteError('');
                }}
                placeholder="Search destination (e.g., Kuniamuthur)"
                icon={Navigation}
                iconClassName="text-slate-500"
                fallbackSuggestions={COIMBATORE_LOCATIONS}
                required
              />
            </div>

            {/* Live ORS Route Distance & Duration Status */}
            {routeLoading && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Calculating live route distance & duration...
              </div>
            )}

            {!routeLoading && routeError && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="flex-1">
                  <p className="font-medium">{routeError}</p>
                  {originCoords && destinationCoords && (
                    <button
                      type="button"
                      onClick={() =>
                        fetchRouteDirections(originCoords, destinationCoords, form.mode)
                      }
                      className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-900 underline"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry routing
                    </button>
                  )}
                </div>
              </div>
            )}

            {!routeLoading && !routeError && routeInfo && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 tabular-nums">
                    <Route className="h-3.5 w-3.5 text-emerald-600" />
                    {routeInfo.distanceKm.toFixed(2)} km
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-emerald-600" />
                    {routeInfo.durationText}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                    {routeInfo.profile.replace('-', ' ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    fetchRouteDirections(originCoords, destinationCoords, form.mode)
                  }
                  title="Recalculate route"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="trip-distance">
                Distance (km)
              </label>
              <input
                id="trip-distance"
                type="number"
                step="0.01"
                min="0.1"
                max="2000"
                value={form.distanceKm}
                onChange={(e) => {
                  setForm({ ...form, distanceKm: e.target.value });
                  if (routeInfo) setRouteInfo(null);
                }}
                className="input-field tabular-nums"
                required
              />
            </div>

            <div>
              <label className="label-text" htmlFor="trip-date">
                Trip Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="trip-date"
                  type="date"
                  value={form.tripDate}
                  onChange={(e) => setForm({ ...form, tripDate: e.target.value })}
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="label-text" htmlFor="trip-mode">
              Selected Transport Mode
            </label>
            <select
              id="trip-mode"
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
              className="input-field"
            >
              {(comparisons.length ? comparisons : []).map((c) => (
                <option key={c.mode} value={c.mode}>
                  {c.label} ({c.kgPerKm} kg CO2/km)
                </option>
              ))}
              {comparisons.length === 0 && (
                <>
                  <option value="car">Petrol Car</option>
                  <option value="bike">Motorbike</option>
                  <option value="bus">City Bus</option>
                  <option value="metro">Metro Rail</option>
                  <option value="ev">Electric Vehicle</option>
                  <option value="cycle">Bicycle</option>
                  <option value="walk">Walking</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="trip-notes">
              Notes (Optional)
            </label>
            <textarea
              id="trip-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g., Carpooled with 2 colleagues, beat traffic"
              className="input-field resize-none"
            />
          </div>

          {/* Live selected mode summary */}
          {selectedComparison && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-800">
                <span>Selected Impact Summary</span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />+
                  {selectedComparison.ecoPointsEarned} pts
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white p-2">
                  <p className="text-[11px] text-slate-500">Emitted</p>
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {selectedComparison.co2EmittedKg.toFixed(2)} kg
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2">
                  <p className="text-[11px] text-slate-500">Saved</p>
                  <p className="text-sm font-extrabold text-emerald-600 tabular-nums">
                    {selectedComparison.co2SavedKg.toFixed(2)} kg
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2">
                  <p className="text-[11px] text-slate-500">Est. Cost</p>
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatInr(selectedComparison.costEstimateInr)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitting ? 'Saving Trip...' : 'Save Trip & Claim EcoPoints'}</span>
          </button>
        </form>

        {/* Right: Side-by-Side Route Comparison Cards */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Mode-by-Mode Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Click any card to select that mode for your{' '}
                <strong className="text-slate-700 tabular-nums">
                  {Number(form.distanceKm) > 0 ? Number(form.distanceKm).toFixed(1) : '0'} km
                </strong>{' '}
                trip.
              </p>
            </div>
            {comparing && (
              <span className="text-xs font-medium text-emerald-600">Updating...</span>
            )}
          </div>

          {comparisons.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              Enter a valid distance above 0 km to compare every transport mode.
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {comparisons
                .slice()
                .sort((a, b) => a.co2EmittedKg - b.co2EmittedKg)
                .map((item) => {
                  const meta = getModeMeta(item.mode);
                  const selected = item.mode === form.mode;
                  const maxCo2 = Math.max(item.baselineCarCo2Kg, 0.01);
                  const emissionWidth = Math.min(100, (item.co2EmittedKg / maxCo2) * 100);

                  return (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, mode: item.mode }))}
                      className={`group flex flex-col rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20 shadow-card'
                          : 'border-slate-200 bg-white shadow-soft hover:-translate-y-0.5 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.bgClass} ${meta.textClass}`}
                          >
                            <ModeIcon mode={item.mode} className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {item.label}
                            </p>
                            <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                              {item.kgPerKm} kg CO2/km
                            </p>
                          </div>
                        </div>

                        {item.co2EmittedKg === 0 ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                            Zero CO2
                          </span>
                        ) : item.mode === 'car' ? (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700">
                            Baseline
                          </span>
                        ) : null}
                      </div>

                      {/* Emission bar vs car */}
                      <div className="mt-3.5 w-full">
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="font-medium text-slate-500">
                            Emitted vs. Petrol Car
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {item.co2EmittedKg.toFixed(2)} kg
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(item.co2EmittedKg === 0 ? 0 : 4, emissionWidth)}%`,
                              backgroundColor: meta.color,
                            }}
                          />
                        </div>
                      </div>

                      <div className="mt-3.5 grid w-full grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-slate-400">
                            Cost
                          </p>
                          <p className="font-bold text-slate-900 tabular-nums">
                            {formatInr(item.costEstimateInr)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-slate-400">
                            CO2 Saved
                          </p>
                          <p className="font-bold text-emerald-600 tabular-nums">
                            {item.co2SavedKg > 0 ? `+${item.co2SavedKg.toFixed(2)} kg` : '0 kg'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400">
                            Reward
                          </p>
                          <p className="font-bold text-amber-600 tabular-nums">
                            +{item.ecoPointsEarned} pts
                          </p>
                        </div>
                      </div>

                      {selected && (
                        <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                          <Leaf className="h-3.5 w-3.5" />
                          Selected for this trip
                        </div>
                      )}
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
