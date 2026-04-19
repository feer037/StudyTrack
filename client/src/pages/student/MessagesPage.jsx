import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, Send } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Avatar from '../../components/Avatar.jsx';
import useAuthStore from '../../store/useAuthStore.js';
import useNotificationStore from '../../store/useNotificationStore.js';

export default function MessagesPage() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { fetch: fetchNotifs } = useNotificationStore();
  const isTeacher = user?.role === 'teacher';
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.get('/messages/conversations'),
      api.get('/classrooms'),
    ]).then(async ([convRes, classRes]) => {
      setConversations(convRes.data.conversations);
      // Build contact list
      const seen = new Set(convRes.data.conversations.map((c) => c.user.id));
      const extras = [];
      for (const classroom of classRes.data.classrooms) {
        if (!isTeacher && classroom.teacher && !seen.has(classroom.teacher.id)) {
          extras.push({ user: classroom.teacher, lastMsg: null, unread: 0 });
          seen.add(classroom.teacher.id);
        }
        if (isTeacher) {
          const membRes = await api.get(`/classrooms/${classroom.id}/members`);
          for (const m of membRes.data.members) {
            if (!seen.has(m.id)) { extras.push({ user: m, lastMsg: null, unread: 0 }); seen.add(m.id); }
          }
        }
      }
      setContacts([...convRes.data.conversations, ...extras]);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeId) return;
    api.get(`/messages/${activeId}`).then((r) => {
      setMessages(r.data.messages);
      fetchNotifs();
    });
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMsg(e) {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    setSending(true);
    try {
      const { data } = await api.post('/messages', { receiverId: activeId, content: text });
      setMessages((m) => [...m, data.message]);
      setText('');
      setConversations((c) => {
        const existing = c.find((x) => x.user.id === activeId);
        if (existing) return c.map((x) => x.user.id === activeId ? { ...x, lastMsg: text, lastAt: new Date() } : x);
        return c;
      });
    } catch (err) { toast.error(err.response?.data?.error || t('common.error')); }
    finally { setSending(false); }
  }

  const activeContact = contacts.find((c) => c.user.id === activeId);

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-5 animate-fade-in">
      {/* Sidebar */}
      <div className="w-72 shrink-0 bg-[#0D1526] border border-white/8 rounded-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-white/5">
          <h2 className="font-semibold text-white text-sm">{t('nav.messages')}</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">{[1,2,3].map((i) => <div key={i} className="h-12 bg-white/5 rounded-xl animate-pulse" />)}</div>
          ) : contacts.length === 0 ? (
            <div className="p-6 text-center"><MessageCircle className="mx-auto text-gray-700 mb-2" size={28} /><p className="text-xs text-gray-500">{t('messages.noContacts')}</p></div>
          ) : contacts.map(({ user: u, lastMsg, unread }) => (
            <button key={u.id} onClick={() => setActiveId(u.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-white/3 transition-colors border-b border-white/3 ${activeId === u.id ? 'bg-indigo-500/10' : ''}`}>
              <Avatar name={u.name} color={u.avatarColor} size="sm" />
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-white truncate">{u.name}</p>
                  {unread > 0 && <span className="w-4 h-4 bg-indigo-500 rounded-full text-[9px] text-white flex items-center justify-center font-bold shrink-0">{unread}</span>}
                </div>
                <p className="text-xs text-gray-500 truncate">{lastMsg || <span className="italic">{t('messages.noMessages')}</span>}</p>
                <p className="text-[10px] text-gray-500 capitalize">{u.role}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-[#0D1526] border border-white/8 rounded-2xl flex flex-col overflow-hidden">
        {!activeId ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="mx-auto text-gray-700 mb-3" size={40} />
              <p className="text-gray-500 text-sm">{t('messages.selectConversation')}</p>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-5 py-3 border-b border-white/5 flex items-center gap-3">
              {activeContact && <Avatar name={activeContact.user.name} color={activeContact.user.avatarColor} size="sm" />}
              <div>
                <p className="text-sm font-semibold text-white">{activeContact?.user.name}</p>
                <p className="text-xs text-gray-500 capitalize">{activeContact?.user.role}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {messages.map((m) => {
                const isMine = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                    {!isMine && <Avatar name={m.sender.name} color={m.sender.avatarColor} size="xs" />}
                    <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${isMine ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white/8 text-gray-200 rounded-bl-sm'}`}>
                      <p className="leading-relaxed">{m.content}</p>
                      <p className={`text-[10px] mt-1 ${isMine ? 'text-indigo-300' : 'text-gray-500'}`}>{formatDistanceToNow(parseISO(m.createdAt), { addSuffix: true })}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMsg} className="px-5 py-3 border-t border-white/5 flex items-end gap-3">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(e); } }}
                rows={1}
                placeholder={t('messages.typePlaceholder')}
                className="flex-1 bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
              />
              <button type="submit" disabled={sending || !text.trim()} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl transition-colors shrink-0">
                <Send size={16} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
