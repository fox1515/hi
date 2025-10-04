import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function DraftsPage() {
  const [drafts, setDrafts] = useState([]);
  const [jobs, setJobs] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [editedSubject, setEditedSubject] = useState('');
  const [editedBody, setEditedBody] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchDrafts = async () => {
    try {
      const [draftsRes, jobsRes] = await Promise.all([
        axios.get(`${API}/drafts`),
        axios.get(`${API}/jobs`)
      ]);
      
      setDrafts(draftsRes.data);
      
      // Create a map of job_id to job details
      const jobsMap = {};
      jobsRes.data.forEach(job => {
        jobsMap[job.job_id] = job;
      });
      setJobs(jobsMap);
    } catch (e) {
      console.error('Failed to fetch drafts:', e);
      toast.error('Failed to load drafts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrafts();
  }, []);

  const openDraftEditor = (draft) => {
    setSelectedDraft(draft);
    setEditedSubject(draft.subjects[0] || '');
    setEditedBody(draft.drafts[0]?.body || '');
  };

  const handleApproveDraft = async (approved) => {
    setProcessing(true);
    try {
      await axios.post(`${API}/drafts/${selectedDraft.draft_id}/approve`, {
        draft_id: selectedDraft.draft_id,
        approved,
        edited_subject: editedSubject !== selectedDraft.subjects[0] ? editedSubject : null,
        edited_body: editedBody !== selectedDraft.drafts[0]?.body ? editedBody : null
      });
      
      toast.success(approved ? 'Draft approved!' : 'Draft rejected');
      setSelectedDraft(null);
      fetchDrafts();
    } catch (e) {
      toast.error('Failed to update draft');
    } finally {
      setProcessing(false);
    }
  };

  const handleSendDraft = async (draftId) => {
    setProcessing(true);
    try {
      const response = await axios.post(`${API}/drafts/${draftId}/send`);
      toast.success(`Email queued for sending to ${response.data.recipient}`);
      fetchDrafts();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to send draft');
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'Pending Review': 'badge-warning',
      'Approved': 'badge-success',
      'Rejected': 'badge-danger',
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
        <h1 className="page-title" data-testid="drafts-page-title">Email Drafts</h1>
        <p className="page-subtitle">Review and approve AI-generated application emails</p>
      </div>

      {drafts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">✉️</div>
          <h3 className="empty-title">No drafts yet</h3>
          <p className="empty-text">Generate drafts from verified jobs to get started</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '20px' }}>
          {drafts.map((draft) => {
            const job = jobs[draft.job_id];
            return (
              <Card key={draft.draft_id} className="card">
                <div className="card-content" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '6px' }}>
                        {job?.title || 'Job Title'}
                      </h3>
                      <p style={{ fontSize: '15px', color: '#667eea', fontWeight: '500' }}>
                        {job?.company_name || 'Company'}
                      </p>
                    </div>
                    {getStatusBadge(draft.status)}
                  </div>

                  <div style={{ 
                    padding: '16px', 
                    background: '#f7fafc', 
                    borderRadius: '10px',
                    marginBottom: '16px'
                  }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '8px' }}>
                      Subject Line:
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#1a202c' }}>
                      {draft.subjects[0]}
                    </div>
                  </div>

                  <div style={{ 
                    padding: '16px', 
                    background: '#f7fafc', 
                    borderRadius: '10px',
                    marginBottom: '16px'
                  }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '8px' }}>
                      Email Body:
                    </div>
                    <div style={{ fontSize: '14px', lineHeight: '1.7', color: '#4a5568', whiteSpace: 'pre-wrap' }}>
                      {draft.drafts[0]?.body?.substring(0, 300)}...
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    {draft.status === 'Pending Review' && (
                      <Button
                        onClick={() => openDraftEditor(draft)}
                        className="btn btn-primary"
                        data-testid={`review-draft-${draft.draft_id}`}
                      >
                        📝 Review & Edit
                      </Button>
                    )}
                    {draft.status === 'Approved' && (
                      <Button
                        onClick={() => handleSendDraft(draft.draft_id)}
                        disabled={processing}
                        className="btn btn-success"
                        data-testid={`send-draft-${draft.draft_id}`}
                      >
                        📤 Mark as Sent
                      </Button>
                    )}
                    <Button
                      onClick={() => openDraftEditor(draft)}
                      className="btn btn-secondary"
                    >
                      👁️ View Full Draft
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Draft Editor Dialog */}
      <Dialog open={!!selectedDraft} onOpenChange={() => setSelectedDraft(null)}>
        <DialogContent style={{ maxWidth: '800px', maxHeight: '90vh', overflow: 'auto' }}>
          {selectedDraft && (
            <>
              <DialogHeader>
                <DialogTitle style={{ fontSize: '24px' }}>Review & Edit Draft</DialogTitle>
              </DialogHeader>

              <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <Label htmlFor="subject" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                    Subject Line
                  </Label>
                  <Input
                    id="subject"
                    value={editedSubject}
                    onChange={(e) => setEditedSubject(e.target.value)}
                    placeholder="Enter subject line"
                    data-testid="edit-subject-input"
                  />
                </div>

                <div>
                  <Label htmlFor="body" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                    Email Body
                  </Label>
                  <Textarea
                    id="body"
                    value={editedBody}
                    onChange={(e) => setEditedBody(e.target.value)}
                    rows={15}
                    placeholder="Enter email body"
                    data-testid="edit-body-textarea"
                  />
                </div>

                {selectedDraft.status === 'Pending Review' && (
                  <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                    <Button
                      onClick={() => handleApproveDraft(true)}
                      disabled={processing}
                      className="btn btn-success"
                      style={{ flex: 1 }}
                      data-testid="approve-draft-btn"
                    >
                      ✅ Approve Draft
                    </Button>
                    <Button
                      onClick={() => handleApproveDraft(false)}
                      disabled={processing}
                      className="btn btn-danger"
                      style={{ flex: 1 }}
                      data-testid="reject-draft-btn"
                    >
                      ❌ Reject Draft
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DraftsPage;
