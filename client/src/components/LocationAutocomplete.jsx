import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, MapPin, X } from 'lucide-react';
import { routingApi } from '../api/services';

export default function LocationAutocomplete({
  id,
  value,
  selectedCoords,
  onChangeText,
  onSelectLocation,
  onClear,
  placeholder,
  icon: Icon = MapPin,
  iconClassName = 'text-emerald-600',
  required = false,
  fallbackSuggestions = [],
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [highlighted, setHighlighted] = useState(-1);

  const containerRef = useRef(null);
  const lastSelectedRef = useRef('');

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced OpenRouteService geocode search via backend proxy
  useEffect(() => {
    const query = (value || '').trim();

    if (!open || query.length < 3 || query === lastSelectedRef.current) {
      if (query.length < 3) {
        setResults([]);
        setError('');
        setLoading(false);
      }
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const res = await routingApi.geocode(query, {
          limit: 6,
          country: 'IN',
          // Bias toward Coimbatore / Tamil Nadu while still returning all India matches
          focusLat: 11.0168,
          focusLon: 76.9558,
        });
        if (!cancelled) {
          setResults(res.data?.locations || []);
          setHighlighted(-1);
        }
      } catch (err) {
        if (!cancelled) {
          setResults([]);
          setError(err.message || 'Location search unavailable.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, open]);

  const handleSelect = (loc) => {
    lastSelectedRef.current = loc.label;
    onSelectLocation(loc);
    setOpen(false);
    setResults([]);
    setError('');
    setHighlighted(-1);
  };

  const handleInputChange = (e) => {
    lastSelectedRef.current = '';
    onChangeText(e.target.value);
    setOpen(true);
  };

  const handleKeyDown = (e) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlighted >= 0) {
      e.preventDefault();
      handleSelect(results[highlighted]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const matchingFallback =
    results.length === 0 && (value || '').trim().length < 3
      ? fallbackSuggestions
          .filter((name) =>
            name.toLowerCase().includes((value || '').trim().toLowerCase())
          )
          .slice(0, 5)
      : [];

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Icon
          className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${iconClassName}`}
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          required={required}
          className="input-field pl-10 pr-14"
        />

        <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
          {!loading && selectedCoords && (
            <span
              title={`Coordinates pinned (${selectedCoords.lat.toFixed(4)}, ${selectedCoords.lon.toFixed(4)})`}
              className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
            >
              <Check className="h-3 w-3" />
            </span>
          )}
          {value && (
            <button
              type="button"
              onClick={() => {
                lastSelectedRef.current = '';
                onClear();
                setResults([]);
                setError('');
                setOpen(false);
              }}
              aria-label="Clear location"
              className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Dropdown Menu */}
      {open && (loading || error || results.length > 0 || matchingFallback.length > 0 || (value || '').trim().length >= 3) && (
        <div className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
          {loading && (
            <div className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              Searching OpenRouteService...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error} You can still enter the location and distance manually.
            </div>
          )}

          {!loading && !error && results.length > 0 && (
            <ul role="listbox" className="space-y-0.5">
              {results.map((loc, idx) => {
                const sub = [loc.locality, loc.region, loc.country]
                  .filter(Boolean)
                  .filter((v, i, arr) => arr.indexOf(v) === i && v !== loc.name)
                  .join(', ');
                return (
                  <li key={loc.id || idx}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelect(loc)}
                      className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                        highlighted === idx
                          ? 'bg-emerald-50 text-emerald-900'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {loc.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {sub || loc.label}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {!loading &&
            !error &&
            results.length === 0 &&
            (value || '').trim().length >= 3 && (
              <p className="px-3 py-2 text-xs text-slate-500">
                No locations found. Try adding city name (e.g., &quot;RS Puram Coimbatore&quot;).
              </p>
            )}

          {!loading && !error && matchingFallback.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Type 3+ chars for live search
              </p>
              {matchingFallback.map((name) => (
                <button
                  key={name}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChangeText(`${name}, Coimbatore`);
                    setOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
