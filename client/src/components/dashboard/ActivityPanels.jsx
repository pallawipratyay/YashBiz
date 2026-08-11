import { Activity, Bell, BriefcaseBusiness, CalendarClock, CheckCircle2, CircleDot, Mail, Megaphone, Trophy, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

const relativeTime = (value) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return `${Math.floor(seconds / 86400)} d ago`;
};

const leadIcon = (source) => (source === 'email' ? Mail : source === 'referral' ? UserPlus : CircleDot);
const notificationIcon = (type) => (type === 'success' ? CheckCircle2 : type === 'alert' ? Bell : Mail);
const campaignIcon = (channel) => (channel === 'email' ? Mail : channel === 'whatsapp' ? Bell : Megaphone);
const taskBadge = (priority = 'medium') => ({ low: 'bg-emerald-50 text-emerald-700', medium: 'bg-amber-50 text-amber-700', high: 'bg-rose-50 text-rose-700' }[priority] || 'bg-slate-100 text-slate-700');

export function RecentLeads({ leads = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Lead activity</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Recent leads</h2>
        </div>
        <Link to="/leads" className="text-sm font-bold text-blue-700">View all</Link>
      </div>
      <div className="mt-5 space-y-4">
        {leads.length ? (
          leads.map((lead) => {
            const Icon = leadIcon(lead.source);
            return (
              <article key={lead._id} className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-800">{lead.name}</p>
                  <p className="text-xs capitalize text-slate-400">{lead.source} lead</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-bold capitalize text-blue-700">{lead.status}</span>
              </article>
            );
          })
        ) : (
          <p className="py-5 text-center text-sm text-slate-400">No leads yet.</p>
        )}
      </div>
    </section>
  );
}

export function NotificationsPanel({ notifications = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Updates</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Notifications</h2>
        </div>
        <Link to="/notifications" className="text-sm font-bold text-blue-700">View all</Link>
      </div>
      <div className="mt-5 space-y-5">
        {notifications.length ? (
          notifications.map((notification) => {
            const Icon = notificationIcon(notification.type);
            return (
              <article key={notification._id} className="flex gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700"><Icon size={16} /></span>
                <div>
                  <p className="text-sm font-medium leading-5 text-slate-700">{notification.title || notification.message}</p>
                  {notification.title && <p className="mt-0.5 text-xs text-slate-500">{notification.message}</p>}
                  <p className="mt-1 text-xs font-medium text-slate-400">{relativeTime(notification.createdAt)}</p>
                </div>
              </article>
            );
          })
        ) : (
          <p className="py-5 text-center text-sm text-slate-400">No new notifications.</p>
        )}
      </div>
    </section>
  );
}

export function RecentActivitiesPanel({ activities = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Activity</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Recent activities</h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600"><Activity size={14} /> Live feed</span>
      </div>
      <div className="mt-5 space-y-4">
        {activities.length ? (
          activities.map((activity) => (
            <article key={`${activity.type}-${activity._id || activity.createdAt}`} className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-3">
              <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-full bg-blue-50 text-blue-700">
                {activity.type === 'customer' ? <UserPlus size={15} /> : activity.type === 'campaign' ? <Megaphone size={15} /> : activity.type === 'notification' ? <Bell size={15} /> : <Mail size={15} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">{activity.title || activity.name || activity.message}</p>
                <p className="mt-0.5 text-xs text-slate-500">{activity.message || activity.company || activity.source || activity.status || 'Recent update'}</p>
              </div>
              <span className="text-xs font-semibold text-slate-400">{relativeTime(activity.createdAt)}</span>
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">No activity recorded yet.</div>
        )}
      </div>
    </section>
  );
}

export function RecentCampaignsPanel({ campaigns = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Marketing</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Recent campaigns</h2>
        </div>
        <Link to="/campaigns" className="text-sm font-bold text-blue-700">View all</Link>
      </div>
      <div className="mt-5 space-y-4">
        {campaigns.length ? (
          campaigns.map((campaign) => {
            const Icon = campaignIcon(campaign.channel);
            return (
              <article key={campaign._id} className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-50 text-blue-700"><Icon size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">{campaign.name}</p>
                    <p className="text-xs text-slate-400">{campaign.channel} • {campaign.status}</p>
                  </div>
                  <span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-bold uppercase text-sky-700">{campaign.performance || 0}%</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>Spent {campaign.spent || 0}</span>
                  <span>Leads {campaign.leadsGenerated || 0}</span>
                </div>
              </article>
            );
          })
        ) : (
          <p className="py-5 text-center text-sm text-slate-400">No campaigns created.</p>
        )}
      </div>
    </section>
  );
}

export function TopEmployeePanel({ employee }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Team</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Top performing employee</h2>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-50 text-amber-700"><Trophy size={16} /></span>
      </div>
      {employee ? (
        <div className="mt-5 rounded-xl bg-slate-50 p-4">
          <p className="text-lg font-bold text-slate-900">{employee.name}</p>
          <p className="mt-1 text-sm text-slate-500">{employee.position} • {employee.department}</p>
          <p className="mt-3 text-sm font-semibold text-blue-700">{employee.performance}</p>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">No employee ranking available.</div>
      )}
    </section>
  );
}

export function UpcomingTasksPanel({ tasks = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Planner</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Upcoming tasks</h2>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-50 text-indigo-700"><CalendarClock size={16} /></span>
      </div>
      <div className="mt-5 space-y-4">
        {tasks.length ? (
          tasks.map((task) => (
            <article key={task._id} className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-slate-800">{task.title}</p>
                <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${taskBadge(task.priority)}`}>{task.priority}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{task.assignedTo?.name || 'Unassigned'}</p>
              <p className="mt-2 text-xs text-slate-400">Due {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
            </article>
          ))
        ) : (
          <p className="py-5 text-center text-sm text-slate-400">No pending tasks.</p>
        )}
      </div>
    </section>
  );
}

export function TodayFollowUpsPanel({ tasks = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-600">Follow-up</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Today’s follow-ups</h2>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700"><BriefcaseBusiness size={16} /></span>
      </div>
      <div className="mt-5 space-y-4">
        {tasks.length ? (
          tasks.map((task) => (
            <article key={task._id} className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-slate-800">{task.title}</p>
                <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${taskBadge(task.priority)}`}>{task.priority}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{task.assignedTo?.name || 'Unassigned'}</p>
              <p className="mt-2 text-xs text-slate-400">{task.description || 'Follow up with the assigned owner.'}</p>
            </article>
          ))
        ) : (
          <p className="py-5 text-center text-sm text-slate-400">No follow-ups scheduled for today.</p>
        )}
      </div>
    </section>
  );
}

