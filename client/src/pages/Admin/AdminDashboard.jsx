import { useState, useEffect, useCallback } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  BarChart3,
  Activity,
  Zap,
  RefreshCw,
  ShieldAlert,
  ArrowRightLeft,
  Users,
  MapPin,
  FileStack,
  Download,
  Plus,
  Search
} from 'lucide-react';
import { getAllGrievances } from '../../api/grievances';
import { getDepartments, createDepartment, updateDepartment } from '../../api/departments';
import { getMunicipalities, createMunicipality, updateMunicipality } from '../../api/municipalities';
import { getAllUsers, updateUserByAdmin } from '../../api/auth';
import { getAdminMetrics, getDepartmentPerformance, manualOverrideRoute } from '../../api/dashboard';
import { useAuth } from '../../context/useAuth';
import { OverrideModal, DepartmentModal, MunicipalityModal } from './AdminModals';
import toast from 'react-hot-toast';

const USER_ROLES = ['citizen', 'police', 'hospital', 'ngo', 'municipal', 'department', 'admin'];

const EMPTY_DEPT_FORM = {
  _id: null,
  name: '',
  code: '',
  description: '',
  contactEmail: '',
  contactPhone: '',
  categories: [],
  isActive: true,
};

const EMPTY_MUNI_FORM = {
  _id: null,
  name: '',
  state: '',
  code: '',
  isActive: true,
};

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [users, setUsers] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMunicipality, setSelectedMunicipality] = useState('');

  const [grievanceSearch, setGrievanceSearch] = useState('');
  const [grievanceStatusFilter, setGrievanceStatusFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  const [isOverrideOpen, setIsOverrideOpen] = useState(false);
  const [overrideData, setOverrideData] = useState({ grievanceId: '', targetDepartment: '', note: '' });
  const [isOverriding, setIsOverriding] = useState(false);

  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [deptForm, setDeptForm] = useState(EMPTY_DEPT_FORM);
  const [isSavingDept, setIsSavingDept] = useState(false);

  const [isMuniModalOpen, setIsMuniModalOpen] = useState(false);
  const [muniForm, setMuniForm] = useState(EMPTY_MUNI_FORM);
  const [isSavingMuni, setIsSavingMuni] = useState(false);

  const fetchData = useCallback(async (muniId = selectedMunicipality) => {
    setIsLoading(true);
    try {
      const params = muniId ? { municipality: muniId } : {};
      const [metricsData, perfData, grievanceData, deptData, muniData, usersRes] = await Promise.all([
        getAdminMetrics(params),
        getDepartmentPerformance(params),
        getAllGrievances({ limit: 500, ...params }),
        getDepartments(),
        getMunicipalities(true),
        getAllUsers(),
      ]);

      setMetrics(metricsData);
      setPerformance(Array.isArray(perfData) ? perfData : []);
      setGrievances(grievanceData?.items || []);
      setDepartments(Array.isArray(deptData) ? deptData : []);
      setMunicipalities(Array.isArray(muniData) ? muniData : []);
      setUsers(usersRes?.users || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load command center data');
    } finally {
      setIsLoading(false);
    }
  }, [selectedMunicipality]);

  useEffect(() => {
    fetchData(selectedMunicipality);
  }, [fetchData, selectedMunicipality]);

  const filteredGrievances = grievances.filter((g) => {
    if (grievanceStatusFilter !== 'ALL' && g.status !== grievanceStatusFilter) return false;
    if (grievanceSearch.trim()) {
      const q = grievanceSearch.trim().toLowerCase();
      const hay = `${g._id} ${g.title} ${g.category} ${g.department?.name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      const hay = `${u.name} ${u.email} ${u.role} ${u.municipality?.name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleOverride = async (e) => {
    e.preventDefault();
    setIsOverriding(true);
    try {
      const res = await manualOverrideRoute(
        overrideData.grievanceId.trim(),
        overrideData.targetDepartment,
        overrideData.note.trim()
      );
      toast.success(res.message || 'Routing override successful');
      setIsOverrideOpen(false);
      setOverrideData({ grievanceId: '', targetDepartment: '', note: '' });
      window.dispatchEvent(new Event('notifications-updated'));
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Routing override failed');
    } finally {
      setIsOverriding(false);
    }
  };

  const handleUserUpdate = async (userId, updates) => {
    try {
      const res = await updateUserByAdmin(userId, updates);
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.user : u)));
      toast.success('User updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user');
    }
  };

  const handleExportUsers = () => {
    const headers = ['ID', 'Name', 'Email', 'Role', 'Municipality', 'Department', 'Active'];
    const rows = filteredUsers.map((u) => [
      u._id,
      `"${(u.name || '').replace(/"/g, '""')}"`,
      u.email,
      u.role,
      `"${(u.municipality?.name || '').replace(/"/g, '""')}"`,
      `"${(u.department?.name || '').replace(/"/g, '""')}"`,
      u.isActive ? 'Yes' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `civicconnect-users-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Users CSV exported');
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    setIsSavingDept(true);
    try {
      const payload = {
        name: deptForm.name.trim(),
        code: deptForm.code.trim().toUpperCase(),
        description: deptForm.description.trim(),
        contactEmail: deptForm.contactEmail.trim(),
        contactPhone: deptForm.contactPhone.trim(),
        categories: deptForm.categories,
        isActive: deptForm.isActive,
      };
      if (deptForm._id) {
        await updateDepartment(deptForm._id, payload);
        toast.success('Department updated');
      } else {
        await createDepartment(payload);
        toast.success('Department created');
      }
      setIsDeptModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save department');
    } finally {
      setIsSavingDept(false);
    }
  };

  const handleSaveMunicipality = async (e) => {
    e.preventDefault();
    setIsSavingMuni(true);
    try {
      const payload = {
        name: muniForm.name.trim(),
        state: muniForm.state.trim(),
        code: muniForm.code.trim().toUpperCase(),
        isActive: muniForm.isActive,
      };
      if (muniForm._id) {
        await updateMunicipality(muniForm._id, payload);
        toast.success('Municipality updated');
      } else {
        await createMunicipality(payload);
        toast.success('Municipality created');
      }
      setIsMuniModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save municipality');
    } finally {
      setIsSavingMuni(false);
    }
  };

  if (isLoading && !metrics) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-ai" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col xl:flex-row justify-between xl:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Command Center</h1>
          <p className="text-gray-400">System-wide AI Routing &amp; Operations Overview</p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={selectedMunicipality}
            onChange={(e) => setSelectedMunicipality(e.target.value)}
            className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white"
          >
            <option value="" className="bg-surface text-white">All Municipalities</option>
            {municipalities.map((m) => (
              <option key={m._id} value={m._id} className="bg-surface text-white">{m.name}</option>
            ))}
          </select>

          <div className="bg-black/20 p-1 rounded-lg border border-white/10 flex flex-wrap">
            {[
              { id: 'overview', label: 'Overview', icon: null },
              { id: 'grievances', label: 'Grievances', icon: FileStack },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'departments', label: 'Departments', icon: ShieldAlert },
              { id: 'municipalities', label: 'Municipalities', icon: MapPin },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1.5 ${
                    activeTab === tab.id ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Button variant="danger" onClick={() => setIsOverrideOpen(true)} className="gap-2">
            <ShieldAlert className="h-4 w-4" />
            Manual Override
          </Button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 border-ai/20 bg-ai/5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-400">Total Active Cases</p>
                  <h3 className="text-3xl font-bold text-white mt-2">{metrics?.totalActive ?? 0}</h3>
                  <p className="text-xs text-gray-400 mt-2">
                    {metrics?.totalGrievances ?? 0} total · {metrics?.resolutionRate ?? 0}% resolved
                  </p>
                </div>
                <Activity className="h-6 w-6 text-ai" />
              </div>
            </Card>

            <Card className="p-6 border-primary/20 bg-primary/5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-400">Avg Resolution Speed</p>
                  <h3 className="text-3xl font-bold text-white mt-2">{metrics?.processingSpeedAvg ?? 'N/A'}</h3>
                  <p className="text-xs text-gray-400 mt-2">{metrics?.resolvedCount ?? 0} resolved cases</p>
                </div>
                <Zap className="h-6 w-6 text-primary" />
              </div>
            </Card>

            <Card className="p-6 border-success/20 bg-success/5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-400">AI Routing Confidence</p>
                  <h3 className="text-3xl font-bold text-white mt-2">{metrics?.aiAccuracy ?? '0.0%'}</h3>
                  <p className="text-xs text-gray-400 mt-2">Mean classifier confidence</p>
                </div>
                <BarChart3 className="h-6 w-6 text-success" />
              </div>
            </Card>

            <Card className="p-6 border-danger/20 bg-danger/5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-danger">Critical &amp; High Alerts</p>
                  <h3 className="text-3xl font-bold text-white mt-2">{metrics?.criticalAlerts ?? 0}</h3>
                  <p className="text-xs text-gray-400 mt-2">Active escalations</p>
                </div>
                <ShieldAlert className="h-6 w-6 text-danger" />
              </div>
            </Card>
          </div>

          <Card className="p-6 overflow-x-auto">
            <h3 className="text-lg font-semibold text-white mb-6">Cross-Department Matrix</h3>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 text-sm">
                  <th className="pb-3 font-medium">Department</th>
                  <th className="pb-3 font-medium">Resolved</th>
                  <th className="pb-3 font-medium">Pending</th>
                  <th className="pb-3 font-medium">Avg Speed</th>
                  <th className="pb-3 font-medium">Efficiency</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {performance.map((dept, idx) => (
                  <tr key={dept.deptId || idx} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-4 font-medium text-white">{dept.dept}</td>
                    <td className="py-4 text-success font-semibold">{dept.resolved}</td>
                    <td className="py-4 text-warning">{dept.pending}</td>
                    <td className="py-4 text-gray-300">{dept.speed}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-28 h-2 bg-black/40 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              dept.efficiency >= 90 ? 'bg-success' : dept.efficiency >= 70 ? 'bg-primary' : 'bg-warning'
                            }`}
                            style={{ width: `${dept.efficiency}%` }}
                          />
                        </div>
                        <span className="text-gray-300">{dept.efficiency}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {activeTab === 'grievances' && (
        <Card className="p-6">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
            <h3 className="text-lg font-semibold text-white">All Grievances ({filteredGrievances.length})</h3>
            <div className="flex flex-wrap gap-3">
              <div className="relative w-56">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                <Input
                  value={grievanceSearch}
                  onChange={(e) => setGrievanceSearch(e.target.value)}
                  placeholder="Search ID, title..."
                  className="pl-9 h-10"
                />
              </div>
              <select
                value={grievanceStatusFilter}
                onChange={(e) => setGrievanceStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white"
              >
                <option value="ALL" className="bg-surface text-white">All Statuses</option>
                <option value="SUBMITTED" className="bg-surface text-white">Submitted</option>
                <option value="AI_REVIEW" className="bg-surface text-white">AI Review</option>
                <option value="ASSIGNED" className="bg-surface text-white">Assigned</option>
                <option value="IN_PROGRESS" className="bg-surface text-white">In Progress</option>
                <option value="RESOLVED" className="bg-surface text-white">Resolved</option>
                <option value="REJECTED" className="bg-surface text-white">Rejected</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 text-sm">
                  <th className="pb-3 font-medium">ID</th>
                  <th className="pb-3 font-medium">Title &amp; Citizen</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Department</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredGrievances.map((g) => (
                  <tr key={g._id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-4 font-mono text-xs text-gray-400">#{g._id.slice(-6)}</td>
                    <td className="py-4 max-w-xs">
                      <p className="text-white font-medium truncate">{g.title}</p>
                      <p className="text-xs text-gray-400">
                        {g.citizen?.name || 'Citizen'} · {g.municipality?.name || 'Unassigned'}
                      </p>
                    </td>
                    <td className="py-4"><Badge variant="ai">{g.category}</Badge></td>
                    <td className="py-4 text-gray-300">{g.department?.name || 'Pending'}</td>
                    <td className="py-4">
                      <Badge
                        variant={
                          g.status === 'RESOLVED'
                            ? 'success'
                            : g.status === 'IN_PROGRESS'
                              ? 'primary'
                              : g.status === 'ASSIGNED'
                                ? 'ai'
                                : g.status === 'REJECTED'
                                  ? 'danger'
                                  : 'warning'
                        }
                      >
                        {g.status}
                      </Badge>
                    </td>
                    <td className="py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setOverrideData({
                            grievanceId: g._id,
                            targetDepartment: g.department?._id || '',
                            note: '',
                          });
                          setIsOverrideOpen(true);
                        }}
                        className="gap-1 text-xs"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" /> Re-route
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === 'users' && (
        <Card className="p-6">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
            <h3 className="text-lg font-semibold text-white">Users Management ({filteredUsers.length})</h3>
            <div className="flex flex-wrap gap-3">
              <div className="relative w-56">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="pl-9 h-10"
                />
              </div>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white"
              >
                <option value="ALL" className="bg-surface text-white">All Roles</option>
                {USER_ROLES.map((r) => (
                  <option key={r} value={r} className="bg-surface text-white capitalize">{r}</option>
                ))}
              </select>
              <Button variant="outline" size="sm" onClick={handleExportUsers} className="gap-2 h-10">
                <Download className="h-4 w-4" /> Export CSV
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 text-sm">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Municipality</th>
                  <th className="pb-3 font-medium">Department</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredUsers.map((u) => {
                  const isSelf = u._id === currentUser?.id || u._id === currentUser?._id;
                  return (
                    <tr key={u._id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-4">
                        <p className="text-white font-semibold">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </td>
                      <td className="py-4">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleUserUpdate(u._id, { role: e.target.value })}
                          className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-xs text-white capitalize disabled:opacity-50"
                        >
                          {USER_ROLES.map((r) => (
                            <option key={r} value={r} className="bg-surface text-white capitalize">{r}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4">
                        <select
                          value={u.municipality?._id || u.municipality || ''}
                          onChange={(e) => handleUserUpdate(u._id, { municipality: e.target.value || null })}
                          className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-xs text-white max-w-[180px]"
                        >
                          <option value="" className="bg-surface text-gray-400">None</option>
                          {municipalities.map((m) => (
                            <option key={m._id} value={m._id} className="bg-surface text-white">{m.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4">
                        <select
                          value={u.department?._id || u.department || ''}
                          onChange={(e) => handleUserUpdate(u._id, { department: e.target.value || null })}
                          disabled={u.role === 'citizen'}
                          className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-xs text-white max-w-[180px] disabled:opacity-40"
                        >
                          <option value="" className="bg-surface text-gray-400">Unassigned</option>
                          {departments.map((d) => (
                            <option key={d._id} value={d._id} className="bg-surface text-white">{d.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4">
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </Badge>
                      </td>
                      <td className="py-4 text-right">
                        <Button
                          variant={u.isActive ? 'danger' : 'primary'}
                          size="sm"
                          disabled={isSelf}
                          onClick={() => handleUserUpdate(u._id, { isActive: !u.isActive })}
                          className="text-xs"
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === 'departments' && (
        <Card className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-white">Department Management</h3>
            <Button
              size="sm"
              onClick={() => {
                setDeptForm(EMPTY_DEPT_FORM);
                setIsDeptModalOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Department
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 text-sm">
                  <th className="pb-3 font-medium">Code</th>
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Categories</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {departments.map((dept) => (
                  <tr key={dept._id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-4 font-mono text-gray-300">{dept.code}</td>
                    <td className="py-4 text-white font-semibold">{dept.name}</td>
                    <td className="py-4 text-gray-400">
                      <div className="flex flex-wrap gap-1">
                        {dept.categories?.map((c) => (
                          <span key={c} className="bg-white/5 px-2 py-0.5 rounded text-xs">{c}</span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4">
                      <Badge variant={dept.isActive ? 'success' : 'danger'}>
                        {dept.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDeptForm({
                            _id: dept._id,
                            name: dept.name || '',
                            code: dept.code || '',
                            description: dept.description || '',
                            contactEmail: dept.contactEmail || '',
                            contactPhone: dept.contactPhone || '',
                            categories: dept.categories || [],
                            isActive: Boolean(dept.isActive),
                          });
                          setIsDeptModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === 'municipalities' && (
        <Card className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-white">Municipal Corporations</h3>
            <Button
              size="sm"
              onClick={() => {
                setMuniForm(EMPTY_MUNI_FORM);
                setIsMuniModalOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Municipality
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 text-sm">
                  <th className="pb-3 font-medium">Code</th>
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">State</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {municipalities.map((m) => (
                  <tr key={m._id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-4 font-mono text-gray-300">{m.code || '—'}</td>
                    <td className="py-4 text-white font-semibold">{m.name}</td>
                    <td className="py-4 text-gray-400">{m.state}</td>
                    <td className="py-4">
                      <Badge variant={m.isActive ? 'success' : 'danger'}>
                        {m.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setMuniForm({
                            _id: m._id,
                            name: m.name || '',
                            state: m.state || '',
                            code: m.code || '',
                            isActive: Boolean(m.isActive),
                          });
                          setIsMuniModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <OverrideModal
        isOpen={isOverrideOpen}
        onClose={() => setIsOverrideOpen(false)}
        grievances={grievances}
        departments={departments}
        overrideData={overrideData}
        setOverrideData={setOverrideData}
        onSubmit={handleOverride}
        isSaving={isOverriding}
      />

      <DepartmentModal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        deptForm={deptForm}
        setDeptForm={setDeptForm}
        onSubmit={handleSaveDepartment}
        isSaving={isSavingDept}
      />

      <MunicipalityModal
        isOpen={isMuniModalOpen}
        onClose={() => setIsMuniModalOpen(false)}
        muniForm={muniForm}
        setMuniForm={setMuniForm}
        onSubmit={handleSaveMunicipality}
        isSaving={isSavingMuni}
      />
    </div>
  );
}
