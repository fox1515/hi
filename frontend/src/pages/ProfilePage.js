import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: 'Tuhin Kumar Singha Roy',
    graduation: 'June 2026',
    skills: 'Python, SQL, Pandas, JAX, AWS, Docker, Machine Learning, Computer Vision',
    one_line: 'Data Analyst | Python, SQL, ML/CV | June 2026 grad',
    projects: JSON.stringify([
      {
        title: 'Plant Disease Detection',
        short: 'JAX CV model, deployed, ~92% accuracy'
      },
      {
        title: 'Finance Analyzer',
        short: 'ETL + dashboards; scrapes and outputs insights'
      }
    ], null, 2)
  });

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API}/candidate`);
      if (response.data) {
        setProfile(response.data);
        setFormData({
          name: response.data.name,
          graduation: response.data.graduation,
          skills: response.data.skills.join(', '),
          one_line: response.data.one_line,
          projects: JSON.stringify(response.data.projects, null, 2)
        });
      }
    } catch (e) {
      console.error('Failed to fetch profile:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      let projects;
      try {
        projects = JSON.parse(formData.projects);
      } catch (err) {
        toast.error('Invalid JSON format for projects');
        setSaving(false);
        return;
      }

      const payload = {
        name: formData.name,
        graduation: formData.graduation,
        skills: formData.skills.split(',').map(s => s.trim()),
        one_line: formData.one_line,
        projects
      };

      await axios.post(`${API}/candidate`, payload);
      toast.success('Profile saved successfully!');
      fetchProfile();
    } catch (e) {
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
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
        <h1 className="page-title" data-testid="profile-page-title">Candidate Profile</h1>
        <p className="page-subtitle">Your information for personalized email drafts</p>
      </div>

      <Card className="card" style={{ maxWidth: '800px' }}>
        <div className="card-content" style={{ padding: '32px' }}>
          <form onSubmit={handleSave}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <Label htmlFor="name" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                  Full Name
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your full name"
                  required
                  data-testid="profile-name-input"
                />
              </div>

              <div>
                <Label htmlFor="graduation" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                  Graduation Date
                </Label>
                <Input
                  id="graduation"
                  value={formData.graduation}
                  onChange={(e) => setFormData({ ...formData, graduation: e.target.value })}
                  placeholder="e.g., June 2026"
                  required
                  data-testid="profile-graduation-input"
                />
              </div>

              <div>
                <Label htmlFor="one_line" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                  One-Line Summary
                </Label>
                <Input
                  id="one_line"
                  value={formData.one_line}
                  onChange={(e) => setFormData({ ...formData, one_line: e.target.value })}
                  placeholder="Brief professional summary"
                  required
                  data-testid="profile-oneline-input"
                />
              </div>

              <div>
                <Label htmlFor="skills" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                  Skills (comma-separated)
                </Label>
                <Textarea
                  id="skills"
                  value={formData.skills}
                  onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                  placeholder="Python, SQL, Data Analysis, Machine Learning"
                  rows={3}
                  required
                  data-testid="profile-skills-textarea"
                />
              </div>

              <div>
                <Label htmlFor="projects" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                  Projects (JSON format)
                </Label>
                <Textarea
                  id="projects"
                  value={formData.projects}
                  onChange={(e) => setFormData({ ...formData, projects: e.target.value })}
                  placeholder='[{"title": "Project Name", "short": "Brief description"}]'
                  rows={8}
                  required
                  data-testid="profile-projects-textarea"
                  style={{ fontFamily: 'monospace', fontSize: '13px' }}
                />
                <p style={{ fontSize: '12px', color: '#718096', marginTop: '6px' }}>
                  Format: {'[{"title": "Project Name", "short": "Brief description"}]'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <Button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary"
                  data-testid="save-profile-btn"
                  style={{ flex: 1 }}
                >
                  {saving ? 'Saving...' : '💾 Save Profile'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </Card>

      {profile && (
        <Card className="card" style={{ maxWidth: '800px', marginTop: '24px' }}>
          <div className="card-header">
            <h3 className="card-title">Profile Preview</h3>
          </div>
          <div className="card-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '4px' }}>Name</div>
                <div style={{ fontSize: '15px' }}>{profile.name}</div>
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '4px' }}>Graduation</div>
                <div style={{ fontSize: '15px' }}>{profile.graduation}</div>
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '4px' }}>Summary</div>
                <div style={{ fontSize: '15px' }}>{profile.one_line}</div>
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '6px' }}>Skills</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {profile.skills.map((skill, idx) => (
                    <span key={idx} className="badge badge-primary" style={{ fontSize: '12px' }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#718096', marginBottom: '6px' }}>Projects</div>
                {profile.projects.map((project, idx) => (
                  <div key={idx} style={{ 
                    padding: '12px', 
                    background: '#f7fafc', 
                    borderRadius: '8px',
                    marginBottom: '8px'
                  }}>
                    <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>{project.title}</div>
                    <div style={{ fontSize: '13px', color: '#718096' }}>{project.short}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

export default ProfilePage;
