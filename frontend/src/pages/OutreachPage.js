import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function OutreachPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${API}/outreach`);
      setLogs(response.data);
    } catch (e) {
      console.error('Failed to fetch outreach logs:', e);
      toast.error('Failed to load outreach logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleUpdateStatus = async (logId, updates) => {
    try {
      await axios.post(`${API}/outreach/${logId}/update`, null, { params: updates });
      toast.success('Status updated');
      fetchLogs();
    } catch (e) {
      toast.error('Failed to update status');
    }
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
        <h1 className="page-title" data-testid="outreach-page-title">Outreach Tracking</h1>
        <p className="page-subtitle">Monitor your application responses and interview progress</p>
      </div>

      {logs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📧</div>
          <h3 className="empty-title">No emails sent yet</h3>
          <p className="empty-text">Approve and send drafts to start tracking responses</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '20px' }}>
          {logs.map((log) => (
            <Card key={log.log_id} className="card">
              <div className="card-content" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                      {log.subject}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <span style={{ fontSize: '14px', color: '#667eea', fontWeight: '500' }}>
                        ✉️ {log.recipient_email}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#718096' }}>
                      Sent: {new Date(log.sent_at).toLocaleString()}
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'end' }}>
                    {log.replied && <Badge className="badge badge-success">✅ Replied</Badge>}
                    {log.interview_scheduled && <Badge className="badge badge-primary">🎯 Interview</Badge>}
                    {log.opened && <Badge className="badge badge-info">👀 Opened</Badge>}
                    {!log.replied && !log.opened && <Badge className="badge badge-warning">⏳ Pending</Badge>}
                  </div>
                </div>

                <div style={{ 
                  padding: '14px', 
                  background: '#f7fafc', 
                  borderRadius: '8px',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  color: '#4a5568',
                  marginBottom: '16px',
                  maxHeight: '120px',
                  overflow: 'hidden'
                }}>
                  {log.body.substring(0, 200)}...
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {!log.opened && (
                    <Button
                      onClick={() => handleUpdateStatus(log.log_id, { opened: true })}
                      className="btn btn-secondary btn-sm"
                      data-testid={`mark-opened-${log.log_id}`}
                    >
                      Mark as Opened
                    </Button>
                  )}
                  {!log.replied && (
                    <Button
                      onClick={() => handleUpdateStatus(log.log_id, { replied: true })}
                      className="btn btn-success btn-sm"
                      data-testid={`mark-replied-${log.log_id}`}
                    >
                      ✅ Mark as Replied
                    </Button>
                  )}
                  {!log.interview_scheduled && (
                    <Button
                      onClick={() => handleUpdateStatus(log.log_id, { interview: true })}
                      className="btn btn-primary btn-sm"
                      data-testid={`mark-interview-${log.log_id}`}
                    >
                      🎯 Interview Scheduled
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default OutreachPage;
