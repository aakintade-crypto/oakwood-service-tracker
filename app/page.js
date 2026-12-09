'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Home() {
  const [formData, setFormData] = useState({
    student_name: '',
    student_email: '',
    organization_name: '',
    hours_logged: '',
    service_date: '',
    supervisor_name: '',
    supervisor_email: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const [lookupEmail, setLookupEmail] = useState('');
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const fetchStudentLogs = async (emailToFetch) => {
    const cleanEmail = emailToFetch.trim();
    if (!cleanEmail) return;
    setLoadingLogs(true);
    setHasSearched(true);

    const { data, error } = await supabase
      .from('service_logs')
      .select('*')
      .ilike('student_email', cleanEmail)
      .order('service_date', { ascending: false });

    if (!error && data) {
      setLogs(data);
    }
    setLoadingLogs(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    setIsError(false);

    const { data, error } = await supabase
      .from('service_logs')
      .insert([{ ...formData, status: 'pending' }])
      .select()
      .single();

    if (error) {
      setIsError(true);
      setMessage(`Error saving hours: ${error.message}`);
      setSubmitting(false);
      return;
    }

    await fetch('/api/send-approval', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: formData.student_name,
        studentEmail: formData.student_email,
        organizationName: formData.organization_name,
        hoursLogged: formData.hours_logged,
        serviceDate: formData.service_date,
        supervisorName: formData.supervisor_name,
        supervisorEmail: formData.supervisor_email,
        description: formData.description,
        verificationToken: data.verification_token,
      }),
    });

    const submittedEmail = formData.student_email;
    setMessage('Service hours logged! A verification email has been sent to your supervisor.');
    setFormData({
      student_name: '',
      student_email: '',
      organization_name: '',
      hours_logged: '',
      service_date: '',
      supervisor_name: '',
      supervisor_email: '',
      description: '',
    });
    setSubmitting(false);

    setLookupEmail(submittedEmail);
    fetchStudentLogs(submittedEmail);
  };

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    fetchStudentLogs(lookupEmail);
  };

  const orgBreakdown = Object.values(
    logs.reduce((acc, log) => {
      const rawName = (log.organization_name || 'Unspecified Organization').trim();
      const key = rawName.toLowerCase();
      if (!acc[key]) {
        acc[key] = {
          name: rawName,
          approvedHours: 0,
          pendingHours: 0,
          totalHours: 0,
          entries: [],
        };
      }
      const hrs = parseFloat(log.hours_logged) || 0;
      if (log.status === 'approved') {
        acc[key].approvedHours += hrs;
      } else if (log.status === 'pending') {
        acc[key].pendingHours += hrs;
      }
      acc[key].totalHours += hrs;
      acc[key].entries.push(log);
      return acc;
    }, {})
  );

  const totalApproved = logs
    .filter((l) => l.status === 'approved')
    .reduce((sum, l) => sum + (parseFloat(l.hours_logged) || 0), 0);

  const totalPending = logs
    .filter((l) => l.status === 'pending')
    .reduce((sum, l) => sum + (parseFloat(l.hours_logged) || 0), 0);

  const inputStyle = {
    width: '100%',
    padding: '11px 14px',
    borderRadius: '10px',
    border: '1px solid rgba(52, 211, 153, 0.25)',
    backgroundColor: 'rgba(6, 20, 15, 0.65)',
    color: '#f0fdf4',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '600',
    color: '#a7f3d0',
    marginBottom: '6px',
    letterSpacing: '0.02em',
  };

  const greenButtonStyle = {
    padding: '12px 20px',
    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    color: '#ffffff',
    border: '1px solid rgba(110, 231, 183, 0.4)',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    boxShadow: '0 4px 16px rgba(16, 185, 129, 0.3)',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at 15% 15%, rgba(16, 185, 129, 0.22) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(6, 95, 70, 0.35) 0%, transparent 50%), linear-gradient(160deg, #030706 0%, #071712 50%, #040b09 100%)',
        padding: '36px 16px 64px',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#ecfdf5',
      }}
    >
      <main style={{ maxWidth: '640px', margin: '0 auto' }}>
        <section
          style={{
            background: 'rgba(13, 33, 26, 0.58)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderRadius: '20px',
            border: '1px solid rgba(52, 211, 153, 0.25)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
            padding: '32px',
            marginBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(5, 150, 105, 0.1))',
                border: '1px solid rgba(52, 211, 153, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)',
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#34d399"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="14" r="6" />
                <path d="M8.5 8.5L6 3h12l-2.5 5.5" />
                <path d="M12 11v3l2 1" />
              </svg>
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em', color: '#ffffff' }}>
                Oakwood Service Tracker
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#a7f3d0' }}>
                Log your community service hours below
              </p>
            </div>
          </div>

          <div
            style={{
              height: '1px',
              background: 'linear-gradient(90deg, rgba(52, 211, 153, 0.35), transparent)',
              marginBottom: '22px',
            }}
          />

          <h2 style={{ margin: '0 0 18px', fontSize: '16px', fontWeight: '700', color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Log Service Hours
          </h2>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={labelStyle}>Student Name *</label>
                <input
                  style={inputStyle}
                  name="student_name"
                  placeholder="Enter your full name"
                  value={formData.student_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>Student Email *</label>
                <input
                  style={inputStyle}
                  type="email"
                  name="student_email"
                  placeholder="student@theoakwoodschool.org"
                  value={formData.student_email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={labelStyle}>Organization Name *</label>
                <input
                  style={inputStyle}
                  name="organization_name"
                  placeholder="e.g. Food Bank"
                  value={formData.organization_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>Hours Logged *</label>
                <input
                  style={inputStyle}
                  type="number"
                  step="0.5"
                  min="0.5"
                  name="hours_logged"
                  placeholder="e.g. 2.5"
                  value={formData.hours_logged}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>Service Date *</label>
                <input
                  style={{ ...inputStyle, colorScheme: 'dark' }}
                  type="date"
                  name="service_date"
                  value={formData.service_date}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={labelStyle}>Supervisor Name *</label>
                <input
                  style={inputStyle}
                  name="supervisor_name"
                  placeholder="Supervisor full name"
                  value={formData.supervisor_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>Supervisor Email *</label>
                <input
                  style={inputStyle}
                  type="email"
                  name="supervisor_email"
                  placeholder="supervisor@organization.org"
                  value={formData.supervisor_email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>Description of Work *</label>
              <textarea
                style={inputStyle}
                rows={3}
                name="description"
                placeholder="Briefly describe the service activities you completed..."
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                ...greenButtonStyle,
                width: '100%',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Submitting Hours...' : 'Submit Hours →'}
            </button>
          </form>

          {message && (
            <div
              style={{
                marginTop: '18px',
                padding: '12px 16px',
                borderRadius: '10px',
                backgroundColor: isError ? 'rgba(220, 38, 38, 0.2)' : 'rgba(16, 185, 129, 0.18)',
                border: `1px solid ${isError ? 'rgba(248, 113, 113, 0.4)' : 'rgba(52, 211, 153, 0.4)'}`,
                color: isError ? '#fecaca' : '#a7f3d0',
                fontSize: '14px',
                fontWeight: '600',
              }}
            >
              {message}
            </div>
          )}
        </section>

        <section
          style={{
            background: 'rgba(13, 33, 26, 0.58)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderRadius: '20px',
            border: '1px solid rgba(52, 211, 153, 0.25)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
            padding: '28px 32px',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: '700', color: '#ffffff' }}>
            My Logged Hours by Organization
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#a7f3d0' }}>
            Enter your student email to view your total hours broken down by each organization.
          </p>

          <form onSubmit={handleLookupSubmit} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <input
              style={{ ...inputStyle, flex: '1 1 220px' }}
              type="email"
              placeholder="Enter your student email..."
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              required
            />
            <button type="submit" disabled={loadingLogs} style={greenButtonStyle}>
              {loadingLogs ? 'Loading...' : 'View My Hours'}
            </button>
          </form>

          {hasSearched && !loadingLogs && logs.length === 0 && (
            <p style={{ margin: 0, fontSize: '14px', color: '#a7f3d0', textAlign: 'center', padding: '16px 0' }}>
              No service hours found for <strong>{lookupEmail}</strong> yet.
            </p>
          )}

          {logs.length > 0 && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '22px' }}>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(52, 211, 153, 0.35)',
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#6ee7b7', fontWeight: '600' }}>Total Approved Hours</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#ffffff', marginTop: '2px' }}>
                    {totalApproved} <span style={{ fontSize: '14px', fontWeight: '500', color: '#a7f3d0' }}>hrs</span>
                  </div>
                </div>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(251, 191, 36, 0.3)',
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#fcd34d', fontWeight: '600' }}>Pending Verification</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#ffffff', marginTop: '2px' }}>
                    {totalPending} <span style={{ fontSize: '14px', fontWeight: '500', color: '#fde68a' }}>hrs</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {orgBreakdown.map((org) => (
                  <div
                    key={org.name}
                    style={{
                      padding: '16px 18px',
                      borderRadius: '14px',
                      backgroundColor: 'rgba(6, 20, 15, 0.65)',
                      border: '1px solid rgba(52, 211, 153, 0.2)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff' }}>{org.name}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: '700',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(16, 185, 129, 0.2)',
                            color: '#6ee7b7',
                            border: '1px solid rgba(52, 211, 153, 0.35)',
                          }}
                        >
                          {org.approvedHours} hrs approved
                        </span>
                        {org.pendingHours > 0 && (
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: '600',
                              padding: '4px 10px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(245, 158, 11, 0.15)',
                              color: '#fcd34d',
                              border: '1px solid rgba(251, 191, 36, 0.3)',
                            }}
                          >
                            {org.pendingHours} hrs pending
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid rgba(52, 211, 153, 0.12)', paddingTop: '10px' }}>
                      {org.entries.map((entry) => {
                        const isApproved = entry.status === 'approved';
                        const isUnapproved = entry.status === 'unapproved';
                        return (
                          <div
                            key={entry.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '10px',
                              fontSize: '13px',
                              color: '#d1fae5',
                            }}
                          >
                            <div>
                              <span style={{ fontWeight: '600', color: '#ffffff' }}>{entry.service_date}</span>
                              {entry.description && (
                                <span style={{ color: '#a7f3d0' }}> — {entry.description}</span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                              <span style={{ fontWeight: '700', color: '#ffffff' }}>{entry.hours_logged} hrs</span>
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  textTransform: 'uppercase',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  backgroundColor: isApproved
                                    ? 'rgba(16, 185, 129, 0.25)'
                                    : isUnapproved
                                    ? 'rgba(239, 68, 68, 0.25)'
                                    : 'rgba(245, 158, 11, 0.2)',
                                  color: isApproved ? '#6ee7b7' : isUnapproved ? '#fca5a5' : '#fcd34d',
                                }}
                              >
                                {entry.status}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
