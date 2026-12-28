import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Cloud,
  Flame,
  Leaf,
  Pencil,
  PlusCircle,
  Route,
  Sparkles,
  Trash2,
  Trees,
} from 'lucide-react';
import { dashboardApi, tripApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import KpiCard from '../components/KpiCard';
import ModeIcon from '../components/ModeIcon';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import TripModal from '../components/TripModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, formatKg, getModeMeta } from '../utils/format';

export default function DashboardPage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [summary, setSummary] = useState(null);
  const [range, setRange] = useState('weekly');
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);

  const [editingTrip, setEditingTrip] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTrip, setDeletingTrip] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const res = await dashboardApi.summary();
      setSummary(res.data);
      updateLocalUser({ ecoPoints: res.data.kpis.ecoPoints });
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [toast, updateLocalUser]);

  const loadAnalytics = useCallback(
    async (selectedRange) => {
      setChartLoading(true);
      try {
        const res = await dashboardApi.analytics(selectedRange);
        setSeries(res.data.series);
      } catch (err) {
        toast.error(err.message || 'Failed to load analytics.');
      } finally {
        setChartLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadAnalytics(range);
  }, [range, loadAnalytics]);

  const handleSaveEdit = async (id, payload) => {
    setSavingEdit(true);
    try {
      await tripApi.update(id, payload);
      toast.success('Trip updated and carbon recalculated.');
      setEditingTrip(null);
      await Promise.all([loadSummary(), loadAnalytics(range)]);
    } catch (err) {
      toast.error(err.message || 'Could not update trip.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTrip) return;
    setDeleting(true);
    try {
      await tripApi.remove(deletingTrip.id);
      toast.success('Trip removed.');
      setDeletingTrip(null);
      await Promise.all([loadSummary(), loadAnalytics(range)]);
    } catch (err) {
      toast.error(err.message || 'Could not delete trip.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Preparing your carbon dashboard..." fullPage />;
  }

  const kpis = summary?.kpis || {};
  const monthly = summary?.monthlyProgress || {};
  const breakdown = summary?.modeBreakdown || [];
  const recentTrips = summary?.recentTrips || [];
  const overBudget = monthly.emittedKg > monthly.goalKg;

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-950 p-6 text-white shadow-card sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
              {monthly.month || 'Monthly Overview'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              Welcome back, {user?.name?.split(' ')[0]}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-emerald-100/80">
              You have saved{' '}
              <strong className="text-white tabular-nums">
                {formatKg(kpis.totalCo2SavedKg)}
              </strong>{' '}
              of CO2 compared to petrol car travel across{' '}
              <strong className="text-white tabular-nums">
                {kpis.totalDistanceKm} km
              </strong>
              .
            </p>
          </div>

          {/* Monthly Carbon Target Widget */}
          <div className="w-full rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm lg:w-80">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-emerald-200">Monthly Carbon Budget</span>
              <span className="tabular-nums text-white">
                {monthly.emittedKg} / {monthly.goalKg} kg
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900/50">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  overBudget ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, monthly.utilizationPct || 0)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-emerald-100/80">
              {overBudget
                ? 'Above monthly budget — try metro, EV, or cycling next!'
                : `${monthly.remainingKg} kg remaining under your ${monthly.goalKg} kg target`}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Grid (6 requested KPIs) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label="Total Trips"
          value={kpis.totalTrips ?? 0}
          subtext={`${kpis.totalDistanceKm ?? 0} km logged overall`}
          icon={Route}
          tone="slate"
        />
        <KpiCard
          label="Total CO2 Emitted"
          value={formatKg(kpis.totalCo2EmittedKg)}
          subtext="Verified across all logged modes"
          icon={Cloud}
          tone="rose"
        />
        <KpiCard
          label="CO2 Saved vs. Petrol Car"
          value={formatKg(kpis.totalCo2SavedKg)}
          subtext="Avoided tailpipe emissions"
          icon={Leaf}
          tone="emerald"
        />
        <KpiCard
          label="Trees Equivalent"
          value={`${kpis.treesEquivalent ?? 0}`}
          subtext="Annual absorption (~21 kg CO2/tree)"
          icon={Trees}
          tone="teal"
        />
        <KpiCard
          label="Total EcoPoints"
          value={kpis.ecoPoints ?? 0}
          subtext="Ready to redeem in Rewards"
          icon={Sparkles}
          tone="amber"
        />
        <KpiCard
          label="Current Green Streak"
          value={`${kpis.currentStreak ?? 0} day${kpis.currentStreak === 1 ? '' : 's'}`}
          subtext={`Longest streak: ${kpis.longestStreak ?? 0} days`}
          icon={Flame}
          tone="blue"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Weekly / Monthly Area Chart */}
        <div className="card p-5 sm:p-6 lg:col-span-8">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                CO2 Emitted vs. Saved
              </h3>
              <p className="text-xs text-slate-500">
                {range === 'weekly'
                  ? 'Daily emissions and savings over the last 7 days'
                  : 'Monthly emissions and savings over the last 6 months'}
              </p>
            </div>
            <div className="inline-flex w-fit rounded-xl bg-slate-100 p-1">
              {['weekly', 'monthly'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRange(opt)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-all ${
                    range === opt
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className={`h-72 w-full ${chartLoading ? 'opacity-60' : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="savedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="emittedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kg"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px rgba(15,23,42,0.2)',
                  }}
                  itemStyle={{ color: '#e2e8f0' }}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(2)} kg CO2`,
                    name === 'saved' ? 'CO2 Saved' : 'CO2 Emitted',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="saved"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#savedGrad)"
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="emitted"
                  stroke="#e11d48"
                  strokeWidth={2.2}
                  fill="url(#emittedGrad)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-center gap-6 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              CO2 Saved vs. Car
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              CO2 Emitted
            </span>
          </div>
        </div>

        {/* Transport Mode Breakdown Donut */}
        <div className="card flex flex-col p-5 sm:p-6 lg:col-span-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Mode Breakdown
            </h3>
            <p className="text-xs text-slate-500">Share of trips by transport mode</p>
          </div>

          {breakdown.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-8 text-sm text-slate-500">
              Log your first trip to see mode insights.
            </div>
          ) : (
            <>
              <div className="mt-3 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="trips"
                      nameKey="label"
                      innerRadius={54}
                      outerRadius={80}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {breakdown.map((entry) => (
                        <Cell key={entry.mode} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                      formatter={(val, name) => [`${val} trip(s)`, name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-2">
                {breakdown.slice(0, 5).map((item) => (
                  <div
                    key={item.mode}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {item.trips} trip{item.trips === 1 ? '' : 's'} · {item.distanceKm} km
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Trips Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">Recent Trips</h3>
            <p className="text-xs text-slate-500">Quick edit or delete latest commutes</p>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
          >
            View all history
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTrips.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Route}
              title="No trips logged yet"
              description="Start by comparing routes and logging your first commute to earn EcoPoints."
              action={
                <Link to="/trips/new" className="btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Log First Trip
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Route</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Distance</th>
                  <th className="px-4 py-3">CO2 Emitted</th>
                  <th className="px-4 py-3">CO2 Saved</th>
                  <th className="px-4 py-3">Points</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTrips.map((trip) => {
                  const meta = getModeMeta(trip.mode);
                  return (
                    <tr
                      key={trip.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {trip.origin} → {trip.destination}
                        </p>
                        {trip.notes && (
                          <p className="mt-0.5 truncate max-w-[220px] text-xs text-slate-500">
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
                      <td className="px-4 py-3.5 text-rose-600 font-medium tabular-nums">
                        {trip.co2EmittedKg.toFixed(2)} kg
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-emerald-600 tabular-nums">
                        {trip.co2SavedKg > 0 ? `+${trip.co2SavedKg.toFixed(2)} kg` : '—'}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-amber-600 tabular-nums">
                        {trip.ecoPointsEarned > 0 ? `+${trip.ecoPointsEarned}` : '0'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                        {formatDate(trip.tripDate)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingTrip(trip)}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                            title="Edit trip"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTrip(trip)}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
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
            ? `Removing ${deletingTrip.origin} → ${deletingTrip.destination} will also deduct ${deletingTrip.ecoPointsEarned} EcoPoints from your balance.`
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
