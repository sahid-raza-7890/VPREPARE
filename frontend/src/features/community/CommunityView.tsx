import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { COMMUNITY_CHANNELS, VOICE_CHANNELS } from '../../lib/constants';
import { useAuth } from '../../hooks/useAuth';

const ALL_CHANNELS = ['global-chat', ...COMMUNITY_CHANNELS];

export const CommunityView: React.FC = () => {
  const { user } = useAuth();
  const [activeChannel, setActiveChannel] = useState('global-chat');
  const [chatInput, setChatInput] = useState('');
  const [activeVoiceRoom, setActiveVoiceRoom] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<'online' | 'friends'>('online');
  const [dbUsers, setDbUsers] = useState<any[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [currentChannelMessages, setCurrentChannelMessages] = useState<any[]>([]);

  useEffect(() => {
    async function loadMembers() {
      const { data } = await supabase.from('profiles').select('*');
      if (data) setDbUsers(data);
    }
    void loadMembers();
  }, []);

  useEffect(() => {
    async function loadMessages() {
      const { data } = await supabase
        .from('community_messages')
        .select('*, profiles!user_id(display_name, tier)')
        .eq('channel', activeChannel)
        .order('created_at', { ascending: true });

      if (data) {
        setCurrentChannelMessages(data.map(m => ({
          id: m.id,
          user_name: (m.profiles as any)?.display_name || 'User',
          role: (m.profiles as any)?.tier || 'Learner',
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          content: m.content,
          is_bot: false,
          is_image: m.is_image || false,
          has_reactions: false,
        })));
      } else {
        setCurrentChannelMessages([]);
      }
    }
    void loadMessages();

    const subscription = supabase
      .channel(`room:${activeChannel}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages', filter: `channel=eq.${activeChannel}` }, (payload) => {
        setCurrentChannelMessages((prev) => [...prev, { ...payload.new, user_name: 'New User', role: 'Learner', time: 'Just now' }]);
      })
      .subscribe();
    
    return () => { supabase.removeChannel(subscription); };
  }, [activeChannel]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !user) return;
    
    const content = chatInput;
    setChatInput('');
    
    const tempId = Date.now();
    setCurrentChannelMessages(prev => [...prev, {
      id: tempId,
      user_name: 'You',
      role: 'Pro Tier',
      content,
      is_bot: false,
      is_image: false,
      has_reactions: false,
      time: 'Just now'
    }]);

    await supabase.from('community_messages').insert({
      channel: activeChannel,
      user_id: user.id,
      content
    });
  };

  const toggleFriend = (id: string) => {
    setFriends(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-[calc(100dvh-10rem)] lg:h-[calc(100vh-10rem)] flex flex-col lg:flex-row glass-card rounded-[2rem] overflow-hidden shadow-2xl relative">
      {/* Sidebar Channels */}
      <div className="hidden lg:flex w-64 bg-[rgb(var(--bg-main))] border-r border-white/5 flex-col shrink-0">
        <div className="p-6 border-b border-white/5"><h2 className="text-xl font-black text-white font-jakarta">Community</h2></div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
          <div>
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 px-2">Text Channels</p>
            <div className="flex flex-col gap-1">
              {ALL_CHANNELS.map(channel => (
                <button key={channel} onClick={() => setActiveChannel(channel)} className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeChannel === channel ? 'bg-brand/10 text-brand' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                  <span className="text-lg opacity-50">{channel === 'global-chat' ? '🌍' : '#'}</span> {channel}
                  {channel === 'global-chat' && <span className="ml-auto w-2 h-2 bg-[#22c55e] rounded-full animate-pulse"></span>}
                </button>
              ))}
            </div>
          </div>
          <div className="pt-2 border-t border-white/5">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 px-2">Study Rooms</p>
            <div className="flex flex-col gap-1">
              {VOICE_CHANNELS.map(room => (
                <button key={room} onClick={() => setActiveVoiceRoom(activeVoiceRoom === room ? null : room)} className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-between group ${activeVoiceRoom === room ? 'bg-[#22c55e]/10 text-[#22c55e]' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                  <div className="flex items-center gap-2">
                    <svg className={`w-4 h-4 ${activeVoiceRoom === room ? 'animate-pulse' : 'opacity-50'}`} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd"></path></svg>
                    <span className="truncate">{room}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:20px_20px] h-full">
        {/* Mobile channel tabs */}
        <div className="lg:hidden h-14 border-b border-white/5 bg-[rgb(var(--bg-card))] flex items-center px-4 overflow-x-auto scrollbar-hide gap-2 shrink-0">
          {ALL_CHANNELS.map(channel => (
            <button key={channel} onClick={() => setActiveChannel(channel)} className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${activeChannel === channel ? 'bg-brand text-white' : 'bg-[#0A0A0A] border border-white/10 text-gray-400'}`}>{channel === 'global-chat' ? '🌍' : '#'} {channel}</button>
          ))}
        </div>
        {/* Desktop channel header */}
        <div className="hidden lg:flex h-16 border-b border-white/5 bg-[rgb(var(--bg-card))]/80 backdrop-blur-md items-center justify-between px-6 shrink-0 z-10">
          <div className="flex items-center"><span className="text-xl font-black text-gray-500 mr-2">{activeChannel === 'global-chat' ? '🌍' : '#'}</span><h3 className="text-lg font-bold text-white">{activeChannel}</h3>{activeChannel === 'global-chat' && <span className="ml-3 text-[9px] font-black text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20 px-2 py-0.5 rounded-full uppercase tracking-widest">Public</span>}</div>
          {activeVoiceRoom && <span className="bg-[#22c55e]/20 text-[#22c55e] px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2"><span className="w-1.5 h-1.5 bg-[#22c55e] rounded-full animate-ping"></span>Voice Connected</span>}
        </div>
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 gap-6 scrollbar-hide flex flex-col-reverse justify-end">
          <div className="pb-2"></div>
          {currentChannelMessages.map(msg => (
            <div key={msg.id} className="flex gap-3 md:gap-4 group animate-[slide-up-fade_0.2s_ease-out]">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 shadow-lg ${msg.is_bot ? 'bg-brand/20 text-brand border border-brand/30' : msg.user_name.includes('(You)') ? 'bg-gradient-to-br from-brand to-[#6366F1] text-white' : 'bg-white/10 text-gray-300'}`}>
                {msg.is_bot ? '🤖' : msg.user_name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                  <span className={`text-sm font-bold ${msg.is_bot ? 'text-brand' : 'text-white'}`}>{msg.user_name}</span>
                  <span className={`text-[9px] font-black border px-2 py-0.5 rounded uppercase tracking-widest ${msg.is_bot ? 'bg-brand/10 text-brand border-brand/20' : msg.user_name.includes('(You)') ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-white/5 text-gray-400 border-white/10'}`}>{msg.role}</span>
                  <span className="text-[10px] text-gray-500">{msg.time || new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className={`text-sm leading-relaxed mb-3 break-words ${msg.user_name.includes('(You)') ? 'text-white' : 'text-gray-300'}`}>
                  {msg.is_bot ? <span dangerouslySetInnerHTML={{ __html: msg.content }} /> : msg.content}
                </p>
                {msg.is_image && (
                  <div className="relative w-full max-w-[260px] h-32 rounded-xl bg-gradient-to-br from-green-900/30 to-emerald-900/30 border border-green-500/20 flex flex-col items-center justify-center overflow-hidden mb-2">
                    <span className="text-3xl mb-1">🏦</span>
                    <span className="text-green-400 font-black text-sm">UPI Payment Received</span>
                    <span className="text-white font-bold text-lg mt-1">₹850.00</span>
                  </div>
                )}
                {msg.has_reactions && (
                  <div className="flex gap-2">
                    <button className="bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 transition-colors">🔥 <span className="text-gray-400">12</span></button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        {/* Message input */}
        <div className="p-3 md:p-4 bg-[rgb(var(--bg-card))]/50 backdrop-blur-md border-t border-white/5 z-10 shrink-0 sticky bottom-0">
          <form onSubmit={handleSendMessage} className="bg-[#0A0A0A]/80 border border-white/10 rounded-xl p-1.5 flex items-end gap-2 focus-within:border-brand/50 transition-all shadow-inner">
            <button type="button" className="p-2 text-gray-500 hover:text-white transition-colors shrink-0 rounded-lg hover:bg-white/5 active:scale-90"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg></button>
            <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder={`Message ${activeChannel === 'global-chat' ? '🌍 global-chat' : '#' + activeChannel}`} className="w-full bg-transparent text-sm text-white focus:outline-none py-2.5 placeholder:text-gray-600" />
            <button type="submit" disabled={!chatInput.trim()} className={`p-2.5 rounded-lg shrink-0 transition-all active:scale-95 ${chatInput.trim() ? 'bg-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)]' : 'bg-white/5 text-gray-500'}`}><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg></button>
          </form>
        </div>
      </div>
      
      {/* Members Sidebar with Friends Tab */}
      <div className="w-64 bg-[rgb(var(--bg-main))] border-l border-white/5 hidden xl:flex flex-col shrink-0">
        <div className="p-3 border-b border-white/5 shrink-0 flex gap-1">
          <button onClick={() => setSidebarTab('online')} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${sidebarTab === 'online' ? 'bg-brand/10 text-brand' : 'text-gray-500 hover:text-white'}`}>Learners ({dbUsers.length})</button>
          <button onClick={() => setSidebarTab('friends')} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${sidebarTab === 'friends' ? 'bg-brand/10 text-brand' : 'text-gray-500 hover:text-white'}`}>Friends ({friends.length})</button>
        </div>

        <div className="flex-1 overflow-y-auto mt-4 space-y-4 p-4">
          {sidebarTab === 'online' && dbUsers.map(member => (
            <div key={member.id} className="flex items-center group cursor-pointer">
              <div className="relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white bg-blue-500/20 border border-blue-500/20`}>{member.display_name?.charAt(0).toUpperCase() || '?'}</div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#22c55e] border-2 border-[#0A0A0A] rounded-full"></div>
              </div>
              <div className="ml-3 flex-1 min-w-0">
                <div className="font-bold text-white text-xs truncate">{member.display_name}</div>
                <div className="text-[10px] text-brand/80 font-black tracking-widest uppercase truncate">{member.tier || 'New'} Learner</div>
              </div>
              <div className="flex gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggleFriend(member.id)} title={friends.includes(member.id) ? 'Remove Friend' : 'Add Friend'} className={`w-6 h-6 rounded flex items-center justify-center text-[10px] transition-all ${friends.includes(member.id) ? 'bg-[#22c55e]/20 text-[#22c55e]' : 'bg-white/5 text-gray-500 hover:text-white'}`}>
                  {friends.includes(member.id) ? '✓' : '+'}
                </button>
              </div>
            </div>
          ))}

          {sidebarTab === 'friends' && (
            <div className="space-y-4">
              {friends.length === 0 ? (
                <div className="text-center py-6">
                  <div className="text-2xl mb-2 opacity-50">🤝</div>
                  <p className="text-xs text-gray-500 font-bold">No friends yet. Add friends from the Learners tab!</p>
                </div>
              ) : (
                dbUsers.filter(m => friends.includes(m.id)).map(member => (
                  <div key={member.id} className="flex items-center gap-3 group bg-[rgb(var(--bg-card))] border border-white/5 rounded-xl p-3">
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white bg-blue-500/20 border border-blue-500/20`}>{member.display_name?.charAt(0).toUpperCase() || '?'}</div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#22c55e] border-2 border-[#0A0A0A] rounded-full"></div>
                    </div>
                    <div className="ml-3 flex-1 min-w-0">
                      <div className="font-bold text-white text-xs truncate">{member.display_name}</div>
                      <div className="text-[10px] text-brand/80 font-black tracking-widest uppercase truncate">{member.tier || 'New'} Learner</div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => toggleFriend(member.id)} title="Remove Friend" className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center text-[10px] hover:bg-red-500/20 transition-all">✗</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};