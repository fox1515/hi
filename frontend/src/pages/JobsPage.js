import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [generating, setGenerating] = useState(null);

  const fetchJobs = async () => {
    try {
      const params = filterStatus !== 'all' ? { status: filterStatus } : {};
      const response = await axios.get(`${API}/jobs`, { params });
      setJobs(response.data);
    } catch (e) {
      console.error('Failed to fetch jobs:', e);
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [filterStatus]);

  const handleGenerateDraft = async (jobId) => {
    setGenerating(jobId);
    try {
      await axios.post(`${API}/generate-drafts/${jobId}`);
      toast.success('Email draft generated successfully!');
      fetchJobs();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to generate draft');
    } finally {
      setGenerating(null);
    }
  };

  const handleDeleteJob = async (jobId) => {
    try {
      await axios.delete(`${API}/jobs/${jobId}`);
      toast.success('Job deleted');
      fetchJobs();
      setSelectedJob(null);
    } catch (e) {
      toast.error('Failed to delete job');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'Discovered': 'badge-info',
      'Filtered': 'badge-warning',
      'Verified': 'badge-success',
      'Draft Ready': 'badge-primary',
      'Approved': 'badge-success',
      'Sent': 'badge-primary'
    };
    return <Badge className={`badge ${statusMap[status] || 'badge-info'}`}>{status}</Badge>;
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" data-testid="jobs-page-title">Job Opportunities</h1>
        <p className="page-subtitle">Discovered and verified graduate positions for 2026</p>
      </div>

      {/* Filters */}
      <div style={{ marginBottom: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        {['all', 'Verified', 'Draft Ready', 'Approved'].map((filter) => (
          <Button
            key={filter}
            onClick={() => setFilterStatus(filter)}
            className={`btn ${filterStatus === filter ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            data-testid={`filter-${filter.toLowerCase()}`}
          >
            {filter === 'all' ? 'All Jobs' : filter}
          </Button>
        ))}
      </div>

      {/* Jobs Grid */}
      {jobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3 className="empty-title">No jobs found</h3>
          <p className="empty-text">Start job discovery from the dashboard to find opportunities</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '24px' }}>
          {jobs.map((job) => (
            <Card key={job.job_id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelectedJob(job)}>
              <div className="card-content" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: '#1a202c' }}>
                      {job.title}
                    </h3>
                    <p style={{ fontSize: '16px', fontWeight: '500', color: '#667eea', marginBottom: '8px' }}>
                      {job.company_name}
                    </p>
                  </div>
                  {getStatusBadge(job.status)}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                  {job.country && (
                    <span className="badge badge-info" style={{ fontSize: '11px' }}>🌍 {job.country}</span>
                  )}
                  <span className="badge badge-primary" style={{ fontSize: '11px' }}>📅 {job.intake_year}</span>
                  {job.training_flag && (
                    <span className="badge badge-success" style={{ fontSize: '11px' }}>🎯 Training</span>
                  )}
                </div>

                {job.role_tags && job.role_tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                    {job.role_tags.slice(0, 3).map((tag, idx) => (
                      <span key={idx} style={{ 
                        fontSize: '12px', 
                        padding: '4px 10px', 
                        background: 'rgba(102, 126, 234, 0.08)',
                        color: '#667eea',
                        borderRadius: '6px'
                      }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  {job.verified && job.status === 'Verified' && (
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleGenerateDraft(job.job_id);
                      }}
                      disabled={generating === job.job_id}
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      data-testid={`generate-draft-${job.job_id}`}
                    >
                      {generating === job.job_id ? 'Generating...' : '✍️ Generate Draft'}
                    </Button>
                  )}
                  {job.match_score && (
                    <div style={{ 
                      padding: '6px 12px', 
                      background: 'linear-gradient(135deg, rgba(72, 187, 120, 0.15) 0%, rgba(56, 161, 105, 0.15) 100%)',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#38a169'
                    }}>
                      {Math.round(job.match_score * 100)}% Match
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Job Detail Dialog */}
      <Dialog open={!!selectedJob} onOpenChange={() => setSelectedJob(null)}>
        <DialogContent style={{ maxWidth: '700px', maxHeight: '80vh', overflow: 'auto' }}>
          {selectedJob && (
            <>
              <DialogHeader>
                <DialogTitle style={{ fontSize: '24px', marginBottom: '8px' }}>{selectedJob.title}</DialogTitle>
                <DialogDescription>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: '#667eea', marginBottom: '12px' }}>
                    {selectedJob.company_name}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    {getStatusBadge(selectedJob.status)}
                    {selectedJob.verified && <Badge className="badge badge-success">✓ Verified</Badge>}
                  </div>
                </DialogDescription>
              </DialogHeader>

              <div style={{ marginTop: '20px' }}>
                {selectedJob.news_snippet && (
                  <div style={{ 
                    padding: '16px', 
                    background: 'rgba(102, 126, 234, 0.08)', 
                    borderRadius: '12px',
                    marginBottom: '20px',
                    borderLeft: '4px solid #667eea'
                  }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#667eea', marginBottom: '6px' }}>
                      📰 Company News
                    </div>
                    <div style={{ fontSize: '14px', color: '#4a5568' }}>{selectedJob.news_snippet}</div>
                  </div>
                )}

                {selectedJob.hr_email && (
                  <div style={{ marginBottom: '20px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '6px' }}>Contact</div>
                    <div style={{ fontSize: '14px' }}>
                      <span style={{ fontWeight: '500' }}>{selectedJob.hr_name || 'Hiring Team'}</span>
                      {' · '}
                      <a href={`mailto:${selectedJob.hr_email}`} style={{ color: '#667eea' }}>{selectedJob.hr_email}</a>
                    </div>
                  </div>
                )}

                <div style={{ marginBottom: '20px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '8px' }}>Job Description</div>
                  <div style={{ 
                    fontSize: '14px', 
                    lineHeight: '1.7', 
                    color: '#4a5568',
                    whiteSpace: 'pre-wrap',
                    padding: '16px',
                    background: '#f7fafc',
                    borderRadius: '8px'
                  }}>
                    {selectedJob.jd_text || 'No description available'}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <Button
                    onClick={() => window.open(selectedJob.url, '_blank')}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                  >
                    🔗 View Original Posting
                  </Button>
                  <Button
                    onClick={() => handleDeleteJob(selectedJob.job_id)}
                    className="btn btn-danger"
                  >
                    🗑️ Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default JobsPage;
