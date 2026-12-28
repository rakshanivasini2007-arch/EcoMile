import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { MODE_LIST, toInputDate } from '../utils/format';

export default function TripModal({ open, trip, onClose, onSave, saving = false }) {
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    distanceKm: '',
    mode: 'metro',
    tripDate: '',
    notes: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (trip && open) {
      setForm({
        origin: trip.origin || '',
        destination: trip.destination || '',
        distanceKm: String(trip.distanceKm ?? ''),
        mode: trip.mode || 'metro',
        tripDate: toInputDate(trip.tripDate),
        notes: trip.notes || '',
      });
      setError('');
    }
  }, [trip, open]);

  if (!open || !trip) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const distance = Number(form.distanceKm);
    if (!form.origin.trim() || !form.destination.trim()) {
      setError('Origin and destination are required.');
      return;
    }
    if (!Number.isFinite(distance) || distance <= 0) {
      setError('Distance must be greater than 0 km.');
      return;
    }
    setError('');
    await onSave(trip.id, {
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      distanceKm: distance,
      mode: form.mode,
      tripDate: form.tripDate,
      notes: form.notes.trim() || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Edit Trip</h3>
            <p className="text-xs text-slate-500">
              CO2 and EcoPoints are recalculated automatically on the server.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">From</label>
              <input
                type="text"
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">To</label>
              <input
                type="text"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Distance (km)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="2000"
                value={form.distanceKm}
                onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
                className="input-field tabular-nums"
                required
              />
            </div>
            <div>
              <label className="label-text">Mode</label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
                className="input-field"
              >
                {MODE_LIST.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Date</label>
              <input
                type="date"
                value={form.tripDate}
                onChange={(e) => setForm({ ...form, tripDate: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text">Notes (Optional)</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field resize-none"
              placeholder="Any details about this commute..."
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
