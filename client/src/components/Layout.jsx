import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, BookOpen, Clock, User, LogOut, GraduationCap,
  Users, MessageSquare, Bell, ClipboardList, ShieldCheck, ChevronLeft,
  ChevronRight, School, MessageCircle, Menu, X,
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore.js';
import useNotificationStore from '../store/useNotificationStore.js';
import Avatar from './Avatar.jsx';
import NotificationBell from './NotificationBell.jsx';
import LanguageSwitcher from './ui/LanguageSwitcher.jsx';
import toast from 'react-hot-toast';

function NavItem({ to, icon: Icon, label, badge, collapsed }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
          isActive
            ? 'bg-indigo-500/15 text-indigo-400 shadow-[inset_0_0_0_1px_rgba(99,102,241,0.2)]'
            : 'text-gray-400 hover:text-gray-100 hover:bg-white/5'
        } ${collapsed ? 'justify-center' : ''}`
      }
      title={collapsed ? label : undefined}
    >
      <Icon size={17} className="shrink-0" />
      {!collapsed && <span className="flex-1">{label}</span>}
      {badge > 0 && (
        <span className={`${collapsed ? 'absolute -top-1 -right-1' : ''} min-w-[18px] h-[18px] px-1 bg-red-500 rounded-full text-[9px] text-white flex items-center justify-center font-bold`}>
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </NavLink>
  );
}

function SectionLabel({ label, collapsed }) {
  if (collapsed) return <div className="my-2 border-t border-white/5" />;
  return <p className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-600">{label}</p>;
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { unread, msgUnread, fetch: fetchNotifs } = useNotificationStore();
  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, []);

  async function handleLogout() {
    await logout();
    toast.success(t('auth.loggedOut'));
    navigate('/login');
  }

  const studentNav = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { to: '/subjects', icon: BookOpen, label: t('nav.subjects') },
    { to: '/sessions', icon: Clock, label: t('nav.sessions') },
    { to: '/classroom', icon: School, label: t('nav.classroom') },
  ];

  const studentComm = [
    { to: '/forum', icon: MessageSquare, label: t('nav.forum') },
    { to: '/messages', icon: MessageCircle, label: t('nav.messages'), badge: msgUnread },
    { to: '/notifications', icon: Bell, label: t('nav.notifications'), badge: unread },
  ];

  const teacherNav = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { to: '/classroom', icon: School, label: t('nav.myClassrooms') },
    { to: '/students', icon: Users, label: t('nav.students') },
  ];

  const teacherComm = [
    { to: '/forum-moderation', icon: ShieldCheck, label: t('nav.moderation') },
    { to: '/send-notification', icon: Bell, label: t('nav.sendNotification') },
    { to: '/messages', icon: MessageCircle, label: t('nav.messages'), badge: msgUnread },
  ];

  const sections = isTeacher
    ? [{ label: t('nav.overview'), items: teacherNav }, { label: t('nav.communication'), items: teacherComm }]
    : [{ label: t('nav.study'), items: studentNav }, { label: t('nav.community'), items: studentComm }];

  const Sidebar = ({ mobile = false }) => (
    <aside
      className={`flex flex-col h-full bg-[#0B1220] border-r border-white/5 transition-all duration-300 ${
        mobile ? 'w-64' : collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 h-16 border-b border-white/5 shrink-0 ${collapsed && !mobile ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
          <GraduationCap className="text-indigo-400" size={18} />
        </div>
        {(!collapsed || mobile) && (
          <span className="font-heading text-white font-semibold tracking-tight">StudyTrack</span>
        )}
        {mobile && (
          <button onClick={() => setMobileOpen(false)} className="ml-auto text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {sections.map((section) => (
          <div key={section.label}>
            <SectionLabel label={section.label} collapsed={collapsed && !mobile} />
            {section.items.map((item) => (
              <NavItem key={item.to} {...item} collapsed={collapsed && !mobile} />
            ))}
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="shrink-0 px-2 pb-3 space-y-1 border-t border-white/5 pt-3">
        <LanguageSwitcher collapsed={collapsed && !mobile} />
        <NavItem to="/profile" icon={User} label={t('nav.profile')} collapsed={collapsed && !mobile} />
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all ${collapsed && !mobile ? 'justify-center' : ''}`}
        >
          <LogOut size={17} className="shrink-0" />
          {(!collapsed || mobile) && t('nav.logout')}
        </button>
        {(!collapsed || mobile) && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/3">
            <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">{user?.name}</p>
              <p className="text-[10px] text-gray-500 capitalize">{user?.role}</p>
            </div>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      {!mobile && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-[#1a2235] border border-white/10 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-colors z-20"
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      )}
    </aside>
  );

  return (
    <div className="flex h-screen bg-[#060B18] overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex relative">
        <Sidebar />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 border-b border-white/5 bg-[#0B1220]/80 backdrop-blur-sm flex items-center px-4 gap-3 shrink-0 z-10">
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
          >
            <Menu size={18} />
          </button>

          <div className="flex-1" />

          <NotificationBell />

          <div className="w-px h-5 bg-white/10" />

          <NavLink to="/profile" className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-white/5 transition-colors">
            <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
            <div className="hidden sm:block text-left">
              <p className="text-xs font-medium text-white leading-tight">{user?.name}</p>
              <p className="text-[10px] text-gray-500 capitalize leading-tight">{user?.role}</p>
            </div>
          </NavLink>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
