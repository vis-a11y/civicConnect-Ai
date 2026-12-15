import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getMyGrievances, addComment, rateGrievance } from '../../api/grievances';
import { getAssetUrl } from '../../utils/media';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import {
  CheckCircle2,
  Clock,
  GitCommit,
  PlayCircle,
  Loader2,
  Bot,
  AlertTriangle,
  MessageSquare,
  Star,
  XCircle,
  Copy,
  Search,
  PlusCircle,
  MapPin,
  ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_LABELS = {
  SUBMITTED: 'Submitted',
  AI_REVIEW: 'AI Review',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

function getStatusBadge(status) {
  if (status === 'RESOLVED') return 'success';
  if (status === 'IN_PROGRESS') return 'primary';
  if (status === 'ASSIGNED') return 'ai';
  if (status === 'REJECTED') return 'danger';
  return 'warning';
}

function StatusIcon({ status }) {
  if (status === 'RESOLVED') return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (status === 'IN_PROGRESS') return <PlayCircle className="h-4 w-4 text-primary" />;
  if (status === 'ASSIGNED') return <GitCommit className="h-4 w-4 text-ai" />;
  if (status === 'REJECTED') return <XCircle className="h-4 w-4 text-danger" />;
  return <Clock className="h-4 w-4 text-warning" />;
}

function formatAddress(location) {
  if (!location) return 'Unknown Location';
  if (typeof location === 'string') return location;
  return [location.address, location.city].filter(Boolean).join(', ') || 'Unknown Location';
}

export default function MyGrievances() {
  const [grievances, setGrievances] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [commentText, setCommentText] = useState({});
  const [isSubmitting, setIsSubmitting] = useState({});
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadGrievances = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getMyGrievances();
      setGrievances(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to fetch grievances');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGrievances();
  }, [loadGrievances]);

  const filteredGrievances = grievances.filter((g) => {
    if (statusFilter === 'ACTIVE' && ['RESOLVED', 'REJECTED'].includes(g.status)) return false;
    if (statusFilter === 'RESOLVED' && g.status !== 'RESOLVED') return false;
    if (statusFilter === 'REJECTED' && g.status !== 'REJECTED') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const text = `${g.title} ${g.description} ${g.category} ${formatAddress(g.location)} ${g._id}`.toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  const handleCopyId = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success('Tracking ID copied');
    } catch {
      toast.error('Could not copy ID');
    }
  };

  const handleAddComment = async (id) => {
    if (!commentText[id]?.trim()) return;
    setIsSubmitting((prev) => ({ ...prev, [id]: true }));
    try {
      await addComment(id, commentText[id]);
      setCommentText((prev) => ({ ...prev, [id]: '' }));
      toast.success('Comment added');
      loadGrievances();
    } catch {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmitting((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleRate = async (id, rating) => {
    try {
      await rateGrievance(id, rating);
      toast.success('Rating submitted');
      loadGrievances();
    } catch {
      toast.error('Failed to submit rating');
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">My Grievances</h1>
          <p className="text-gray-400">Track the status and updates of your reported issues.</p>
        </div>
        <Link to="/citizen/portal">
          <Button variant="primary" className="gap-2">
            <PlusCircle className="h-4 w-4" />
            New Grievance
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="bg-black/20 p-1 rounded-lg border border-white/10 flex flex-wrap gap-1">
          {[
            { key: 'ALL', label: `All (${grievances.length})` },
            { key: 'ACTIVE', label: 'Active' },
            { key: 'RESOLVED', label: 'Resolved' },
            { key: 'REJECTED', label: 'Rejected' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                statusFilter === tab.key ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search grievances..."
            className="pl-9 h-10"
          />
        </div>
      </div>

      {filteredGrievances.length === 0 ? (
        <Card className="text-center py-16">
          <Clock className="mx-auto h-12 w-12 text-gray-600 mb-4" />
          <h3 className="text-xl font-medium text-gray-300">No Grievances Found</h3>
          <p className="text-gray-500 mt-2">
            {grievances.length === 0 ? "You haven't reported any issues yet." : 'No grievances match your filter.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {filteredGrievances.map((grievance) => {
            const isInProgressOrDone = ['IN_PROGRESS', 'RESOLVED'].includes(grievance.status);
            const isResolved = grievance.status === 'RESOLVED';
            const isRejected = grievance.status === 'REJECTED';

            return (
              <Card key={grievance._id} hoverEffect className="p-6">
                <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-lg font-bold text-white">{grievance.title}</h3>
                      <button
                        type="button"
                        onClick={() => handleCopyId(grievance._id)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-gray-400 hover:text-white bg-white/5 px-2 py-0.5 rounded border border-white/10"
                        title="Copy tracking ID"
                      >
                        #{grievance._id.slice(-6)}
                        <Copy className="h-3 w-3" />
                      </button>
                      <Link
                        to={`/track?id=${grievance._id}`}
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:text-primaryFocus bg-primary/10 px-2 py-0.5 rounded border border-primary/20"
                        title="Open public tracker"
                      >
                        Track
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                    <p className="text-sm text-gray-400 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {formatAddress(grievance.location)}
                      {grievance.municipality?.name && ` · ${grievance.municipality.name}`}
                    </p>
                  </div>

                  <Badge variant={getStatusBadge(grievance.status)} className="gap-1.5 px-3 py-1">
                    <StatusIcon status={grievance.status} />
                    {STATUS_LABELS[grievance.status] || grievance.status}
                  </Badge>
                </div>

                <p className="text-gray-300 text-sm mb-5">{grievance.description}</p>

                {grievance.images?.length > 0 && (
                  <div className="mb-5">
                    <p className="text-xs text-gray-400 mb-2">Attached Evidence</p>
                    <div className="flex flex-wrap gap-2">
                      {grievance.images.map((img, idx) => (
                        <a
                          key={idx}
                          href={getAssetUrl(img)}
                          target="_blank"
                          rel="noreferrer"
                          className="w-24 h-24 rounded-lg overflow-hidden border border-white/10"
                        >
                          <img src={getAssetUrl(img)} alt={`Attachment ${idx + 1}`} className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {grievance.ai?.processed && (
                  <div className="bg-ai/10 border border-ai/20 rounded-lg p-4 mb-5">
                    <div className="flex items-center gap-2 mb-2">
                      <Bot className="h-5 w-5 text-ai" />
                      <h4 className="text-sm font-semibold text-ai">AI Assessment</h4>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-3 text-sm">
                      <div>
                        <span className="text-xs text-gray-500 block">Category</span>
                        <span className="font-medium text-white">{grievance.ai.category || grievance.category}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500 block">Priority</span>
                        <span className="font-medium text-white flex items-center gap-1">
                          {['HIGH', 'CRITICAL'].includes(grievance.ai.priority) && (
                            <AlertTriangle className="h-3.5 w-3.5 text-danger" />
                          )}
                          {grievance.ai.priority || grievance.priority}
                        </span>
                      </div>
                      {typeof grievance.ai.confidence === 'number' && (
                        <div>
                          <span className="text-xs text-gray-500 block">Confidence</span>
                          <span className="font-bold text-ai">{(grievance.ai.confidence * 100).toFixed(1)}%</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-300 bg-black/20 p-2 rounded border border-white/5">
                      {grievance.ai.reason}
                    </p>
                  </div>
                )}

                {/* 4-Step Progress */}
                <div className="relative pt-6 pb-2">
                  <div className="absolute top-8 left-4 right-4 h-0.5 bg-white/10" />
                  <div className="relative z-10 flex justify-between text-center">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-surface border-2 border-primary flex items-center justify-center mb-1">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-xs text-white">Submitted</span>
                      <span className="text-[10px] text-gray-500">
                        {new Date(grievance.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full bg-surface border-2 flex items-center justify-center mb-1 ${
                          grievance.department ? 'border-ai' : 'border-white/20'
                        }`}
                      >
                        {grievance.department && <CheckCircle2 className="h-4 w-4 text-ai" />}
                      </div>
                      <span className="text-xs text-white">Routed</span>
                      <span className="text-[10px] text-ai max-w-[100px] truncate">
                        {grievance.department?.name || 'Pending'}
                      </span>
                    </div>

                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full bg-surface border-2 flex items-center justify-center mb-1 ${
                          isInProgressOrDone ? 'border-primary' : 'border-white/20'
                        }`}
                      >
                        {isInProgressOrDone && <CheckCircle2 className="h-4 w-4 text-primary" />}
                      </div>
                      <span className={`text-xs ${isInProgressOrDone ? 'text-white' : 'text-gray-500'}`}>
                        In Progress
                      </span>
                    </div>

                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full bg-surface border-2 flex items-center justify-center mb-1 ${
                          isResolved ? 'border-success' : isRejected ? 'border-danger' : 'border-white/20'
                        }`}
                      >
                        {isResolved && <CheckCircle2 className="h-4 w-4 text-success" />}
                        {isRejected && <XCircle className="h-4 w-4 text-danger" />}
                      </div>
                      <span
                        className={`text-xs ${
                          isResolved ? 'text-white' : isRejected ? 'text-danger' : 'text-gray-500'
                        }`}
                      >
                        {isRejected ? 'Rejected' : 'Resolved'}
                      </span>
                    </div>
                  </div>
                </div>

                {isRejected && grievance.resolutionNote && (
                  <div className="mt-5 bg-danger/10 border border-danger/20 rounded-lg p-4">
                    <p className="text-sm font-semibold text-danger mb-1">Rejection Reason</p>
                    <p className="text-sm text-gray-300">{grievance.resolutionNote}</p>
                  </div>
                )}

                {isResolved && (
                  <div className="mt-6 pt-5 border-t border-white/10">
                    <div className="bg-success/10 border border-success/20 rounded-lg p-4 mb-4">
                      <p className="text-sm font-semibold text-success mb-1">Resolution Note</p>
                      <p className="text-sm text-gray-300">{grievance.resolutionNote || 'No note provided.'}</p>
                      {grievance.resolutionImage && (
                        <img
                          src={getAssetUrl(grievance.resolutionImage)}
                          alt="Resolution Proof"
                          className="mt-3 rounded-lg max-h-48 object-cover border border-success/20"
                        />
                      )}
                    </div>

                    {!grievance.rating ? (
                      <div className="bg-black/20 rounded-lg p-4 border border-white/5">
                        <p className="text-sm text-gray-400 mb-2">Rate this resolution:</p>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => handleRate(grievance._id, star)}
                              className="text-gray-500 hover:text-yellow-400 transition-colors"
                              title={`Rate ${star} stars`}
                            >
                              <Star className="h-6 w-6" />
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 bg-yellow-400/10 border border-yellow-400/20 rounded-lg p-2.5 w-fit">
                        <span className="text-sm text-yellow-400 font-medium">Your Rating:</span>
                        <div className="flex">
                          {[...Array(grievance.rating)].map((_, i) => (
                            <Star key={i} className="h-4 w-4 text-yellow-400 fill-current" />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Comments */}
                <div className="mt-6 pt-5 border-t border-white/10">
                  <h4 className="font-semibold text-white mb-3 flex items-center gap-2 text-sm">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    Updates &amp; Comments
                  </h4>

                  <div className="space-y-3 mb-4">
                    {grievance.comments?.length > 0 ? (
                      grievance.comments.map((comment, idx) => (
                        <div
                          key={idx}
                          className={`p-3 rounded-lg text-sm ${
                            comment.senderRole === 'citizen'
                              ? 'bg-primary/10 border border-primary/20 ml-6'
                              : 'bg-black/20 border border-white/5 mr-6'
                          }`}
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium text-xs text-primary">
                              {comment.senderRole === 'citizen' ? 'You' : comment.senderName || 'Department'}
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
                      handleAddComment(grievance._id);
                    }}
                    className="flex gap-2"
                  >
                    <Input
                      value={commentText[grievance._id] || ''}
                      onChange={(e) => setCommentText({ ...commentText, [grievance._id]: e.target.value })}
                      placeholder="Add a comment..."
                    />
                    <Button
                      type="submit"
                      isLoading={isSubmitting[grievance._id]}
                      disabled={!commentText[grievance._id]?.trim()}
                    >
                      Post
                    </Button>
                  </form>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
