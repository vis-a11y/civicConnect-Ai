import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ShieldAlert, ArrowRightLeft, X } from 'lucide-react';

const ALL_CATEGORIES = [
  'POTHOLE',
  'GARBAGE',
  'STREETLIGHT',
  'WATER',
  'DRAINAGE',
  'TRAFFIC',
  'PUBLIC_SAFETY',
  'PARK',
  'ENCROACHMENT',
  'OTHER',
];

export function OverrideModal({
  isOpen,
  onClose,
  grievances,
  departments,
  overrideData,
  setOverrideData,
  onSubmit,
  isSaving,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2 text-danger">
            <ShieldAlert className="h-5 w-5" />
            <h2 className="text-xl font-bold">Manual Route Override</h2>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Select Grievance</label>
            <select
              className="flex h-11 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white mb-2"
              value={grievances.some((g) => g._id === overrideData.grievanceId) ? overrideData.grievanceId : ''}
              onChange={(e) => setOverrideData({ ...overrideData, grievanceId: e.target.value })}
            >
              <option value="" className="bg-surface text-gray-400">Pick from list or enter ID below</option>
              {grievances.map((g) => (
                <option key={g._id} value={g._id} className="bg-surface text-white">
                  #{g._id.slice(-6)} · {g.title.slice(0, 35)} ({g.status})
                </option>
              ))}
            </select>

            <Input
              placeholder="Grievance ID or 6-char suffix"
              value={overrideData.grievanceId}
              onChange={(e) => setOverrideData({ ...overrideData, grievanceId: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-center">
            <ArrowRightLeft className="h-5 w-5 text-gray-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Target Department</label>
            <select
              className="flex h-12 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
              value={overrideData.targetDepartment}
              onChange={(e) => setOverrideData({ ...overrideData, targetDepartment: e.target.value })}
              required
            >
              <option value="" disabled className="bg-surface text-gray-400">Select department</option>
              {departments
                .filter((d) => d.isActive)
                .map((d) => (
                  <option key={d._id} value={d._id} className="bg-surface text-white">
                    {d.name} ({d.code})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Audit Note (Optional)</label>
            <textarea
              rows={2}
              value={overrideData.note}
              onChange={(e) => setOverrideData({ ...overrideData, note: e.target.value })}
              placeholder="Reason for re-routing..."
              className="w-full rounded-lg bg-black/20 border border-white/10 px-3 py-2 text-sm text-white resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="danger" isLoading={isSaving}>Execute Override</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DepartmentModal({ isOpen, onClose, deptForm, setDeptForm, onSubmit, isSaving }) {
  if (!isOpen) return null;

  const toggleCategory = (cat) => {
    const exists = deptForm.categories.includes(cat);
    const next = exists
      ? deptForm.categories.filter((c) => c !== cat)
      : [...deptForm.categories, cat];
    setDeptForm({ ...deptForm, categories: next });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">
            {deptForm._id ? 'Edit Department' : 'Create Department'}
          </h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
              <Input
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                placeholder="Public Works & Roads"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Code</label>
              <Input
                value={deptForm.code}
                onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                placeholder="PWD"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
            <Input
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              placeholder="Department responsibilities..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Contact Email</label>
              <Input
                type="email"
                value={deptForm.contactEmail}
                onChange={(e) => setDeptForm({ ...deptForm, contactEmail: e.target.value })}
                placeholder="pwd@civicconnect.in"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Contact Phone</label>
              <Input
                value={deptForm.contactPhone}
                onChange={(e) => setDeptForm({ ...deptForm, contactPhone: e.target.value })}
                placeholder="e.g. 1916 or +91-22-22694725"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Categories</label>
            <div className="grid grid-cols-2 gap-2">
              {ALL_CATEGORIES.map((cat) => (
                <label
                  key={cat}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 bg-black/20 text-xs text-gray-300 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={deptForm.categories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="accent-teal-500"
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={deptForm.isActive}
              onChange={(e) => setDeptForm({ ...deptForm, isActive: e.target.checked })}
              className="accent-teal-500"
            />
            Department is active
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>
              {deptForm._id ? 'Update Department' : 'Create Department'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MunicipalityModal({ isOpen, onClose, muniForm, setMuniForm, onSubmit, isSaving }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">
            {muniForm._id ? 'Edit Municipality' : 'Create Municipality'}
          </h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Municipality Name</label>
            <Input
              value={muniForm.name}
              onChange={(e) => setMuniForm({ ...muniForm, name: e.target.value })}
              placeholder="Pune Municipal Corporation"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">State / Region</label>
              <Input
                value={muniForm.state}
                onChange={(e) => setMuniForm({ ...muniForm, state: e.target.value })}
                placeholder="Maharashtra"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Code</label>
              <Input
                value={muniForm.code}
                onChange={(e) => setMuniForm({ ...muniForm, code: e.target.value.toUpperCase() })}
                placeholder="PMC"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={muniForm.isActive}
              onChange={(e) => setMuniForm({ ...muniForm, isActive: e.target.checked })}
              className="accent-teal-500"
            />
            Municipality is active
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>
              {muniForm._id ? 'Update Municipality' : 'Create Municipality'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
