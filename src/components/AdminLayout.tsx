import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingBag,
  Store,
  Menu,
  X,
} from 'lucide-react';
import { ARENCIA_ERP } from '../config/erp';
import { getOrders } from '../utils/storage';
import { isToday } from '../utils/format';
import { useToast } from './Toast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AdminLayoutProps {
  children: React.ReactNode;
  headerRight?: React.ReactNode;
}

export function AdminLayout({ children, headerRight }: AdminLayoutProps) {
  const location = useLocation();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [todayOrdersCount, setTodayOrdersCount] = useState(0);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const orders = getOrders();
    setTodayOrdersCount(orders.filter((o) => isToday(o.createdAt)).length);
  }, [location.pathname]);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(Boolean(standalone));

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setIsInstalled(true);
      setInstallEvent(null);
      showToast('تم تثبيت تطبيق Skin Care بنجاح 🎉');
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, [showToast]);

  const handleInstallClick = async () => {
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallEvent(null);
      }
      return;
    }
    showToast('لتثبيت تطبيق Skin Care: افتح قائمة المتصفح واضغط «إضافة إلى الشاشة الرئيسية» 📲', 'info');
  };

  const navItems = [
    {
      to: '/',
      label: 'لوحة التحكم',
      icon: LayoutDashboard,
      active: location.pathname === '/',
    },
    {
      to: '/products',
      label: 'المنتجات',
      icon: Package,
      active: location.pathname === '/products',
    },
    {
      to: '/builder',
      label: 'بناء فانيل',
      icon: PlusCircle,
      active: location.pathname.startsWith('/builder'),
    },
    {
      to: '/store',
      label: 'المتجر',
      icon: Store,
      active: location.pathname === '/store',
    },
    {
      to: '/orders',
      label: 'الطلبات',
      icon: ShoppingBag,
      active: location.pathname === '/orders',
      badge: todayOrdersCount > 0 ? todayOrdersCount : undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black tracking-wide shadow-md transition group-hover:scale-105 border"
                style={{
                  background: 'linear-gradient(145deg, #6E3E1D, #221107)',
                  borderColor: 'rgba(201,162,39,0.65)',
                  color: '#E5C76B',
                }}
              >
                SC
              </div>
              <div>
                <div className="text-lg font-black tracking-tight text-slate-900 leading-none">
                  Skin Care
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-500 leading-none">
                  متجر العناية بالبشرة والفانيلز
                </div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                      item.active
                        ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-extrabold text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleInstallClick();
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-extrabold text-amber-100"
                    style={{ backgroundColor: '#5C3317' }}
                  >
                    <Download className="h-4 w-4 text-amber-400" />
                    <span>تثبيت تطبيق Skin Care</span>
                  </button>
                )}
                <a
                  href={ARENCIA_ERP.adminErpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 py-2.5 px-3 text-sm font-extrabold text-amber-900"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>فتح لوحة ERP</span>
                </a>
              </div>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-amber-100 shadow-xs transition hover:opacity-95"
                style={{ backgroundColor: '#5C3317' }}
                title="تثبيت تطبيق Skin Care على الهاتف أو الكمبيوتر"
              >
                <Download className="h-3.5 w-3.5 text-amber-400" />
                <span>تثبيت التطبيق</span>
              </button>
            )}
            <a
              href={ARENCIA_ERP.adminErpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100"
              title="فتح لوحة Arencia ERP"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>ERP</span>
            </a>
            {headerRight}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex md:hidden items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
              aria-label="القائمة"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                      item.active
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-teal-700 px-2 py-0.5 text-xs font-extrabold text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleInstallClick();
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-extrabold text-amber-100"
                    style={{ backgroundColor: '#5C3317' }}
                  >
                    <Download className="h-4 w-4 text-amber-400" />
                    <span>تثبيت تطبيق Skin Care</span>
                  </button>
                )}
                <a
                  href={ARENCIA_ERP.adminErpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 py-2.5 px-3 text-sm font-extrabold text-amber-900"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>فتح لوحة ERP</span>
                </a>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
