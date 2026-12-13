'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Label } from '@/components/ui/Label';
import { Plus, Search, Filter, MapPin, Calendar, ThumbsUp, ArrowUpRight, ChevronDown, ChevronUp, Ban, CheckCircle } from 'lucide-react';

interface Report {
  _id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  address: string;
  area?: string;
  images: string[];
  reportedBy: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  upvotes: number;
  upvoted?: boolean;
  latestStatusNote?: string;
  resolutionImages?: string[];
  resolvedAt?: string;
}

export default function ReportsPage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale || 'en';
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    search: '',
  });

  const handleCreateReport = () => {
    if (!user) {
      router.push(`/${locale}/login?message=login_required&redirect=/${locale}/reports/new`);
    } else {
      router.push(`/${locale}/reports/new`);
    }
  };
  // Track which rejected cards have their reason expanded
  const [expandedReasons, setExpandedReasons] = useState<Record<string, boolean>>({});
  const [upvotingId, setUpvotingId] = useState<string | null>(null);

  const toggleReason = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedReasons((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCardUpvote = async (report: Report, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      router.push(`/${locale}/login?redirect=/${locale}/reports`);
      return;
    }
    if (['resolved', 'closed', 'rejected'].includes(report.status) || upvotingId === report._id) {
      return;
    }

    setUpvotingId(report._id);
    try {
      const res = await fetch(`/api/reports/${report._id}/upvote`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setReports((prev) =>
          prev.map((r) =>
            r._id === report._id
              ? {
                  ...r,
                  upvotes: data.data?.upvotes ?? r.upvotes,
                  upvoted: data.data?.upvoted ?? !r.upvoted,
                  priority: data.data?.priority ?? r.priority,
                }
              : r
          )
        );
      }
    } catch (err) {
      console.error('Error toggling upvote:', err);
    } finally {
      setUpvotingId(null);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filters, user?._id]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.category) queryParams.append('category', filters.category);

      const response = await fetch(`/api/reports?${queryParams.toString()}`);
      const data = await response.json();

      if (data.success) {
        let filteredReports = data.data;

        if (filters.search) {
          const searchLower = filters.search.toLowerCase();
          filteredReports = filteredReports.filter((report: Report) =>
            report.title.toLowerCase().includes(searchLower) ||
            report.description.toLowerCase().includes(searchLower) ||
            report.category.toLowerCase().includes(searchLower) ||
            report.address.toLowerCase().includes(searchLower)
          );
        }

        setReports(filteredReports);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      submitted: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      under_review: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      in_progress: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      resolved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      closed: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
      rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };
    return map[status] || 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20';
  };

  const getPriorityBadge = (priority: string) => {
    const map: Record<string, string> = {
      low: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
      medium: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      high: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      urgent: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };
    return map[priority] || 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20';
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Infrastructure Reports
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Explore, filter, and track public municipal infrastructure tickets
            </p>
          </div>
          <Button
            onClick={handleCreateReport}
            className="flex items-center gap-2 px-4 py-2.5 shadow-xs font-medium"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Report</span>
          </Button>
        </div>

        {/* Filters Card */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <Filter className="w-4 h-4 text-primary" />
              Filter Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search */}
              <div className="space-y-1.5">
                <Label htmlFor="search" className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5" />
                  Search Title / Address
                </Label>
                <Input
                  id="search"
                  placeholder="Search keywords..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="w-full h-9 text-sm"
                />
              </div>

              {/* Status Filter */}
              <div className="space-y-1.5">
                <Label htmlFor="status" className="text-xs font-medium text-muted-foreground">
                  Status
                </Label>
                <Select
                  id="status"
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full h-9 text-sm"
                >
                  <option value="">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                  <option value="rejected">Rejected</option>
                </Select>
              </div>

              {/* Category Filter */}
              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-xs font-medium text-muted-foreground">
                  Category
                </Label>
                <Input
                  id="category"
                  placeholder="e.g. Roads, Water, Lighting..."
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full h-9 text-sm"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reports Grid */}
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
            <p className="text-xs text-muted-foreground mt-3">Loading reports...</p>
          </div>
        ) : reports.length === 0 ? (
          <Card className="border border-border/80 shadow-xs">
            <CardContent className="py-16 text-center space-y-3">
              <p className="text-sm text-muted-foreground">No reports match the selected filters.</p>
              <Button onClick={handleCreateReport} size="sm">
                <Plus className="w-4 h-4 mr-1.5" />
                Submit a Report
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {reports.map((report) => {
              const isRejected = report.status === 'rejected';
              const reasonExpanded = expandedReasons[report._id] || false;

              return (
                <Card
                  key={report._id}
                  className={`border hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col bg-card group ${isRejected
                    ? 'border-rose-400/50 hover:border-rose-400 opacity-80 hover:opacity-100'
                    : 'border-border/80 hover:border-border'
                    }`}
                  onClick={() => router.push(`/${locale}/reports/${report._id}`)}
                >
                  {/* Image with rejected ribbon */}
                  {report.images && report.images.length > 0 ? (
                    <div className="w-full h-44 bg-muted relative overflow-hidden border-b border-border/60">
                      <img
                        src={report.images[0]}
                        alt={report.title}
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${isRejected ? 'grayscale brightness-50' : ''
                          }`}
                      />
                      {/* REJECTED ribbon */}
                      {isRejected && (
                        <>
                          {/* Diagonal ribbon */}
                          <div
                            className="absolute inset-0 overflow-hidden pointer-events-none"
                          >
                            <div
                              className="absolute -left-8 top-6 w-48 text-center bg-rose-600 text-white text-[10px] font-black tracking-widest uppercase py-1 shadow-lg"
                              style={{ transform: 'rotate(-35deg)', transformOrigin: 'center' }}
                            >
                              Rejected
                            </div>
                          </div>
                          {/* Large X icon center overlay */}
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <Ban className="w-16 h-16 text-rose-500 opacity-60" strokeWidth={1.5} />
                          </div>
                        </>
                      )}
                    </div>
                  ) : isRejected ? (
                    /* No image placeholder for rejected */
                    <div className="w-full h-24 bg-rose-900/20 relative flex items-center justify-center border-b border-rose-500/30">
                      <Ban className="w-10 h-10 text-rose-500 opacity-40" />
                      <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-black tracking-widest uppercase px-2 py-0.5 rounded">
                        Rejected
                      </span>
                    </div>
                  ) : null}

                  <CardHeader className="p-4 pb-2 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`font-semibold text-base transition-colors line-clamp-1 flex-1 ${isRejected
                        ? 'text-muted-foreground line-through decoration-rose-400'
                        : 'text-foreground group-hover:text-primary'
                        }`}>
                        {report.title}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[14px] font-semibold border ${getStatusBadge(report.status)}`}>
                        {report.status.replace('_', ' ')}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[14px] font-semibold border ${getPriorityBadge(report.priority)}`}>
                        {report.priority}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[14px] font-medium bg-secondary text-muted-foreground border border-border/60 capitalize">
                        {report.category}
                      </span>
                    </div>

                    {/* Collapsible rejection reason */}
                    {isRejected && report.latestStatusNote && (
                      <div className="mt-1">
                        <button
                          type="button"
                          onClick={(e) => toggleReason(report._id, e)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:text-rose-400 transition-colors"
                        >
                          {reasonExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          <span>{reasonExpanded ? 'Hide' : 'Show'} rejection reason</span>
                        </button>
                        {reasonExpanded && (
                          <div className="mt-1.5 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-800 dark:text-rose-800 leading-relaxed">
                            {report.latestStatusNote}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Latest status note (non-rejected) */}
                    {!isRejected && report.latestStatusNote && (
                      <p className="text-[11px] text-muted-foreground leading-relaxed mt-1 line-clamp-2 italic">
                        &ldquo;{report.latestStatusNote}&rdquo;
                      </p>
                    )}

                    {/* Resolved badge with thumbnail */}
                    {report.status === 'resolved' && (
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                          <CheckCircle className="w-6 h-6" />
                          Resolved
                        </span>
                        {report.resolutionImages && report.resolutionImages.length > 0 && (
                          <div className="w-8 h-8 rounded-md overflow-hidden border border-emerald-500/30 shrink-0">
                            <img
                              src={report.resolutionImages[0]}
                              alt="After"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </CardHeader>

                  <CardContent className="p-4 pt-1 space-y-3 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {report.description}
                    </p>

                    <div className="space-y-1.5 pt-2 border-t border-border/60 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />
                        <span className="truncate">{report.address}</span>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          {new Date(report.createdAt).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCardUpvote(report, e)}
                          disabled={upvotingId === report._id || ['resolved', 'closed', 'rejected'].includes(report.status)}
                          title={report.upvoted ? 'You upvoted this report' : 'Upvote this report'}
                          aria-pressed={Boolean(report.upvoted)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                            report.upvoted
                              ? 'bg-primary/10 text-primary border-primary/30'
                              : 'bg-secondary/60 text-foreground border-border/70 hover:border-primary/40 hover:bg-primary/5'
                          } ${
                            ['resolved', 'closed', 'rejected'].includes(report.status)
                              ? 'opacity-75 cursor-default'
                              : 'cursor-pointer'
                          }`}
                        >
                          <ThumbsUp
                            className={`w-3.5 h-3.5 transition-colors ${
                              report.upvoted ? 'fill-primary text-primary' : 'text-primary'
                            }`}
                          />
                          <span>{report.upvotes || 0}</span>
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
