import { useState } from 'react';
import { AlertTriangle, Lock, Save, Trash2, User } from 'lucide-react';
import { userApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import { MODE_LIST } from '../utils/format';

export default function SettingsPage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    defaultMode: user?.defaultMode || 'metro',
    monthlyGoalKg: String(user?.monthlyGoalKg ?? 50),
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const goal = Number(profile.monthlyGoalKg);
    if (!Number.isFinite(goal) || goal < 1) {
      toast.error('Monthly carbon target must be at least 1 kg.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await userApi.updateProfile({
        name: profile.name.trim(),
        department: profile.department.trim() || 'Commuter',
        defaultMode: profile.defaultMode,
        monthlyGoalKg: goal,
      });
      updateLocalUser(res.data.user);
      toast.success('Profile preferences updated.');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await userApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleClearTrips = async () => {
    setClearing(true);
    try {
      const res = await userApi.clearTrips();
      updateLocalUser({ ecoPoints: res.data.user.ecoPoints });
      setConfirmClearOpen(false);
      toast.success(res.message || 'All trip data cleared.');
    } catch (err) {
      toast.error(err.message || 'Could not clear trip data.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-slate-900">
          Profile & Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your commute defaults, monthly carbon target, password, and account data.
        </p>
      </div>

      {/* Profile Preferences */}
      <form onSubmit={handleProfileSave} className="card space-y-5 p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Commuter Profile
            </h3>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="set-name">
              Full Name
            </label>
            <input
              id="set-name"
              type="text"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text" htmlFor="set-dept">
              Team / Campus Department
            </label>
            <input
              id="set-dept"
              type="text"
              value={profile.department}
              onChange={(e) => setProfile({ ...profile, department: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="set-mode">
              Default Commute Mode
            </label>
            <select
              id="set-mode"
              value={profile.defaultMode}
              onChange={(e) => setProfile({ ...profile, defaultMode: e.target.value })}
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
            <label className="label-text" htmlFor="set-goal">
              Monthly Carbon Target (kg CO2)
            </label>
            <input
              id="set-goal"
              type="number"
              min="1"
              max="2000"
              step="1"
              value={profile.monthlyGoalKg}
              onChange={(e) =>
                setProfile({ ...profile, monthlyGoalKg: e.target.value })
              }
              className="input-field tabular-nums"
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            <Save className="h-4 w-4" />
            <span>{savingProfile ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange} className="card space-y-5 p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Security & Password
            </h3>
            <p className="text-xs text-slate-500">
              Passwords are stored securely using bcrypt hashing.
            </p>
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="cur-pass">
            Current Password
          </label>
          <input
            id="cur-pass"
            type="password"
            value={passwords.currentPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, currentPassword: e.target.value })
            }
            className="input-field"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="new-pass">
              New Password
            </label>
            <input
              id="new-pass"
              type="password"
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, newPassword: e.target.value })
              }
              className="input-field"
              placeholder="Min 6 characters"
              required
            />
          </div>
          <div>
            <label className="label-text" htmlFor="conf-pass">
              Confirm New Password
            </label>
            <input
              id="conf-pass"
              type="password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, confirmPassword: e.target.value })
              }
              className="input-field"
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingPassword} className="btn-secondary">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Clear Account Trip Data
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Permanently deletes all of your logged trips and resets your EcoPoints
                balance to 0.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="btn-danger shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Trips
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all trip history?"
        description="This permanently removes every trip associated with your account and resets your EcoPoints to zero. This action cannot be undone."
        confirmLabel="Yes, Clear Data"
        danger
        loading={clearing}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearTrips}
      />
    </div>
  );
}
