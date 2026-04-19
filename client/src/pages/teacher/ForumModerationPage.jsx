import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Check, X, Pin, Clock, MessageSquare } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Avatar from '../../components/Avatar.jsx';

const STATUS_TABS = ['pending', 'approved', 'rejected'];
const STATUS_STYLES = {
  pending:  'text-amber-400 bg-amber-500/10 border-amber-500/20',
  approved: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  rejected: 'text-red-400 bg-red-500/10 border-red-500/20',
};

export default function ForumModerationPage() {
  const { t } = useTranslation();
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('pending');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    api.get('/classrooms').then((r) => { setClassrooms(r.data.classrooms); if (r.data.classrooms.length) setSelected(r.data.classrooms[0].id); });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    api.get(`/forum?classroomId=${selected}&status=${tab}`).then((r) => setPosts(r.data.posts)).finally(() => setLoading(false));
  }, [selected, tab]);

  async function moderate(id, action, reason) {
    try {
      await api.put(`/forum/${id}/moderate`, { action, reason });
      setPosts((p) => p.filter((x) => x.id !== id));
      toast.success(action === 'approve' ? t('moderation.approved') : action === 'reject' ? t('moderation.rejected') : t('moderation.pinned'));
      setRejectModal(null);
      setRejectReason('');
    } catch { toast.error(t('common.error')); }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-3xl text-white">{t('nav.moderation')}</h1>
        <p className="text-gray-500 text-sm mt-1">{t('moderation.subtitle')}</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        {classrooms.map((c) => (
          <button key={c.id} onClick={() => setSelected(c.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${selected === c.id ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400' : 'border-white/10 text-gray-400 hover:text-white'}`}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="flex gap-1 bg-[#0D1526] border border-white/8 rounded-xl p-1 w-fit">
        {STATUS_TABS.map((s) => (
          <button key={s} onClick={() => setTab(s)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${tab === s ? 'bg-indigo-500/15 text-indigo-400' : 'text-gray-500 hover:text-white'}`}>
            {t(`moderation.${s}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map((i) => <div key={i} className="h-28 bg-[#0D1526] rounded-2xl animate-pulse" />)}</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 bg-[#0D1526] border border-white/5 rounded-2xl">
          <ShieldCheck className="mx-auto text-gray-700 mb-3" size={40} />
          <p className="text-gray-500">{t('moderation.empty', { status: tab })}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post.id} className="bg-[#0D1526] border border-white/8 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`text-[10px] font-semibold uppercase border rounded px-1.5 py-0.5 ${STATUS_STYLES[post.status]}`}>{post.status}</span>
                    <span className="text-[10px] text-gray-600 bg-white/5 px-2 py-0.5 rounded">{post.topic}</span>
                    {post.pinned && <Pin size={10} className="text-amber-400" />}
                  </div>
                  <h3 className="font-semibold text-white mb-1">{post.title}</h3>
                  <p className="text-sm text-gray-400 line-clamp-2">{post.content}</p>
                  <div className="flex items-center gap-3 mt-3">
                    <Avatar name={post.author.name} color={post.author.avatarColor} size="xs" />
                    <span className="text-xs text-gray-500">{post.author.name}</span>
                    <span className="text-xs text-gray-600">·</span>
                    <span className="text-xs text-gray-600">{formatDistanceToNow(parseISO(post.createdAt), { addSuffix: true })}</span>
                    <span className="text-xs text-gray-600">· {post._count?.replies ?? 0} replies</span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {tab === 'pending' && (
                    <>
                      <button onClick={() => moderate(post.id, 'approve')} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-medium transition-colors">
                        <Check size={13} />{t('moderation.approve')}
                      </button>
                      <button onClick={() => setRejectModal(post.id)} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-medium transition-colors">
                        <X size={13} />{t('moderation.reject')}
                      </button>
                    </>
                  )}
                  {tab === 'approved' && (
                    <button onClick={() => moderate(post.id, post.pinned ? 'unpin' : 'pin')} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-lg text-xs font-medium transition-colors">
                      <Pin size={13} />{post.pinned ? t('moderation.unpin') : t('moderation.pin')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setRejectModal(null)} />
          <div className="relative bg-[#0D1526] border border-white/10 rounded-2xl p-6 w-full max-w-md animate-slide-in">
            <h3 className="font-heading text-lg text-white mb-4">{t('moderation.rejectReason')}</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
              placeholder={t('moderation.reasonPlaceholder')}
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setRejectModal(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-gray-400 hover:text-white text-sm transition-colors">{t('common.cancel')}</button>
              <button onClick={() => moderate(rejectModal, 'reject', rejectReason)} className="flex-1 bg-red-600 hover:bg-red-500 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">{t('moderation.reject')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
