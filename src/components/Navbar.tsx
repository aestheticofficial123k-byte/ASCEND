import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, PlusSquare, BarChart2, Trophy, User, LogOut } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { cn } from '../lib/utils';

export function Navbar() {
  const { logout } = useAuth();

  const navItems = [
    { to: '/workouts/add', icon: PlusSquare, label: 'Log' },
    { to: '/progress', icon: BarChart2, label: 'Progress' },
    { to: '/', icon: Home, label: 'Home' },
    { to: '/leaderboard', icon: Trophy, label: 'Leader' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 nav-glass px-4 py-2 md:top-0 md:bottom-auto">
      <div className="max-w-7xl mx-auto flex justify-between items-center h-16">
        <div className="hidden md:flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-neon rounded-lg flex items-center justify-center glow-neon">
            <span className="text-brand-dark font-black text-xl">A</span>
          </div>
          <span className="font-black text-xl tracking-tighter">ASCEND</span>
        </div>

        <div className="flex flex-1 justify-around md:justify-end md:gap-8 items-center">
          {navItems.map((item, i) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 transition-all duration-300",
                  i === 2 ? "scale-110 -translate-y-1" : "scale-100",
                  isActive ? "text-brand-neon" : "text-gray-500 hover:text-white"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className={cn(
                    "p-2 rounded-xl transition-all",
                    i === 2 && "bg-brand-neon/10 border border-brand-neon/20 shadow-[0_0_15px_rgba(0,255,178,0.1)]"
                  )}>
                    <item.icon size={i === 2 ? 24 : 20} strokeWidth={isActive ? 2.5 : 2} />
                  </div>
                  <span className="text-[9px] uppercase font-bold tracking-widest sm:hidden">{item.label}</span>
                  <span className="hidden sm:inline text-xs font-bold uppercase tracking-widest">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}
