import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Pencil,
  PlusCircle,
  RotateCcw,
  Route,
  Search,
  Trash2,
} from 'lucide-react';
import { tripApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ModeIcon from '../components/ModeIcon';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import TripModal from '../components/TripModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, formatInr, getModeMeta, MODE_LIST } from '../utils/format';

export default function HistoryPage() {
  const { updateLocalUser } = useAuth();
  const toast = useToast();

  const [trips, setTrips] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    mode: 'all',
    startDate: '',
    endDate: '',
    page: 1,
  });

  const [editingTrip, setEditingTrip] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTrip, setDeletingTrip] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tripApi.list({
        search: filters.search,
        mode: filters.mode,
        startDate: filters.startDate,
        endDate: filters.endDate,
        page: filters.page,
        limit: 10,
      });
      setTrips(res.data.trips);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message || 'Failed to load trip history.');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchTrips, 180);
    return () => clearTimeout(timer);
  }, [fetchTrips]);

  const handleResetFilters = () => {
    setFilters({ search: '', mode: 'all', startDate: '', endDate: '', page: 1 });
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await tripApi.exportCsv({
        search: filters.search,
        mode: filters.mode,
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
      toast.success('Sustainability report CSV downloaded.');
    } catch (err) {
      toast.error(err.message || 'Could not export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveEdit = async (id, payload) => {
    setSavingEdit(true);
    try {
      const res = await tripApi.update(id, payload);
      updateLocalUser({ ecoPoints: res.data.ecoPoints });
      toast.success('Trip updated successfully.');
      setEditingTrip(null);
      await fetchTrips();
    } catch (err) {
      toast.error(err.message || 'Failed to update trip.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTrip) return;
    setDeleting(true);
    try {
      const res = await tripApi.remove(deletingTrip.id);
      updateLocalUser({ ecoPoints: res.data.ecoPoints });
      toast.success('Trip deleted.');
      setDeletingTrip(null);
      await fetchTrips();
    } catch (err) {
      toast.error(err.message || 'Failed to delete trip.');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters =
    filters.search || filters.mode !== 'all' || filters.startDate || filters.endDate;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900">
            Trip History & Sustainability Reports
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter by mode or date range, edit entries, and export Scope 3 CSV reports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting || pagination.total === 0}
          className="btn-primary shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Exporting...' : 'Export to CSV'}</span>
        </button>
      </div>

      {/* Filters Card */}
      <div className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            Filter Trips
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filters
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))
              }
              placeholder="Search route or notes..."
              className="input-field pl-10"
            />
          </div>

          <select
            value={filters.mode}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, mode: e.target.value, page: 1 }))
            }
            className="input-field"
          >
            <option value="all">All Transport Modes</option>
            {MODE_LIST.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, startDate: e.target.value, page: 1 }))
            }
            className="input-field"
            aria-label="Start date"
          />

          <input
            type="date"
            value={filters.endDate}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, endDate: e.target.value, page: 1 }))
            }
            className="input-field"
            aria-label="End date"
          />
        </div>
      </div>

      {/* Results Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Fetching trip records..." />
        ) : trips.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Route}
              title={hasFilters ? 'No matching trips found' : 'No trips recorded yet'}
              description={
                hasFilters
                  ? 'Try broadening your search text, mode filter, or date range.'
                  : 'Log your first commute to build your carbon sustainability history.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-secondary"
                  >
                    Clear Filters
                  </button>
                ) : (
                  <Link to="/trips/new" className="btn-primary">
                    <PlusCircle className="h-4 w-4" />
                    Log Trip
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Route & Notes</th>
                    <th className="px-4 py-3.5">Mode</th>
                    <th className="px-4 py-3.5">Distance</th>
                    <th className="px-4 py-3.5">Est. Cost</th>
                    <th className="px-4 py-3.5">CO2 Emitted</th>
                    <th className="px-4 py-3.5">CO2 Saved</th>
                    <th className="px-4 py-3.5">EcoPoints</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trips.map((trip) => {
                    const meta = getModeMeta(trip.mode);
                    return (
                      <tr key={trip.id} className="transition-colors hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-6 py-3.5 text-slate-600 tabular-nums">
                          {formatDate(trip.tripDate)}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {trip.origin} → {trip.destination}
                          </p>
                          {trip.notes && (
                            <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                              {trip.notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                          >
                            <ModeIcon mode={trip.mode} className="h-3.5 w-3.5" />
                            {meta.short}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-700 tabular-nums">
                          {trip.distanceKm.toFixed(1)} km
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 tabular-nums">
                          {formatInr(trip.costEstimateInr)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-rose-600 tabular-nums">
                          {trip.co2EmittedKg.toFixed(2)} kg
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-emerald-600 tabular-nums">
                          {trip.co2SavedKg > 0 ? `+${trip.co2SavedKg.toFixed(2)} kg` : '—'}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-amber-600 tabular-nums">
                          {trip.ecoPointsEarned > 0 ? `+${trip.ecoPointsEarned}` : '0'}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingTrip(trip)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title="Edit trip"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTrip(trip)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete trip"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-6 py-3.5 text-xs text-slate-500 sm:flex-row">
              <p>
                Showing{' '}
                <strong className="text-slate-900 tabular-nums">
                  {(pagination.page - 1) * pagination.limit + 1}
                </strong>{' '}
                to{' '}
                <strong className="text-slate-900 tabular-nums">
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </strong>{' '}
                of{' '}
                <strong className="text-slate-900 tabular-nums">{pagination.total}</strong>{' '}
                trips
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
                  }
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <span className="px-2 font-semibold text-slate-700 tabular-nums">
                  Page {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <TripModal
        open={Boolean(editingTrip)}
        trip={editingTrip}
        saving={savingEdit}
        onClose={() => setEditingTrip(null)}
        onSave={handleSaveEdit}
      />

      <ConfirmModal
        open={Boolean(deletingTrip)}
        title="Delete this trip?"
        description={
          deletingTrip
            ? `Delete ${deletingTrip.origin} → ${deletingTrip.destination}? ${deletingTrip.ecoPointsEarned} EcoPoints will be adjusted from your balance.`
            : ''
        }
        confirmLabel="Delete Trip"
        danger
        loading={deleting}
        onClose={() => setDeletingTrip(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
