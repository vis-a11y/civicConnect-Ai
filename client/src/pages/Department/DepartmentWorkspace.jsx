import { useState, useEffect, useCallback } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  Check,
  Clock,
  MapPin,
  Zap,
  Bot,
  MessageSquare,
  Image as ImageIcon,
  X,
  Search,
  UserCheck,
  XCircle
} from 'lucide-react';
import {
  getAllGrievances,
  updateGrievanceStatus,
  assignGrievance,
  addComment
} from '../../api/grievances';
import { getDepartments } from '../../api/departments';
import { useAuth } from '../../context/useAuth';
import { getAssetUrl } from '../../utils/media';
import toast from 'react-hot-toast';

function formatLocation(loc) {
  if (!loc) return 'Unknown Location';
  if (typeof loc === 'string') return loc;
  return [loc.address, loc.city].filter(Boolean).join(', ') || 'Unknown Location';
}

function getPriorityVariant(priority) {
  if (priority === 'CRITICAL' || priority === 'HIGH') return 'danger';
  if (priority === 'MEDIUM') return 'warning';
  return 'default';
}

export default function DepartmentWorkspace() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [updateNotes, setUpdateNotes] = useState('');
  const [resolutionImage, setResolutionImage] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const [data, depts] = await Promise.all([
        getAllGrievances({ limit: 200 }),
        getDepartments().catch(() => []),
      ]);
      setTasks(data.items || []);
      setDepartments(Array.isArray(depts) ? depts : []);
    } catch {
      toast.error('Failed to load task queue');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const filteredTasks = tasks.filter((t) => {
    const prio = t.priority || t.ai?.priority || 'MEDIUM';
    if (priorityFilter !== 'ALL' && prio !== priorityFilter) return false;

    if (departmentFilter !== 'ALL') {
      if (departmentFilter === 'MINE' && user?.department?._id) {
        if (t.department?._id !== user.department._id) return false;
      } else if (t.department?._id !== departmentFilter) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${t.title} ${t.description} ${t.category} ${formatLocation(t.location)} ${t._id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const pending = filteredTasks.filter((t) => ['SUBMITTED', 'AI_REVIEW', 'ASSIGNED'].includes(t.status));
  const active = filteredTasks.filter((t) => t.status === 'IN_PROGRESS');
  const closed = filteredTasks.filter((t) => ['RESOLVED', 'REJECTED'].includes(t.status));

  const openTaskModal = (task) => {
    setSelectedTask(task);
    setUpdateNotes('');
    setResolutionImage(null);
    setCommentText('');
  };

  const updateStatus = async (id, newStatus) => {
    if ((newStatus === 'RESOLVED' || newStatus === 'REJECTED') && !updateNotes.trim()) {
      toast.error(
        newStatus === 'RESOLVED'
          ? 'Please enter resolution notes before resolving.'
          : 'Please provide a reason before rejecting.'
      );
      return;
    }

    setIsUpdatingStatus(true);
    try {
      let payload;
      if (resolutionImage || updateNotes.trim()) {
        payload = new FormData();
        payload.append('status', newStatus);
        if (updateNotes.trim()) payload.append('resolutionNote', updateNotes.trim());
        if (resolutionImage) payload.append('resolutionImage', resolutionImage);
      } else {
        payload = { status: newStatus };
      }

      const updated = await updateGrievanceStatus(id, payload);
      const updatedDoc = updated.grievance || updated;
      setTasks((prev) => prev.map((t) => (t._id === id ? { ...t, ...updatedDoc, status: newStatus } : t)));
      setSelectedTask(null);
      setUpdateNotes('');
      setResolutionImage(null);
      window.dispatchEvent(new Event('notifications-updated'));
      toast.success(`Grievance marked as ${newStatus.replace('_', ' ')}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleClaimTask = async (id) => {
    try {
      const res = await assignGrievance(id, {});
      const updatedDoc = res.grievance || res;
      setTasks((prev) => prev.map((t) => (t._id === id ? updatedDoc : t)));
      setSelectedTask(updatedDoc);
      toast.success('Grievance assigned to you');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to claim grievance');
    }
  };

  const handleResolutionImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Proof image must be 5MB or smaller');
      e.target.value = '';
      return;
    }
    setResolutionImage(file);
    e.target.value = '';
  };

  const handleAddComment = async (id) => {
    if (!commentText.trim()) return;
    setIsSubmittingComment(true);
    try {
      const updatedComments = await addComment(id, commentText);
      setTasks((prev) => prev.map((t) => (t._id === id ? { ...t, comments: updatedComments } : t)));
      if (selectedTask && selectedTask._id === id) {
        setSelectedTask({ ...selectedTask, comments: updatedComments });
      }
      setCommentText('');
      window.dispatchEvent(new Event('notifications-updated'));
      toast.success('Comment added');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add comment');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const renderTaskCard = (task) => {
    const prio = task.priority || task.ai?.priority || 'MEDIUM';
    const borderClass =
      prio === 'CRITICAL' || prio === 'HIGH'
        ? 'border-l-danger'
        : prio === 'MEDIUM'
          ? 'border-l-warning'
          : 'border-l-primary';

    return (
      <Card
        key={task._id}
        hoverEffect
        className={`p-4 cursor-pointer mb-3 border-l-4 ${borderClass} bg-surface/50 hover:bg-surface`}
        onClick={() => openTaskModal(task)}
      >
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-semibold text-white text-sm line-clamp-1">{task.title}</h4>
          <span className="text-[10px] text-gray-500 whitespace-nowrap ml-2">
            {new Date(task.createdAt).toLocaleDateString()}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-3">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{formatLocation(task.location)}</span>
        </div>

        {task.ai?.processed && (
          <div className="flex items-center justify-between gap-2 mb-3 bg-ai/10 p-1.5 rounded border border-ai/20">
            <div className="flex items-center gap-1.5 min-w-0">
              <Bot className="h-3.5 w-3.5 text-ai shrink-0" />
              <span className="text-[10px] text-ai font-medium truncate">
                {task.department?.name || task.category} ({Math.round((task.ai.confidence || 0) * 100)}%)
              </span>
            </div>
            {task.status === 'REJECTED' && <Badge variant="danger">REJECTED</Badge>}
          </div>
        )}

        <div className="flex justify-between items-center">
          <Badge variant={getPriorityVariant(prio)}>{prio}</Badge>
          <span className="text-[10px] font-mono text-gray-500">#{task._id.slice(-6)}</span>
        </div>
      </Card>
    );
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col">
      <div className="mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">
            Department Workspace {user?.municipality?.name ? `- ${user.municipality.name}` : ''}
          </h1>
          <p className="text-gray-400">Operational grievance lanes</p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="pl-9 h-10"
            />
          </div>

          <select
            className="flex h-10 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option value="ALL" className="bg-surface text-white">All Departments</option>
            {user?.department?._id && (
              <option value="MINE" className="bg-surface text-white">
                My Department ({user.department.name})
              </option>
            )}
            {departments.map((d) => (
              <option key={d._id} value={d._id} className="bg-surface text-white">
                {d.name}
              </option>
            ))}
          </select>

          <select
            className="flex h-10 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL" className="bg-surface text-white">All Priorities</option>
            <option value="CRITICAL" className="bg-surface text-white">Critical</option>
            <option value="HIGH" className="bg-surface text-white">High Priority</option>
            <option value="MEDIUM" className="bg-surface text-white">Medium Priority</option>
            <option value="LOW" className="bg-surface text-white">Low Priority</option>
          </select>

          <Button variant="outline" onClick={fetchTasks} isLoading={isLoading}>
            Refresh Queue
          </Button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="flex flex-col bg-surface/20 rounded-xl p-4 border border-white/5 max-h-[70vh]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-warning" /> Pending
            </h3>
            <span className="bg-warning/20 text-warning text-xs font-bold px-2 py-0.5 rounded-full">
              {pending.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto pr-2">
            {pending.map(renderTaskCard)}
            {pending.length === 0 && !isLoading && (
              <p className="text-sm text-gray-500 text-center py-8">No pending tasks.</p>
            )}
          </div>
        </div>

        <div className="flex flex-col bg-surface/20 rounded-xl p-4 border border-white/5 max-h-[70vh]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" /> Active
            </h3>
            <span className="bg-primary/20 text-primary text-xs font-bold px-2 py-0.5 rounded-full">
              {active.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto pr-2">
            {active.map(renderTaskCard)}
            {active.length === 0 && !isLoading && (
              <p className="text-sm text-gray-500 text-center py-8">No active tasks.</p>
            )}
          </div>
        </div>

        <div className="flex flex-col bg-surface/20 rounded-xl p-4 border border-white/5 max-h-[70vh]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Check className="h-4 w-4 text-success" /> Closed
            </h3>
            <span className="bg-success/20 text-success text-xs font-bold px-2 py-0.5 rounded-full">
              {closed.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto pr-2">
            {closed.map(renderTaskCard)}
            {closed.length === 0 && !isLoading && (
              <p className="text-sm text-gray-500 text-center py-8">No closed tasks.</p>
            )}
          </div>
        </div>
      </div>

      {selectedTask && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTask(null);
          }}
        >
          <div className="bg-surface border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-start mb-4 gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <Badge
                    variant={
                      selectedTask.status === 'RESOLVED'
                        ? 'success'
                        : selectedTask.status === 'IN_PROGRESS'
                          ? 'primary'
                          : selectedTask.status === 'REJECTED'
                            ? 'danger'
                            : 'warning'
                    }
                  >
                    {selectedTask.status}
                  </Badge>
                  <Badge variant={getPriorityVariant(selectedTask.priority || selectedTask.ai?.priority)}>
                    {selectedTask.priority || selectedTask.ai?.priority || 'MEDIUM'}
                  </Badge>
                  <span className="text-xs font-mono text-gray-500">#{selectedTask._id.slice(-6)}</span>
                </div>
                <h2 className="text-xl font-bold text-white">{selectedTask.title}</h2>
                <p className="text-sm text-gray-400 mt-1 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {formatLocation(selectedTask.location)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="text-gray-400 hover:text-white p-1"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-black/20 rounded-lg px-3 py-2 mb-4 border border-white/5 text-xs">
              <div className="text-gray-300">
                <span className="text-gray-500">Dept:</span>{' '}
                <span className="font-medium text-white">{selectedTask.department?.name || 'Unassigned'}</span>
                {' · '}
                <span className="text-gray-500">Assignee:</span>{' '}
                <span className="font-medium text-white">{selectedTask.assignedTo?.name || 'Unclaimed'}</span>
              </div>
              {selectedTask.assignedTo?._id !== user?.id &&
                selectedTask.assignedTo?._id !== user?._id &&
                !['RESOLVED', 'REJECTED'].includes(selectedTask.status) && (
                  <Button size="sm" variant="outline" className="h-7 text-xs px-2 gap-1" onClick={() => handleClaimTask(selectedTask._id)}>
                    <UserCheck className="h-3 w-3" />
                    Claim
                  </Button>
                )}
            </div>

            {selectedTask.ai?.processed && (
              <div className="bg-ai/10 border border-ai/20 rounded-lg p-4 mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <Bot className="h-5 w-5 text-ai" />
                  <h4 className="font-semibold text-ai text-sm">
                    AI Insights · {selectedTask.category}
                    {typeof selectedTask.ai.confidence === 'number' &&
                      ` (${(selectedTask.ai.confidence * 100).toFixed(1)}%)`}
                  </h4>
                </div>
                <p className="text-sm text-gray-300 bg-black/20 p-2 rounded border border-white/5">
                  {selectedTask.ai.reason}
                </p>
              </div>
            )}

            <div className="bg-black/30 rounded-lg p-4 mb-5 border border-white/5">
              <p className="text-sm text-gray-300">{selectedTask.description}</p>
            </div>

            {selectedTask.images?.length > 0 && (
              <div className="mb-5 space-y-2">
                <h4 className="text-sm font-medium text-gray-300">Attached Evidence</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedTask.images.map((img, idx) => (
                    <a
                      key={idx}
                      href={getAssetUrl(img)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-28 h-28 rounded-lg border border-white/10 overflow-hidden"
                    >
                      <img src={getAssetUrl(img)} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {['RESOLVED', 'REJECTED'].includes(selectedTask.status) && selectedTask.resolutionNote && (
              <div
                className={`mb-5 rounded-lg p-4 border ${
                  selectedTask.status === 'REJECTED'
                    ? 'bg-danger/10 border-danger/20'
                    : 'bg-success/10 border-success/20'
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase mb-1 ${
                    selectedTask.status === 'REJECTED' ? 'text-danger' : 'text-success'
                  }`}
                >
                  {selectedTask.status === 'REJECTED' ? 'Rejection Reason' : 'Resolution Note'}
                </p>
                <p className="text-sm text-gray-200">{selectedTask.resolutionNote}</p>
                {selectedTask.resolutionImage && (
                  <img
                    src={getAssetUrl(selectedTask.resolutionImage)}
                    alt="Proof of resolution"
                    className="mt-3 rounded-lg max-h-40 object-cover border border-white/10"
                  />
                )}
              </div>
            )}

            <div className="mt-5 pt-5 border-t border-white/10">
              <h4 className="font-semibold text-white mb-3 flex items-center gap-2 text-sm">
                <MessageSquare className="h-4 w-4 text-primary" />
                Comments
              </h4>

              <div className="space-y-3 mb-4 max-h-40 overflow-y-auto pr-2">
                {selectedTask.comments?.length > 0 ? (
                  selectedTask.comments.map((comment, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg text-sm ${
                        comment.senderRole !== 'citizen'
                          ? 'bg-primary/10 border border-primary/20 ml-6'
                          : 'bg-black/30 border border-white/5 mr-6'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-xs text-primary">
                          {comment.senderName || (comment.senderRole !== 'citizen' ? 'Department' : 'Citizen')}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-gray-300">{comment.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500">No comments yet.</p>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddComment(selectedTask._id);
                }}
                className="flex gap-2"
              >
                <Input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Reply to citizen or add note..."
                />
                <Button
                  type="submit"
                  isLoading={isSubmittingComment}
                  disabled={!commentText.trim()}
                >
                  Post
                </Button>
              </form>
            </div>

            {!['RESOLVED', 'REJECTED'].includes(selectedTask.status) && (
              <div className="space-y-4 mt-5 pt-5 border-t border-white/10">
                <h4 className="font-semibold text-white text-sm">Resolution / Rejection Notes</h4>
                <textarea
                  className="w-full rounded-lg bg-black/20 border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  rows={3}
                  placeholder="Required when resolving or rejecting..."
                  value={updateNotes}
                  onChange={(e) => setUpdateNotes(e.target.value)}
                />

                {selectedTask.status === 'IN_PROGRESS' && (
                  <div className="flex items-center gap-3">
                    <label className="flex items-center px-4 py-2 bg-black/30 border border-white/10 rounded-lg cursor-pointer hover:bg-white/5 text-sm text-white shrink-0">
                      <ImageIcon className="h-4 w-4 mr-2 text-gray-400" />
                      {resolutionImage ? 'Change Image' : 'Upload Proof Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleResolutionImageChange}
                      />
                    </label>
                    {resolutionImage && (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs text-success truncate">{resolutionImage.name}</span>
                        <button
                          type="button"
                          onClick={() => setResolutionImage(null)}
                          className="text-gray-400 hover:text-danger shrink-0"
                          title="Remove image"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-3 justify-end pt-5 mt-5 border-t border-white/10">
              {['SUBMITTED', 'AI_REVIEW', 'ASSIGNED'].includes(selectedTask.status) && (
                <Button isLoading={isUpdatingStatus} onClick={() => updateStatus(selectedTask._id, 'IN_PROGRESS')}>
                  Mark Active
                </Button>
              )}
              {selectedTask.status === 'IN_PROGRESS' && (
                <Button variant="success" isLoading={isUpdatingStatus} onClick={() => updateStatus(selectedTask._id, 'RESOLVED')}>
                  Resolve Issue
                </Button>
              )}
              {!['RESOLVED', 'REJECTED'].includes(selectedTask.status) && (
                <Button variant="danger" isLoading={isUpdatingStatus} onClick={() => updateStatus(selectedTask._id, 'REJECTED')} className="gap-1">
                  <XCircle className="h-4 w-4" />
                  Reject
                </Button>
              )}
              <Button variant="outline" onClick={() => setSelectedTask(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
