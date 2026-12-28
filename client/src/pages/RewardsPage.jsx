import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coffee,
  Copy,
  Flame,
  Gift,
  Leaf,
  Lock,
  ShoppingBag,
  Sparkles,
  Ticket,
  TrainFront,
  Trees,
  Trophy,
  Zap,
} from 'lucide-react';
import { rewardApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate } from '../utils/format';

function CategoryIcon({ category, className = 'h-5 w-5' }) {
  switch (category) {
    case 'canteen':
      return <Coffee className={className} />;
    case 'ev':
      return <Zap className={className} />;
    case 'transit':
      return <TrainFront className={className} />;
    case 'impact':
      return <Trees className={className} />;
    case 'retail':
      return <ShoppingBag className={className} />;
    default:
      return <Gift className={className} />;
  }
}

const TIER_STYLES = {
  bronze: 'bg-amber-50 text-amber-800 border-amber-200',
  silver: 'bg-slate-100 text-slate-800 border-slate-300',
  gold: 'bg-emerald-50 text-emerald-800 border-emerald-300',
};

export default function RewardsPage() {
  const { updateLocalUser } = useAuth();
  const toast = useToast();

  const [overview, setOverview] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState(null);
  const [tab, setTab] = useState('perks');

  const fetchAll = useCallback(async () => {
    try {
      const [ovRes, lbRes] = await Promise.all([
        rewardApi.overview(),
        rewardApi.leaderboard(),
      ]);
      setOverview(ovRes.data);
      setLeaderboard(lbRes.data.leaderboard || []);
      updateLocalUser({ ecoPoints: ovRes.data.ecoPoints });
    } catch (err) {
      toast.error(err.message || 'Failed to load rewards.');
    } finally {
      setLoading(false);
    }
  }, [toast, updateLocalUser]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRedeem = async (reward) => {
    setRedeemingId(reward.id);
    try {
      const res = await rewardApi.redeem(reward.id);
      toast.success(res.message || `Redeemed ${reward.title}!`);
      await fetchAll();
    } catch (err) {
      toast.error(err.message || 'Could not redeem reward.');
    } finally {
      setRedeemingId(null);
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Voucher code ${code} copied!`);
    } catch {
      toast.info(`Code: ${code}`);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading EcoRewards & leaderboard..." fullPage />;
  }

  const ecoPoints = overview?.ecoPoints ?? 0;
  const badges = overview?.badges || [];
  const rewards = overview?.rewards || [];
  const redemptions = overview?.redemptions || [];

  return (
    <div className="space-y-6">
      {/* Points & Streak Hero */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 p-6 text-white shadow-card sm:p-7 lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                <Sparkles className="h-3.5 w-3.5" />
                EcoRewards Wallet
              </span>
              <p className="mt-3 font-display text-4xl font-extrabold tabular-nums sm:text-5xl">
                {ecoPoints}{' '}
                <span className="text-lg font-semibold text-emerald-300">EcoPoints</span>
              </p>
              <p className="mt-1.5 text-sm text-slate-300">
                Earned from{' '}
                <strong className="text-white tabular-nums">
                  {overview?.totalCo2SavedKg ?? 0} kg
                </strong>{' '}
                CO2 saved vs. petrol car travel.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-center backdrop-blur-sm">
              <Flame className="mx-auto h-6 w-6 text-amber-300" />
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {overview?.currentStreak ?? 0}d
              </p>
              <p className="text-[11px] text-emerald-100/80">Current Streak</p>
            </div>
          </div>
        </div>

        <div className="card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Award className="h-4 w-4 text-emerald-600" />
              Achievements Unlocked
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900 tabular-nums">
              {badges.filter((b) => b.unlocked).length} / {badges.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Keep logging green commutes to unlock gold sustainability badges.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {badges.map((b) => (
              <span
                key={b.id}
                title={b.description}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  b.unlocked
                    ? TIER_STYLES[b.tier]
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {b.unlocked ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Lock className="h-3 w-3" />
                )}
                {b.title}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'perks', label: 'Redeemable Perks', icon: Gift },
          { id: 'leaderboard', label: 'Top Eco Commuters', icon: Trophy },
          { id: 'badges', label: 'Streak Badges', icon: Award },
          { id: 'vouchers', label: `My Vouchers (${redemptions.length})`, icon: Ticket },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Perks Grid */}
      {tab === 'perks' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.map((reward) => {
            const canAfford = ecoPoints >= reward.pointsCost;
            const outOfStock = reward.stock <= 0;
            return (
              <div
                key={reward.id}
                className="card flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <CategoryIcon category={reward.category} />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      {reward.stock} left
                    </span>
                  </div>

                  <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                    {reward.partnerName}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                    {reward.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                    {reward.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Cost
                    </p>
                    <p className="font-display text-lg font-extrabold text-slate-900 tabular-nums">
                      {reward.pointsCost} pts
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford || outOfStock || redeemingId === reward.id}
                    onClick={() => handleRedeem(reward)}
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    {redeemingId === reward.id
                      ? 'Redeeming...'
                      : outOfStock
                      ? 'Out of Stock'
                      : canAfford
                      ? 'Redeem Now'
                      : `Need ${reward.pointsCost - ecoPoints} more`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Community Leaderboard */}
      {tab === 'leaderboard' && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Top Eco Commuters
            </h3>
            <p className="text-xs text-slate-500">
              Ranked by total verified CO2 saved compared to petrol car travel
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Rank</th>
                  <th className="px-4 py-3">Commuter</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Green Trips</th>
                  <th className="px-4 py-3">Streak</th>
                  <th className="px-4 py-3">CO2 Saved</th>
                  <th className="px-6 py-3 text-right">EcoPoints</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((entry) => (
                  <tr
                    key={entry.id}
                    className={
                      entry.isCurrentUser
                        ? 'bg-emerald-50/70'
                        : 'transition-colors hover:bg-slate-50/70'
                    }
                  >
                    <td className="px-6 py-3.5 font-display text-base font-extrabold tabular-nums">
                      {entry.rank === 1 ? (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                          1
                        </span>
                      ) : entry.rank === 2 ? (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-slate-800">
                          2
                        </span>
                      ) : entry.rank === 3 ? (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-orange-800">
                          3
                        </span>
                      ) : (
                        <span className="pl-2 text-slate-500">#{entry.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {entry.name}{' '}
                        {entry.isCurrentUser && (
                          <span className="ml-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {entry.totalDistanceKm} km total
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{entry.department}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-700 tabular-nums">
                      {entry.greenTripsCount} / {entry.totalTrips}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 tabular-nums">
                        <Flame className="h-3 w-3" />
                        {entry.currentStreak}d
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-emerald-600 tabular-nums">
                      {entry.totalCo2SavedKg.toFixed(2)} kg
                    </td>
                    <td className="px-6 py-3.5 text-right font-display font-extrabold text-slate-900 tabular-nums">
                      {entry.ecoPoints} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Streak Badges */}
      {tab === 'badges' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((badge) => {
            const pct = Math.min(100, Math.round((badge.progress / badge.threshold) * 100));
            return (
              <div
                key={badge.id}
                className={`card p-5 ${badge.unlocked ? 'border-emerald-200' : 'opacity-85'}`}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                      badge.unlocked
                        ? TIER_STYLES[badge.tier]
                        : 'border-slate-200 bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Award className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      badge.unlocked
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : badge.tier}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                  {badge.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {badge.description}
                </p>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600 tabular-nums">
                    <span>Progress</span>
                    <span>
                      {Math.min(badge.progress, badge.threshold)} / {badge.threshold}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        badge.unlocked ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* My Vouchers */}
      {tab === 'vouchers' && (
        <div className="space-y-3">
          {redemptions.length === 0 ? (
            <div className="card p-10 text-center">
              <Leaf className="mx-auto h-9 w-9 text-emerald-500" />
              <p className="mt-3 font-bold text-slate-900">No redeemed vouchers yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Redeem your EcoPoints from the Perks tab to get instant coupon codes.
              </p>
            </div>
          ) : (
            redemptions.map((item) => (
              <div
                key={item.id}
                className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <CategoryIcon category={item.reward.category} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{item.reward.title}</h4>
                    <p className="text-xs text-slate-500">
                      {item.reward.partnerName} · Redeemed {formatDate(item.redeemedAt)} ·{' '}
                      <span className="tabular-nums">{item.pointsSpent} pts</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <code className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50 px-3.5 py-2 font-mono text-sm font-bold text-emerald-800">
                    {item.voucherCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyCode(item.voucherCode)}
                    className="btn-secondary p-2.5"
                    title="Copy voucher code"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
