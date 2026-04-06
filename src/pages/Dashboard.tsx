import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { sendInvitation } from '../lib/mail';

interface Meeting {
  id: string;
  title: string;
  participants_count: number;
  location: string;
  time_start: string;
}

interface TemporalPart {
  id: string;
  value: string;
  unit: string;
}

const DURATION_UNITS = ["sec", "mins", "hours"];
const WINDOW_UNITS = ["mins", "hours", "days", "weeks", "months"];

function TemporalInput({ 
  parts, 
  setParts, 
  units, 
  label 
}: { 
  parts: TemporalPart[]; 
  setParts: React.Dispatch<React.SetStateAction<TemporalPart[]>>; 
  units: string[];
  label: string;
}) {
  const [error, setError] = useState<string | null>(null);

  const addPart = () => {
    // Check if there's any unit left that isn't already used
    const usedUnits = parts.map(p => p.unit);
    const availableUnits = units.filter(u => !usedUnits.includes(u));
    
    if (availableUnits.length === 0) {
      setError(`All available units (${units.join(', ')}) are already in use.`);
      return;
    }

    setParts([...parts, { id: Math.random().toString(36).substr(2, 9), value: '0', unit: availableUnits[0] }]);
    setError(null);
  };

  const removePart = (id: string) => {
    if (parts.length > 1) {
      setParts(parts.filter(p => p.id !== id));
      setError(null);
    }
  };

  const updatePart = (id: string, field: 'value' | 'unit', newVal: string) => {
    if (field === 'unit') {
      const isDuplicate = parts.some(p => p.id !== id && p.unit === newVal);
      if (isDuplicate) {
        setError(`Unit "${newVal}" is already defined for this constraint.`);
        return;
      }
    }
    setParts(parts.map(p => p.id === id ? { ...p, [field]: newVal } : p));
    setError(null);
  };

  const { theme } = useTheme();

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: 12,
      background: theme === 'light' ? 'rgba(58, 91, 199, 0.04)' : 'transparent',
      padding: theme === 'light' ? '12px' : '0',
      borderRadius: '16px'
    }}>
      <div className="section-title-small" style={{ fontSize: 10 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {parts.map((part, index) => (
          <React.Fragment key={part.id}>
            {index > 0 && <span style={{ color: 'var(--text-tertiary)', fontSize: 11, fontWeight: 700 }}>+</span>}
            <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-light)', borderRadius: 6, overflow: 'hidden' }}>
              <input 
                type="number" 
                value={part.value}
                onChange={(e) => updatePart(part.id, 'value', e.target.value)}
                style={{ width: 50, background: 'transparent', border: 'none', padding: '10px 8px', color: 'var(--text-primary)', fontSize: 13, textAlign: 'center', outline: 'none' }}
              />
              <select 
                value={part.unit}
                onChange={(e) => updatePart(part.id, 'unit', e.target.value)}
                style={{ background: 'rgba(255, 255, 255, 0.05)', border: 'none', borderLeft: '1px solid var(--border-light)', padding: '0 8px', color: 'var(--text-secondary)', fontSize: 11, fontWeight: 600, outline: 'none', cursor: 'pointer', appearance: 'none', textAlign: 'center' }}
              >
                {units.map(u => <option key={u} value={u} style={{ background: 'var(--bg-card)' }}>{u}</option>)}
              </select>
              {parts.length > 1 && (
                <button 
                  onClick={() => removePart(part.id)}
                  style={{ background: 'transparent', border: 'none', borderLeft: '1px solid var(--border-light)', padding: '0 8px', color: 'var(--text-tertiary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                  title="Remove segment"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              )}
            </div>
          </React.Fragment>
        ))}
        <button 
          onClick={addPart}
          style={{ 
            width: 'auto', 
            height: 'auto', 
            border: 'none', 
            background: 'transparent', 
            color: 'var(--text-tertiary)', 
            cursor: 'pointer', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            transition: 'all 0.2s', 
            fontSize: 28, 
            padding: '0 4px', 
            lineHeight: 1 
          }}
          title="Add composite unit"
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--primary)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-tertiary)'; }}
        >
          +
        </button>
      </div>
      {error && (
        <div className="serif-font" style={{ color: '#FF5E5E', fontSize: 11, fontStyle: 'italic', marginTop: -4, animation: 'fadeIn 0.3s ease', letterSpacing: '0.12em', fontWeight: 600 }}>
          {error}
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  
  // State for Initiate Collective Focus form
  const [eventName, setEventName] = useState('');
  const [initializing, setInitializing] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);

  // Advanced temporal states
  const [durationParts, setDurationParts] = useState<TemporalPart[]>([
    { id: '1', value: '1', unit: 'hours' }
  ]);
  const [windowLimitParts, setWindowLimitParts] = useState<TemporalPart[]>([
    { id: '1', value: '7', unit: 'days' }
  ]);

  useEffect(() => {
    fetchMeetings();
    
    const channel = supabase.channel('meetings-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetings' }, () => {
        fetchMeetings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchMeetings = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('meetings')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
      
    if (!error && data) {
      setMeetings(data);
    }
  };

  const addParticipant = () => {
    if (!inviteEmail) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      alert("Please enter a valid email address.");
      return;
    }
    if (participants.includes(inviteEmail)) {
      alert("This email has already been added.");
      return;
    }
    setParticipants([...participants, inviteEmail]);
    setInviteEmail('');
  };

  const removeParticipant = (email: string) => {
    setParticipants(participants.filter(p => p !== email));
  };

  const initiateFocus = async () => {
    setInitializing(true);
    try {
      // Assemble temporal strings
      const durationStr = durationParts
        .filter(p => parseInt(p.value) > 0)
        .map(p => `${p.value} ${p.unit}`)
        .join(' and ');
      
      const windowStr = windowLimitParts
        .filter(p => parseInt(p.value) > 0)
        .map(p => `${p.value} ${p.unit}`)
        .join(' and ');

      const { data, error } = await supabase
        .from("groups")
        .insert([{}])
        .select()
        .single();
        
      if (error) throw error;
      if (data && data.id) {
        // Collect both typed and added participants
        const finalInvites = [...participants];
        if (inviteEmail.trim() && !finalInvites.includes(inviteEmail.trim())) {
          finalInvites.push(inviteEmail.trim());
        }

        // Send actual invitations via Flux Mail Utility
        const mailPromises = finalInvites.map(email => 
          sendInvitation({
            to: email,
            eventName,
            sessionId: data.id,
            duration: durationStr,
            temporalWindow: windowStr
          })
        );

        const results = await Promise.all(mailPromises);
        const failedCount = results.filter((r: any) => !r.success).length;

        if (failedCount > 0) {
           alert(`Session initiated, but ${failedCount} invitation(s) encountered dispatch errors. Check console or API key.`);
        }

        navigate(`/g/${data.id}?event=${encodeURIComponent(eventName)}&duration=${encodeURIComponent(durationStr)}&window=${encodeURIComponent(windowStr)}`);
      }
    } catch (e: any) {
      console.error(e);
      alert("Failed to initiate focus session.");
    } finally {
      setInitializing(false);
    }
  };

  return (
    <div className="fade-in">
      {/* Top Header Section */}
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
        <div>
          <h1 className="serif-font" style={{ fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 24, color: 'var(--text-primary)' }}>
            Greetings, {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}.
          </h1>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className="serif-font" style={{ color: 'var(--text-secondary)', fontSize: 16 }}>
              ZERO-EFFORT SCHEDULING
            </div>
          </div>
        </div>
      </div>

      <div style={{ width: '100%', height: 1, background: 'var(--border-light)', marginBottom: 40 }} />

      {/* Main Grid: Left (Form) | Right (Meetings) */}
      <div className="responsive-grid" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) minmax(320px, 1fr)', gap: 48 }}>
        
        {/* Left Column: Initiate Collective Focus */}
        <div>
          <div style={{ marginBottom: 32 }}>
            <h2 className="serif-font" style={{ fontSize: 32, marginBottom: 16 }}>Initiate Collective Focus</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
              Define your event parameters and invite participants. We will synchronize their calendars to find the optimal moment for alignment.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <div>
              <div className="section-title-small" style={{ marginBottom: 8, fontSize: 10 }}>EVENT IDENTITY</div>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. Strategic Roadmap Q4" 
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                style={{ padding: '14px 20px', fontSize: 16 }}
              />
            </div>

            <div>
              <div className="section-title-small" style={{ marginBottom: 8, fontSize: 10 }}>PARTICIPANT ACCESS</div>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Add via email address" 
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addParticipant()}
                  style={{ padding: '14px 20px' }}
                />
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    addParticipant();
                  }}
                  style={{ 
                    position: 'absolute', 
                    right: 16, 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    color: 'var(--text-tertiary)', 
                    cursor: 'pointer', 
                    fontSize: 28,
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    zIndex: 10,
                    transition: 'all 0.2s',
                    lineHeight: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = 'var(--primary)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-tertiary)'; }}
                  title="Add participant"
                >
                  +
                </button>
              </div>

              {/* Participant Chips */}
              {participants.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {participants.map(email => (
                    <div key={email} style={{ 
                      background: 'rgba(255, 255, 255, 0.05)', 
                      border: '1px solid var(--border-light)', 
                      borderRadius: 20, 
                      padding: '4px 12px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 8,
                      fontSize: 12,
                      color: 'var(--text-secondary)'
                    }}>
                      {email}
                      <span 
                        onClick={() => removeParticipant(email)}
                        style={{ cursor: 'pointer', color: 'var(--text-tertiary)', fontSize: 14, fontWeight: 700 }}
                      >
                        ×
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
               <TemporalInput 
                label="TEMPORAL CONSTRAINTS (DURATION)" 
                parts={durationParts} 
                setParts={setDurationParts} 
                units={DURATION_UNITS} 
               />
               <TemporalInput 
                label="TEMPORAL CONSTRAINTS (WINDOW)" 
                parts={windowLimitParts} 
                setParts={setWindowLimitParts} 
                units={WINDOW_UNITS} 
               />
            </div>

            <button 
              className="btn-primary" 
              style={{ padding: '18px', fontSize: 14, background: '#E0E0E0', color: '#111', marginTop: 8 }}
              onClick={initiateFocus}
              disabled={initializing}
            >
              {initializing ? 'Initiating...' : 'Find Best Time →'}
            </button>
          </div>
        </div>

        {/* Right Column: Upcoming Meetings (Condensed) */}
        <div>
          <h2 className="serif-font" style={{ fontSize: 22, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 24 }}>Upcoming Meetings</h2>

          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 12,
            background: theme === 'light' ? 'rgba(58, 91, 199, 0.04)' : 'transparent',
            padding: theme === 'light' ? '12px' : '0',
            borderRadius: '16px'
          }}>
            {meetings.length === 0 ? (
               <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderColor: 'var(--border-light)', minHeight: 120 }}>
                 <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', color: 'var(--text-secondary)' }}>NO PENDING ALIGNMENTS</div>
               </div>
            ) : (
              meetings.map((meeting) => (
                <div key={meeting.id} className="card meeting-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', minWidth: 70 }}>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--text-primary)', display: 'flex', alignItems: 'baseline', gap: 2 }}>
                        {meeting.time_start.split(' ')[0]} 
                        <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{meeting.time_start.split(' ')[1] || ''}</span>
                      </div>
                    </div>
                  </div>
                  <div className="meeting-info" style={{ flex: 1, paddingLeft: 16, borderLeft: '1px solid var(--border-light)', overflow: 'hidden' }}>
                    <h3 className="serif-font" style={{ fontSize: 16, marginBottom: 2, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{meeting.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
                      {meeting.location} • {meeting.participants_count}P
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', marginLeft: 8 }}>
                    <div style={{ display: 'flex' }}>
                      {[...Array(Math.min(meeting.participants_count, 3))].map((_, i) => (
                        <div 
                          key={i} 
                          style={{ 
                            width: 18, 
                            height: 18, 
                            borderRadius: '50%', 
                            background: ['#3A2EF2', '#8A84FF', '#E0E0E0'][i], 
                            marginLeft: i > 0 ? -6 : 0, 
                            border: '1px solid var(--bg-card)',
                            zIndex: 5 - i
                          }} 
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
