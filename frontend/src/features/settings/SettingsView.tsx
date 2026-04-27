import React, { useState, useCallback } from 'react';
import { useUserStore } from '../../store/userStore';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';

export const SettingsView: React.FC = () => {
  const { 
    accentColor, setAccentColor, 
    profile, updateProfile,
    settings, updateSettings,
    addNotification
  } = useUserStore();
  const { user, refreshProfile, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<
    'basic' | 'professional' | 'learning' | 'security' | 'connected' | 
    'privacy' | 'accessibility' | 'notifications' | 'data' | 'account'
  >('basic');

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');

  // Local State: Basic Info
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [username, setUsername] = useState(profile.username || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [dob, setDob] = useState(profile.dob || '');
  const [gender, setGender] = useState(profile.gender || '');
  const [location, setLocation] = useState(profile.location || '');

  // Local State: Professional
  const [educationLevel, setEducationLevel] = useState(profile.educationLevel || '');
  const [fieldOfStudy, setFieldOfStudy] = useState(profile.fieldOfStudy || '');
  const [institution, setInstitution] = useState(profile.institution || '');
  const [professionalTitle, setProfessionalTitle] = useState(profile.professionalTitle || '');
  const [industry, setIndustry] = useState(profile.industry || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolioUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl || '');
  const [websiteUrl, setWebsiteUrl] = useState(profile.websiteUrl || '');

  // Local State: Learning
  const [skillLevel, setSkillLevel] = useState(profile.skillLevel || '');
  const [skillsHave, setSkillsHave] = useState((profile.skillsHave || []).join(', '));
  const [skillsWant, setSkillsWant] = useState((profile.skillsWant || []).join(', '));
  const [learningGoals, setLearningGoals] = useState((profile.learningGoals || []).join(', '));

  // Local State: Security
  const email = user?.email || settings.email || '';
  const [phone, setPhone] = useState(settings.phone || '');

  /**
   * Persist a single toggle change to Supabase immediately (fire-and-forget)
   */
  const persistToggleToBackend = useCallback(async (key: string, value: boolean) => {
    if (!user?.id) return;
    const currentAppSettings = { ...settings, [key]: value, accentColor };
    try {
      await supabase
        .from('profiles')
        .update({ app_settings: currentAppSettings as any })
        .eq('id', user.id);
    } catch {
      // Silently fail — the local state is already updated
    }
  }, [user?.id, settings, accentColor]);

  const handleToggleSetting = (key: keyof typeof settings) => {
    const newValue = !settings[key];
    updateSettings({ [key]: newValue });
    void persistToggleToBackend(key, newValue as boolean);
  };

  /**
   * Save all profile, extended_profile, and app_settings to Supabase
   */
  const handleSaveProfile = async () => {
    setIsSaving(true);
    setSaveStatus('idle');

    // Build the extended profile JSONB payload
    const extendedProfile = {
      username, bio, dob, gender, location,
      educationLevel, fieldOfStudy, institution, professionalTitle, industry,
      portfolioUrl, linkedinUrl, websiteUrl,
      skillLevel,
      skillsHave: skillsHave.split(',').map(s => s.trim()).filter(Boolean),
      skillsWant: skillsWant.split(',').map(s => s.trim()).filter(Boolean),
      learningGoals: learningGoals.split(',').map(s => s.trim()).filter(Boolean),
    };

    // Build the app settings JSONB payload
    const appSettingsPayload = {
      ...settings,
      email,
      phone,
      accentColor,
    };

    // 1. Persist to Supabase
    if (user?.id) {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName,
          extended_profile: extendedProfile as any,
          app_settings: appSettingsPayload as any,
        })
        .eq('id', user.id);
      
      if (error) {
        console.error('Settings save error:', error);
        setSaveStatus('error');
        addNotification({ title: 'Save Failed', message: `Could not sync settings: ${error.message}`, type: 'error' });
        setIsSaving(false);
        return;
      }
    }

    // 2. Also update the local Zustand store
    updateProfile({ 
      displayName, username, bio, dob, gender, location,
      educationLevel, fieldOfStudy, institution, professionalTitle, industry,
      portfolioUrl, linkedinUrl, websiteUrl,
      skillLevel, 
      skillsHave: skillsHave.split(',').map(s => s.trim()).filter(Boolean),
      skillsWant: skillsWant.split(',').map(s => s.trim()).filter(Boolean),
      learningGoals: learningGoals.split(',').map(s => s.trim()).filter(Boolean)
    });
    updateSettings({ email, phone });

    // 3. Re-fetch the backend profile to keep everything in sync
    await refreshProfile();

    setSaveStatus('saved');
    addNotification({ title: 'Settings Saved', message: 'All changes synced to the cloud.', type: 'success' });
    setIsSaving(false);

    // Reset the "saved" badge after 3 seconds
    setTimeout(() => setSaveStatus('idle'), 3000);
  };

  /**
   * Accent color change: save immediately
   */
  const handleAccentChange = async (colorId: string) => {
    setAccentColor(colorId);
    if (user?.id) {
      const appSettingsPayload = { ...settings, accentColor: colorId };
      await supabase
        .from('profiles')
        .update({ app_settings: appSettingsPayload as any })
        .eq('id', user.id);
    }
  };

  /**
   * Export user data as JSON
   */
  const handleDownloadData = () => {
    const data = {
      profile: { displayName, username, bio, dob, gender, location, educationLevel, fieldOfStudy, institution, professionalTitle, industry, portfolioUrl, linkedinUrl, websiteUrl, skillLevel, skillsHave, skillsWant, learningGoals },
      settings,
      accentColor,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vprepare-data-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addNotification({ title: 'Data Exported', message: 'Your profile data has been downloaded as JSON.', type: 'success' });
  };

  /**
   * Sign out handler
   */
  const handleSignOut = async () => {
    await signOut();
    addNotification({ title: 'Signed Out', message: 'You have been signed out.', type: 'info' });
  };

  const accentColors = [
    { id: 'purple', hex: '#A855F7', name: 'Neon Purple' }, 
    { id: 'blue', hex: '#3B82F6', name: 'Deep Blue' },
    { id: 'green', hex: '#10B981', name: 'AI Emerald' }, 
    { id: 'orange', hex: '#F97316', name: 'Blaze Orange' },
    { id: 'cyan', hex: '#06B6D4', name: 'Electric Cyan' }
  ];

  const TABS = [
    { id: 'basic', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>, label: 'Digital Identity', group: 'Profile' },
    { id: 'professional', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" /></svg>, label: 'Career Framework', group: 'Profile' },
    { id: 'learning', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" /></svg>, label: 'Learning Goals', group: 'Profile' },
    { id: 'security', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>, label: 'Access Controls', group: 'Account' },
    { id: 'connected', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" /></svg>, label: 'Connected Apps', group: 'Account' },
    { id: 'privacy', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>, label: 'Privacy & Visibility', group: 'Preferences' },
    { id: 'accessibility', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z" /><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z" /></svg>, label: 'Personalization', group: 'Preferences' },
    { id: 'notifications', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>, label: 'Alert Center', group: 'Preferences' },
    { id: 'data', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>, label: 'Data & Telemetry', group: 'System' },
    { id: 'account', icon: <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281zM12 15a3 3 0 100-6 3 3 0 000 6z" /></svg>, label: 'Account System', group: 'System' },
  ];

  const renderToggle = (key: keyof typeof settings, label: string, desc: string) => (
    <div key={key} className="flex items-center justify-between p-5 bg-[#0A0A0A] border border-white/5 rounded-2xl hover:border-white/10 transition-colors">
      <div className="pr-6">
        <span className="text-sm font-bold text-white block mb-1">{label}</span>
        <span className="text-xs text-gray-500 block leading-relaxed">{desc}</span>
      </div>
      <button
        onClick={() => handleToggleSetting(key)}
        className={`relative w-12 h-7 shrink-0 rounded-full transition-colors active:scale-95 shadow-inner ${settings[key] ? 'bg-brand' : 'bg-white/10'}`}
      >
        <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-transform ${settings[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );

  const renderInput = (label: string, value: string, setter: (val: string) => void, placeholder = '') => (
    <div>
      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">{label}</label>
      <input 
        type="text" value={value} onChange={(e) => setter(e.target.value)} placeholder={placeholder}
        className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:border-brand transition-colors" 
      />
    </div>
  );

  const SaveButton = () => (
    <button 
      onClick={handleSaveProfile} 
      disabled={isSaving}
      className={`w-full py-3.5 font-black text-xs uppercase tracking-widest rounded-xl transition-all duration-200 active:scale-95 shadow-lg ${
        saveStatus === 'saved' 
          ? 'bg-emerald-500 text-white shadow-emerald-500/20' 
          : saveStatus === 'error'
          ? 'bg-red-500 text-white shadow-red-500/20'
          : 'bg-brand text-white shadow-brand/20 hover:opacity-90'
      } ${isSaving ? 'opacity-60 cursor-wait' : ''}`}
    >
      {isSaving ? (
        <span className="flex items-center justify-center gap-2">
          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          Syncing...
        </span>
      ) : saveStatus === 'saved' ? (
        '✓ All Changes Saved'
      ) : saveStatus === 'error' ? (
        '✗ Save Failed — Retry'
      ) : (
        'Save All Changes'
      )}
    </button>
  );

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full max-w-7xl flex flex-col xl:flex-row gap-8 xl:h-[calc(100vh-160px)] xl:overflow-hidden pb-20 xl:pb-0">
      
      {/* Settings Navigation Sidebar — isolated scroll */}
      <div className="w-full xl:w-80 shrink-0 space-y-6 xl:overflow-y-auto scrollbar-hide xl:pr-4">
        <div>
           <h2 className="text-3xl font-black font-jakarta text-white mb-2 tracking-tight">Settings Hub</h2>
           <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">
             {user?.email ? `Signed in as ${user.email}` : 'Enterprise Dashboard'}
           </p>
        </div>
        
        <div className="flex xl:flex-col gap-3 overflow-x-auto xl:overflow-hidden pb-4 xl:pb-0 scrollbar-hide">
          {['Profile', 'Account', 'Preferences', 'System'].map(group => (
            <div key={group} className="min-w-[200px] xl:min-w-0 mb-4 xl:mb-2 flex-shrink-0">
              <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3 px-2 xl:px-0">{group}</h3>
              <div className="space-y-1">
                {TABS.filter(t => t.group === group).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-left transition-all duration-200 active:scale-95 ${
                      activeTab === tab.id 
                        ? 'bg-[rgb(var(--brand-rgb),0.1)] border border-[rgb(var(--brand-rgb),0.3)] shadow-[0_0_20px_rgba(var(--brand-rgb),0.1)] text-brand' 
                        : 'bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center justify-center opacity-80">{tab.icon}</span>
                    <span className="block text-xs font-bold tracking-wide">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="hidden xl:block mt-8 p-6 bg-brand/10 border border-brand/20 rounded-2xl">
          <p className="text-xs text-brand font-black uppercase tracking-widest mb-3">Unsaved Changes?</p>
          <SaveButton />
        </div>
      </div>

      {/* Settings Content Area — isolated scroll */}
      <div className="flex-1 min-w-0 xl:overflow-y-auto scrollbar-hide xl:pb-12">
        <div className="glass-card rounded-[2.5rem] p-6 lg:p-10 shadow-2xl relative overflow-hidden min-h-[600px] border border-white/10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand/5 blur-[120px] pointer-events-none rounded-full"></div>
          
          {/* 1. BASIC INFO */}
          {activeTab === 'basic' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Basic Info & Personal Details</h3>
                <p className="text-gray-400 text-sm font-medium">Manage your identity and personal footprint on VPREPARE.</p>
              </div>

              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[rgb(var(--brand-rgb))] to-blue-500 p-1">
                   <div className="w-full h-full bg-[#0A0A0A] rounded-full flex items-center justify-center text-3xl font-black text-white hover:bg-white/10 cursor-pointer transition-colors">
                      {(displayName || user?.email || '?').charAt(0).toUpperCase()}
                   </div>
                </div>
                <div className="flex flex-col gap-2">
                   <p className="text-xs text-gray-500 font-bold">{user?.email || 'Not signed in'}</p>
                   <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold">Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {renderInput('Display Name', displayName, setDisplayName)}
                {renderInput('Username', username, setUsername)}
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Bio / About Me</label>
                  <textarea rows={3} value={bio} onChange={e => setBio(e.target.value)} className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:border-brand resize-none" />
                </div>
                {renderInput('Date of Birth', dob, setDob, 'YYYY-MM-DD')}
                {renderInput('Gender', gender, setGender)}
                <div className="md:col-span-2">
                  {renderInput('Address / Location', location, setLocation, 'City, Country')}
                </div>
              </div>
            </div>
          )}

          {/* 2. EDUCATIONAL & PROFESSIONAL */}
          {activeTab === 'professional' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Educational & Professional</h3>
                <p className="text-gray-400 text-sm font-medium">Connect your academic and corporate journey to unlock specialized tracks.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {renderInput('Education Level', educationLevel, setEducationLevel, 'e.g. Undergraduate')}
                {renderInput('Institution Name', institution, setInstitution, 'e.g. MIT')}
                <div className="md:col-span-2">
                  {renderInput('Field of Study', fieldOfStudy, setFieldOfStudy, 'e.g. Computer Science')}
                </div>
                {renderInput('Job Title / Occupation', professionalTitle, setProfessionalTitle, 'e.g. SDE')}
                {renderInput('Industry', industry, setIndustry, 'e.g. Tech')}
              </div>

              <h4 className="text-xs font-black text-white uppercase tracking-widest mt-8 border-t border-white/10 pt-8 mb-4">Public Links</h4>
              <div className="space-y-4">
                {renderInput('Portfolio / GitHub Link', portfolioUrl, setPortfolioUrl, 'https://...')}
                {renderInput('LinkedIn Profile', linkedinUrl, setLinkedinUrl, 'https://linkedin.com/in/...')}
                {renderInput('Personal Website', websiteUrl, setWebsiteUrl, 'https://...')}
              </div>
            </div>
          )}

          {/* 3. LEARNING IDENTITY */}
          {activeTab === 'learning' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Learning Identity & Goals</h3>
                <p className="text-gray-400 text-sm font-medium">Calibrate VPREPARE's engine to your exact skill level and ambitions.</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Current Skill Level</label>
                  <select value={skillLevel} onChange={e => setSkillLevel(e.target.value)} className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:border-brand appearance-none">
                    <option value="Beginner">Beginner (Level 1)</option>
                    <option value="Intermediate">Intermediate (Level 2)</option>
                    <option value="Advanced">Advanced (Level 3)</option>
                    <option value="Expert">Expert (Level 4)</option>
                  </select>
                </div>
                
                {renderInput('Skills You Have (Comma separated)', skillsHave, setSkillsHave, 'React, Node, SQL')}
                {renderInput('Skills You Want To Learn', skillsWant, setSkillsWant, 'Rust, Go, Kubernetes')}
                {renderInput('Core Learning Goals', learningGoals, setLearningGoals, 'Interview Prep, Career Growth')}
              </div>
            </div>
          )}

          {/* 4. CREDENTIALS & SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Account Credentials & Security</h3>
                <p className="text-gray-400 text-sm font-medium">Lock down your account with advanced access controls.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Email Address</label>
                  <input 
                    type="text" value={user?.email || email} readOnly
                    className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl px-5 py-4 text-sm font-bold text-gray-500 cursor-not-allowed" 
                  />
                  <p className="text-[9px] text-gray-600 mt-1.5 font-bold">Managed by authentication provider</p>
                </div>
                {renderInput('Phone Number', phone, setPhone)}
              </div>

              <div className="pt-8 border-t border-white/10 space-y-4">
                {renderToggle('twoFactorAuth', 'Two-Factor Authentication (2FA)', 'Require an SMS or App code alongside your password.')}
              </div>

              <div className="pt-8 space-y-4">
                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Active Session</h4>
                <div className="p-5 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between">
                   <div>
                      <p className="text-white font-bold text-sm">Current Browser Session</p>
                      <p className="text-emerald-400 font-bold text-[10px] uppercase tracking-widest mt-1 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                        Active Now
                      </p>
                   </div>
                   <button onClick={handleSignOut} className="px-5 py-2 bg-transparent border border-red-500 text-red-500 rounded-lg text-xs font-bold hover:bg-red-500/10 transition-colors">Sign Out</button>
                </div>
              </div>
            </div>
          )}

          {/* 5. CONNECTED ACCOUNTS */}
          {activeTab === 'connected' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Connected Accounts</h3>
                <p className="text-gray-400 text-sm font-medium">Link third-party identities for faster login and profile syncing.</p>
              </div>
              <div className="space-y-4">
                {renderToggle('connectedGoogle', 'Google Account', 'Sign in securely with Google Auth.')}
                {renderToggle('connectedFacebook', 'Facebook', 'Link your Facebook social graph.')}
                {renderToggle('connectedGithub', 'GitHub', 'Essential for fetching developer repositories and activity.')}
              </div>
            </div>
          )}

          {/* 6. PRIVACY & VISIBILITY */}
          {activeTab === 'privacy' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Privacy & Visibility</h3>
                <p className="text-gray-400 text-sm font-medium">Control what data is public, tracked, and visible to other users.</p>
              </div>
              <div className="space-y-4">
                {renderToggle('publicProfile', 'Public Profile', 'Allow anyone to view your profile URL.')}
                {renderToggle('showLeaderboard', 'Show on Leaderboards', 'Participate publicly in rank distributions.')}
                {renderToggle('searchVisibility', 'Search Visibility', 'Allow users to find you via global search.')}
                {renderToggle('showLastSeen', 'Last Seen Online Status', 'Broadcast your current online presence to peers.')}
              </div>
            </div>
          )}

          {/* 7. PERSONALIZATION & ACCESSIBILITY */}
          {activeTab === 'accessibility' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Personalization & Accessibility</h3>
                <p className="text-gray-400 text-sm font-medium">Tailor the OS-level rendering of the platform to match your optical needs.</p>
              </div>

              <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded-2xl">
                <h4 className="text-sm font-bold text-white mb-4">Platform Accent Color</h4>
                <div className="flex flex-wrap gap-4">
                  {accentColors.map(color => (
                    <button 
                      key={color.id} 
                      onClick={() => handleAccentChange(color.id)} 
                      className={`w-12 h-12 rounded-full border-2 transition-transform active:scale-95 ${accentColor === color.id ? 'border-white scale-110 shadow-[0_0_20px_currentColor]' : 'border-transparent hover:scale-105'}`} 
                      style={{ backgroundColor: color.hex, color: color.hex }}
                    />
                  ))}
                </div>
                <p className="text-[10px] text-gray-600 font-bold mt-3">
                  Selected: {accentColors.find(c => c.id === accentColor)?.name || accentColor} — saved automatically
                </p>
              </div>

              <div className="space-y-4 pt-4">
                {renderToggle('reduceMotion', 'Reduce Motion', 'Disable massive page transitions and hover shifts.')}
                {renderToggle('highContrast', 'High Contrast Mode', 'Increase structural border opacity and text weights.')}
                {renderToggle('screenReaderOptimized', 'Screen Reader Optimization', 'Enforce strict ARIA layouts for vocal tools.')}
              </div>
            </div>
          )}

          {/* 8. NOTIFICATION SETTINGS */}
          {activeTab === 'notifications' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Notification Settings</h3>
                <p className="text-gray-400 text-sm font-medium">Configure routing for critical system alerts, updates, and invites.</p>
              </div>
              <div className="space-y-4">
                {renderToggle('pushNotifications', 'Web Push Notifications', 'System tray alerts for activity and revisions.')}
                {renderToggle('emailNotifications', 'Email Updates', 'Weekly summaries and security events sent to inbox.')}
                {renderToggle('smsNotifications', 'SMS Alerts', 'Direct text messages for Arena invites or massive events.')}
              </div>
            </div>
          )}

          {/* 9. DATA & SUPPORT */}
          {activeTab === 'data' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Data & Support</h3>
                <p className="text-gray-400 text-sm font-medium">Manage your telemetry or reach out to Staff.</p>
              </div>
              
              <div className="space-y-4 border-b border-white/10 pb-8">
                {renderToggle('dataSharing', 'Telemetry & Data Request', 'Share usage analytics to crash-logs.')}
                {renderToggle('personalizedAds', 'Personalized Advertising', 'Allow tailored course advertisements based on behavior.')}
              </div>

              <div className="space-y-4 pt-4">
                <button onClick={handleDownloadData} className="flex items-center gap-4 w-full p-5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-colors text-left group">
                  <span className="text-2xl group-hover:scale-110 transition-transform">📥</span>
                  <div>
                    <span className="text-sm font-bold text-white block">Download Your Data</span>
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mt-1 block">Export profile, certs, and logs in JSON</span>
                  </div>
                </button>
                <button className="flex items-center gap-4 w-full p-5 bg-brand/10 hover:bg-brand/20 border border-brand/30 rounded-2xl transition-colors text-left group">
                  <span className="text-2xl group-hover:scale-110 transition-transform">🆘</span>
                  <div>
                    <span className="text-sm font-bold text-brand block">Contact Support / Report Problem</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* 10. ACCOUNT MANAGEMENT */}
          {activeTab === 'account' && (
            <div className="space-y-8 animate-[fade-in_0.3s_ease-out] relative z-10 w-full max-w-3xl">
              <div>
                <h3 className="text-2xl font-black text-white mb-2">Account Management</h3>
                <p className="text-gray-400 text-sm font-medium">System-level lifecycle controls for your VPREPARE identity.</p>
              </div>

              {/* Sign Out Card */}
              <div className="p-8 bg-white/5 border border-white/10 rounded-3xl space-y-4">
                <h4 className="text-lg font-black text-white">Sign Out</h4>
                <p className="text-sm text-gray-400 font-medium">End your current session. Your data, streak, and preferences are saved in the cloud and will be restored when you sign back in.</p>
                <button onClick={handleSignOut} className="mt-4 px-8 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl transition-colors">Sign Out of VPREPARE</button>
              </div>
              
              <div className="p-8 bg-black border border-white/10 rounded-3xl space-y-4">
                <h4 className="text-lg font-black text-white">Deactivate Account</h4>
                <p className="text-sm text-gray-400 font-medium">Temporarily disable your profile. You will not lose your V-Rewards, but your public profile will be hidden worldwide.</p>
                <button className="mt-4 px-8 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl transition-colors">Deactivate Profile (Temporary)</button>
              </div>

              <div className="p-8 bg-red-500/10 border border-red-500/20 rounded-3xl space-y-4">
                <h4 className="text-lg font-black text-red-500">Permanent Deletion</h4>
                <p className="text-sm text-red-500/80 font-medium">Deleting your account is permanent and irreversible. You will lose all V-Rewards, course access, certificates, and streak data instantly.</p>
                <button className="mt-4 px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-black text-sm uppercase tracking-widest rounded-xl transition-colors">Request Deletion via Support</button>
              </div>
            </div>
          )}

        </div>
        
        {/* Mobile Save Button */}
        <div className="mt-6 xl:hidden">
          <SaveButton />
        </div>

      </div>
    </div>
  );
};