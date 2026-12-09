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

  // Student hours lookup states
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

    // Automatically refresh the student's organization breakdown below
    setLookupEmail(submittedEmail);
    fetchStudentLogs(submittedEmail);
  };

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    fetchStudentLogs(lookupEmail);
  };

  // Group logs by organization name (case-insensitive)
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
        {/* Frosted Glass Form Card */}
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
          {/* Header with Medal Emblem */}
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
              {/* Medal SVG Icon */}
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
                  onChange
