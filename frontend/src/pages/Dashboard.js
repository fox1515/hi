import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Dashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [discovering, setDiscovering] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API}/analytics`);
      setAnalytics(response.data);
    } catch (e) {
      console.error('Failed to fetch analytics:', e);
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleStartDiscovery = async () => {
    setDiscovering(true);
    try {
      await axios.post(`${API}/discover`, {
        target_roles: ['Data Analyst', 'ML Engineer', 'Python Developer', 'DevOps Engineer'],
        target_countries: ['Germany', 'UAE', 'Singapore', 'Japan', 'Poland', 'India'],
        intake_year: 2026,
        max_results: 10
      });
      toast.success('Job discovery started! This will take a few moments...');
      
      // Refresh analytics after 5 seconds
      setTimeout(() => {
        fetchAnalytics();
        setDiscovering(false);
      }, 5000);
    } catch (e) {
      console.error('Failed to start discovery:', e);
      toast.error('Failed to start job discovery');
      setDiscovering(false);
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
        <h1 className="page-title" data-testid="dashboard-title">Dashboard</h1>
        <p className="page-subtitle">Your job hunting command center</p>
      </div>

      {/* Quick Actions */}
      <Card className="card" style={{ marginBottom: '32px' }}>
        <div className="card-content" style={{ padding: '32px', textAlign: 'center' }}>
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚀</div>
            <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '12px' }}>Start Your Job Hunt</h2>
            <p style={{ color: '#718096', marginBottom: '24px' }}>
              Discover graduate positions for 2026 intake across multiple countries.
              Our AI agents will find, verify, and help you apply to the best opportunities.
            </p>
            <Button 
              onClick={handleStartDiscovery} 
              disabled={discovering}
              className="btn btn-primary"
              data-testid="start-discovery-btn"
              style={{ padding: '14px 32px', fontSize: '16px' }}
            >
              {discovering ? '🔍 Discovering Jobs...' : '🎯 Start Job Discovery'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <Card className="card">
          <div className="card-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '32px' }}>💼</span>
              <div className="badge badge-info">{analytics?.total_jobs || 0}</div>
            </div>
            <h3 style={{ fontSize: '28px', fontWeight: '700', color: '#1a202c', marginBottom: '4px' }}>
              {analytics?.total_jobs || 0}
            </h3>
            <p style={{ fontSize: '14px', color: '#718096' }}>Total Jobs Discovered</p>
          </div>
        </Card>

        <Card className="card">
          <div className="card-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '32px' }}>✔️</span>
              <div className="badge badge-success">{analytics?.verified_jobs || 0}</div>
            </div>
            <h3 style={{ fontSize: '28px', fontWeight: '700', color: '#1a202c', marginBottom: '4px' }}>
              {analytics?.verified_jobs || 0}
            </h3>
            <p style={{ fontSize: '14px', color: '#718096' }}>Verified Jobs</p>
          </div>
        </Card>

        <Card className="card">
          <div className="card-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '32px' }}>✉️</span>
              <div className="badge badge-warning">{analytics?.drafts_pending || 0}</div>
            </div>
            <h3 style={{ fontSize: '28px', fontWeight: '700', color: '#1a202c', marginBottom: '4px' }}>
              {analytics?.drafts_pending || 0}
            </h3>
            <p style={{ fontSize: '14px', color: '#718096' }}>Pending Draft Reviews</p>
          </div>
        </Card>

        <Card className="card">
          <div className="card-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '32px' }}>📤</span>
              <div className="badge badge-primary">{analytics?.total_sent || 0}</div>
            </div>
            <h3 style={{ fontSize: '28px', fontWeight: '700', color: '#1a202c', marginBottom: '4px' }}>
              {analytics?.total_sent || 0}
            </h3>
            <p style={{ fontSize: '14px', color: '#718096' }}>Applications Sent</p>
          </div>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <Card className="card">
          <div className="card-header">
            <h3 className="card-title">📈 Reply Rate</h3>
          </div>
          <div className="card-content" style={{ padding: '32px', textAlign: 'center' }}>
            <div style={{ 
              width: '120px', 
              height: '120px', 
              margin: '0 auto 16px',
              borderRadius: '50%',
              background: `conic-gradient(#667eea ${(analytics?.reply_rate || 0) * 3.6}deg, #e2e8f0 0deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <div style={{ 
                width: '100px', 
                height: '100px', 
                borderRadius: '50%', 
                background: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: '700',
                color: '#667eea'
              }}>
                {analytics?.reply_rate || 0}%
              </div>
            </div>
            <p style={{ fontSize: '14px', color: '#718096' }}>
              {analytics?.total_replied || 0} replies out of {analytics?.total_sent || 0} sent
            </p>
          </div>
        </Card>

        <Card className="card">
          <div className="card-header">
            <h3 className="card-title">🎯 Interview Rate</h3>
          </div>
          <div className="card-content" style={{ padding: '32px', textAlign: 'center' }}>
            <div style={{ 
              width: '120px', 
              height: '120px', 
              margin: '0 auto 16px',
              borderRadius: '50%',
              background: `conic-gradient(#48bb78 ${(analytics?.interview_rate || 0) * 3.6}deg, #e2e8f0 0deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <div style={{ 
                width: '100px', 
                height: '100px', 
                borderRadius: '50%', 
                background: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: '700',
                color: '#48bb78'
              }}>
                {analytics?.interview_rate || 0}%
              </div>
            </div>
            <p style={{ fontSize: '14px', color: '#718096' }}>
              {analytics?.total_interviews || 0} interviews scheduled
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Dashboard;
