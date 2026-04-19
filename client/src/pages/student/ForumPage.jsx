import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Plus, Pin, Clock, ChevronLeft, Send } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Avatar from '../../components/Avatar.jsx';
import Modal from '../../components/ui/Modal.jsx';
import useAuthStore from '../../store/useAuthStore.js';

const STATUS_STYLES = {
  pending:  'text-amber-400 bg-amber-500/8 border-amber-500/20',
  approved: 'text-emerald-400 bg-emerald-500/8 border-emerald-500/20',
  rejected: 'text-red-400 bg-red-500/8 border-red-500/20',
};

function PostDetail({ post: initialPost, onClose, classroomId }) {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [post, setPost] = useState(initialPost);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get(`/forum/${initialPost.id}`).then((r) => setPost(r.data.post));
  }, [initialPost.id]);

  async function sendReply(e) {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      const { data } = await api.post(`/forum/${post.id}/replies`, { content: reply });
      setPost((p) => ({ ...p, replies: [...(p.replies || []), data.reply] }));
      setReply('');
    } catch (err) { toast.error(err.response?.data?.error || t('common.error')); }
    finally { setSending(false); }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Avatar name={post.author.name} color={post.author.avatarColor} size="md" />
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-semibold text-indigo-400">{post.author.name}</span>
            {post.author.role === 'teacher' && <span className="text-[10px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 rounded px-1.5 py-0.5">Teacher</span>}
            <span className="text-xs text-gray-600">{formatDistanceToNow(parseISO(post.createdAt), { addSuffix: true })}</span>
          </div>
          <p className="text-gray-200 text-sm leading-relaxed">{post.content}</p>
        </div>
      </div>

      {post.replies?.length > 0 && (
        <div className="space-y-3 border-t border-white/5 pt-4">
          {post.replies.map((r) => (
            <div key={r.id} className="flex items-start gap-3">
              <Avatar name={r.author.name} color={r.author.avatarColor} size="sm" />
              <div className="flex-1 bg-white/3 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-gray-300">{r.author.name}</span>
                  {r.author.role === 'teacher' && <span className="text-[10px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 rounded px-1.5 py-0.5">Teacher</span>}
                  <span className="text-xs text-gray-600">{formatDistanceToNow(parseISO(r.createdAt), { addSuffix: true })}</span>
                </div>
                <p className="text-sm text-gray-300">{r.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={sendReply} className="flex items-end gap-2 border-t border-white/5 pt-4">
        <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
        <div className="flex-1 relative">
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={2}
            placeholder={t('forum.replyPlaceholder')}
            className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>
        <button type="submit" disabled={sending || !reply.trim()} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl transition-colors">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

export default function ForumPage() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [detailPost, setDetailPost] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', topic: 'General' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/classrooms').then((r) => { setClassrooms(r.data.classrooms); if (r.data.classrooms.length) setSelected(r.data.classrooms[0].id); });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    api.get(`/forum?classroomId=${selected}`).then((r) => setPosts(r.data.posts)).finally(() => setLoading(false));
  }, [selected]);

  async function createPost(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/forum', { ...form, classroomId: selected });
      setPosts((p) => [data.post, ...p]);
      toast.success(data.post.status === 'pending' ? t('forum.pendingApproval') : t('forum.posted'));
      setModal(null);
      setForm({ title: '', content: '', topic: 'General' });
    } catch (err) { toast.error(err.response?.data?.error || t('common.error')); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-white">{t('nav.forum')}</h1>
          <p className="text-gray-500 text-sm mt-1">{t('forum.subtitle')}</p>
        </div>
        {selected && (
          <button onClick={() => setModal('create')} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
            <Plus size={16} />{t('forum.newPost')}
          </button>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {classrooms.map((c) => (
          <button key={c.id} onClick={() => setSelected(c.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${selected === c.id ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400' : 'border-white/10 text-gray-400 hover:text-white'}`}>
            {c.name}
          </button>
        ))}
      </div>

      {!selected ? (
        <div className="text-center py-20"><MessageSquare className="mx-auto text-gray-700 mb-3" size={40} /><p className="text-gray-500">{t('forum.joinFirst')}</p></div>
      ) : loading ? (
        <div className="space-y-3">{[1,2,3].map((i) => <div key={i} className="h-24 bg-[#0D1526] rounded-2xl animate-pulse" />)}</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 bg-[#0D1526] border border-white/5 rounded-2xl">
          <MessageSquare className="mx-auto text-gray-700 mb-3" size={40} />
          <p className="text-gray-500">{t('forum.empty')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post.id} onClick={() => setDetailPost(post)}
              className="bg-[#0D1526] border border-white/8 rounded-2xl p-4 hover:border-indigo-500/25 cursor-pointer transition-all">
              <div className="flex items-start gap-3">
                <Avatar name={post.author.name} color={post.author.avatarColor} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {post.pinned && <Pin size={11} className="text-amber-400" />}
                    <span className={`text-[10px] font-semibold uppercase border rounded px-1.5 py-0.5 ${STATUS_STYLES[post.status]}`}>{post.status}</span>
                    <span className="text-[10px] bg-white/5 text-gray-500 px-2 py-0.5 rounded">{post.topic}</span>
                  </div>
                  <h3 className="font-semibold text-white text-sm">{post.title}</h3>
                  <p className="text-xs text-gray-400 mt-1 line-clamp-2">{post.content}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                    <span>{post.author.name}</span>
                    <span>·</span>
                    <span>{formatDistanceToNow(parseISO(post.createdAt), { addSuffix: true })}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1"><MessageSquare size={10} />{post._count?.replies ?? 0}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal === 'create' && (
        <Modal title={t('forum.newPost')} onClose={() => setModal(null)} wide>
          <form onSubmit={createPost} className="space-y-4">
            <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl text-xs text-amber-400">{t('forum.moderationNotice')}</div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('forum.topic')}</label>
              <input value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))} className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" placeholder="e.g. Mathematics, Physics..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('forum.postTitle')}</label>
              <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required minLength={5} className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" placeholder={t('forum.titlePlaceholder')} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">{t('forum.content')}</label>
              <textarea value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} required minLength={10} rows={5} className="w-full bg-[#111827] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none" placeholder={t('forum.contentPlaceholder')} />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-gray-400 hover:text-white text-sm transition-colors">{t('common.cancel')}</button>
              <button type="submit" disabled={saving} className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">{saving ? t('common.saving') : t('forum.post')}</button>
            </div>
          </form>
        </Modal>
      )}

      {detailPost && (
        <Modal title={detailPost.title} onClose={() => setDetailPost(null)} wide>
          <PostDetail post={detailPost} onClose={() => setDetailPost(null)} classroomId={selected} />
        </Modal>
      )}
    </div>
  );
}
