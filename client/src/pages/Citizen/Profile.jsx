import { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { User, Phone, Mail, BadgeCheck, Loader2, Lock, Building2, Shield } from 'lucide-react';
import { getProfile, updateProfile, changePassword } from '../../api/auth';
import { getMunicipalities } from '../../api/municipalities';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [municipality, setMunicipality] = useState(
    typeof user?.municipality === 'object' ? user?.municipality?._id || '' : user?.municipality || ''
  );
  const [municipalities, setMunicipalities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    getMunicipalities().then(setMunicipalities).catch(() => {});
    getProfile()
      .then((res) => {
        if (res?.user) {
          setName(res.user.name || '');
          setPhone(res.user.phone || '');
          setMunicipality(
            typeof res.user.municipality === 'object'
              ? res.user.municipality?._id || ''
              : res.user.municipality || ''
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        ...(user?.role?.toLowerCase() === 'citizen' ? { municipality: municipality || null } : {}),
      };
      const res = await updateProfile(payload);
      updateUser(res.user);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setIsChangingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (!user) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="animate-spin text-primary h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">My Profile</h1>
        <p className="text-gray-400">Manage your personal information and security settings.</p>
      </div>

      <Card className="p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-primary/20 to-ai/20" />

        <div className="relative z-10 flex flex-col items-center mb-8 mt-4">
          <div className="h-24 w-24 rounded-full bg-surface border-4 border-background flex items-center justify-center shadow-xl">
            <User className="h-10 w-10 text-gray-400" />
          </div>
          <h2 className="text-xl font-bold text-white mt-3 flex items-center gap-2">
            {user.name} <BadgeCheck className="h-5 w-5 text-primary" />
          </h2>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            <span className="px-3 py-1 bg-black/40 border border-white/10 rounded-full text-xs text-primary uppercase font-semibold">
              {user.role}
            </span>
            {user.municipality?.name && (
              <span className="px-3 py-1 bg-black/40 border border-white/10 rounded-full text-xs text-gray-300 flex items-center gap-1">
                <Building2 className="h-3 w-3 text-ai" />
                {user.municipality.name}
              </span>
            )}
            {user.department?.name && (
              <span className="px-3 py-1 bg-black/40 border border-white/10 rounded-full text-xs text-gray-300 flex items-center gap-1">
                <Shield className="h-3 w-3 text-success" />
                {user.department.name}
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                <Input value={name} onChange={(e) => setName(e.target.value)} className="pl-10" required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                <Input value={user.email || ''} disabled className="pl-10 opacity-70" />
              </div>
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-10"
                  placeholder="+1 (555) 000-0000"
                />
              </div>
            </div>

            {user.role?.toLowerCase() === 'citizen' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Default Municipality</label>
                <select
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="flex h-12 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="" className="bg-surface text-gray-400">None selected</option>
                  {municipalities.map((m) => (
                    <option key={m._id} value={m._id} className="bg-surface text-white">
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-6 border-t border-white/10">
            <Button type="submit" isLoading={isLoading}>Save Changes</Button>
          </div>
        </form>
      </Card>

      <Card className="p-8">
        <div className="flex items-center gap-2 mb-6">
          <Lock className="h-5 w-5 text-primary" />
          <h3 className="text-xl font-bold text-white">Change Password</h3>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Current Password</label>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">New Password</label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Confirm New Password</label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-white/10">
            <Button type="submit" variant="outline" isLoading={isChangingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
