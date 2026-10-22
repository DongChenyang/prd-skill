import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import AgentCommandPanel from './AgentCommandPanel';

const NAV = [
  { to: '/', label: '总览' },
  { to: '/profiles', label: '配置列表' },
  { to: '/iteration', label: '规范沉淀' },
  { to: '/preview', label: '预览中心' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex">
      <aside className="w-56 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-200">
          <h1 className="font-bold text-brand-700 text-sm leading-tight">PRD Writer Pro</h1>
          <p className="text-xs text-slate-500 mt-1">配置管理台</p>
        </div>
        <nav className="flex-1 p-2 space-y-0.5">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'block px-3 py-2 rounded-lg text-sm transition-colors',
                location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to))
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-slate-600 hover:bg-slate-50',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-200">
          <AgentCommandPanel compact />
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">{children}</div>
      </main>
    </div>
  );
}
