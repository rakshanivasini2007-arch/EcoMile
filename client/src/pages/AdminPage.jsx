import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Leaf,
  Route,
  Save,
  ShieldCheck,
  Trees,
  Users,
} from 'lucide-react';
import { adminApi } from '../api/services';
import { useToast } from '../context/ToastContext';
import KpiCard from '../components/KpiCard';
import ModeIcon from '../components/ModeIcon';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, formatKg, getModeMeta } from '../utils/format';

export default function AdminPage() {
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        adminApi.stats(),
        adminApi.users(),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users || []);

      const nextDrafts = {};
      for (const f of statsRes.data.emissionFactors || []) {
        nextDrafts[f.id] = {
          kgPerKm: String(f.kgPerKm),
          costPerKmInr: String(f.costPerKmInr),
          label: f.label,
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      toast.error(err.message || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFactorSave = async (factor) => {
    const draft = drafts[factor.id];
    if (!draft) return;

    const kgPerKm = Number(draft.kgPerKm);
    const costPerKmInr = Number(draft.costPerKmInr);

    if (!Number.isFinite(kgPerKm) || kgPerKm < 0) {
      toast.error('Emission factor must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(costPerKmInr) || costPerKmInr < 0) {
      toast.error('Cost per km must be 0 or greater.');
      return;
    }

    setSavingId(factor.id);
    try {
      const res = await adminApi.updateFactor(factor.id, {
        kgPerKm,
        costPerKmInr,
        label: draft.label.trim(),
      });
      toast.success(res.message || 'Emission factor updated.');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update emission factor.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading organization admin console..." fullPage />;
  }

  const ov = stats?.overview || {};
  const factors = stats?.emissionFactors || [];
  const monthlyTrend = stats?.monthlyTrend || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Organization Console
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            Platform Sustainability & Emission Factors
          </h2>
        </div>
      </div>

      {/* Platform KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active Users"
          value={ov.totalUsers ?? 0}
          subtext={`${ov.redemptionsCount ?? 0} reward redemptions`}
          icon={Users}
          tone="blue"
        />
        <KpiCard
          label="Total Trips Logged"
          value={ov.totalTrips ?? 0}
          subtext={`${ov.greenAdoptionPct ?? 0}% green commute share`}
          icon={Route}
          tone="slate"
        />
        <KpiCard
          label="Platform CO2 Saved"
          value={formatKg(ov.totalCo2SavedKg)}
          subtext={`vs. ${formatKg(ov.totalCo2EmittedKg)} emitted`}
          icon={Leaf}
          tone="emerald"
        />
        <KpiCard
          label="Trees Equivalent"
          value={`${ov.treesEquivalent ?? 0}`}
          subtext={`${ov.totalDistanceKm ?? 0} total km tracked`}
          icon={Trees}
          tone="teal"
        />
      </div>

      {/* Monthly Organization Trend */}
      <div className="card p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-slate-900">
          Organization Monthly CO2 Trend
        </h3>
        <p className="text-xs text-slate-500">
          Aggregate CO2 saved vs. emitted across all commuters (last 6 months)
        </p>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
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
                  borderRadius: '10px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="saved" name="CO2 Saved (kg)" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="emitted"
                name="CO2 Emitted (kg)"
                fill="#f43f5e"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Editable Emission Factors */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Customizable Emission Factors
          </h3>
          <p className="text-xs text-slate-500">
            Updates persist to the database and immediately govern all new trip calculations
            and route comparisons.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Mode</th>
                <th className="px-4 py-3">Display Label</th>
                <th className="px-4 py-3">kg CO2 / km</th>
                <th className="px-4 py-3">Est. Cost (₹ / km)</th>
                <th className="px-4 py-3">Last Updated</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {factors.map((f) => {
                const meta = getModeMeta(f.mode);
                const draft = drafts[f.id] || {
                  kgPerKm: String(f.kgPerKm),
                  costPerKmInr: String(f.costPerKmInr),
                  label: f.label,
                };

                return (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <ModeIcon mode={f.mode} className="h-3.5 w-3.5" />
                        {f.mode}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={draft.label}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [f.id]: { ...draft, label: e.target.value },
                          }))
                        }
                        className="input-field max-w-[180px] py-1.5 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="5"
                        value={draft.kgPerKm}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [f.id]: { ...draft, kgPerKm: e.target.value },
                          }))
                        }
                        className="input-field max-w-[110px] py-1.5 text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="200"
                        value={draft.costPerKmInr}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [f.id]: { ...draft, costPerKmInr: e.target.value },
                          }))
                        }
                        className="input-field max-w-[110px] py-1.5 text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                      {formatDate(f.updatedAt)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        disabled={savingId === f.id}
                        onClick={() => handleFactorSave(f)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingId === f.id ? 'Saving...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Commuters Directory */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Registered Members
          </h3>
          <p className="text-xs text-slate-500">
            Overview of employee and student commute activity
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Trips</th>
                <th className="px-4 py-3">CO2 Saved</th>
                <th className="px-6 py-3 text-right">EcoPoints</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3">
                    <p className="font-semibold text-slate-900">{member.name}</p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        member.role === 'ADMIN'
                          ? 'bg-slate-900 text-emerald-400'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {member.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{member.department}</td>
                  <td className="px-4 py-3 font-medium text-slate-700 tabular-nums">
                    {member.tripCount}
                  </td>
                  <td className="px-4 py-3 font-semibold text-emerald-600 tabular-nums">
                    {member.co2SavedKg.toFixed(2)} kg
                  </td>
                  <td className="px-6 py-3 text-right font-bold text-slate-900 tabular-nums">
                    {member.ecoPoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
