import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../AppContext';
import { Flame, Layers, Calendar, ChevronRight, Trophy, BookOpen, Sparkles, Moon, Sun, Settings } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const fireAnimationStyles = `
  @keyframes fireGlow {
    0%, 100% { 
      filter: drop-shadow(0 0 8px rgba(249, 115, 22, 0.6)) drop-shadow(0 0 16px rgba(249, 115, 22, 0.3));
      transform: scale(1);
    }
    50% { 
      filter: drop-shadow(0 0 12px rgba(249, 115, 22, 0.8)) drop-shadow(0 0 24px rgba(249, 115, 22, 0.5));
      transform: scale(1.05);
    }
  }
  
  @keyframes ignitionPop {
    0% { transform: scale(0.8); opacity: 0.5; filter: grayscale(1); }
    50% { transform: scale(1.3); opacity: 1; filter: grayscale(0); }
    100% { transform: scale(1); opacity: 1; filter: grayscale(0); }
  }
  
  @keyframes firePulse {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2px); }
  }
  
  .flame-active {
    animation: fireGlow 2s ease-in-out infinite, firePulse 1s ease-in-out infinite;
  }
  
  .flame-ignition {
    animation: ignitionPop 0.6s ease-out forwards;
  }
  
  .flame-inactive {
    filter: grayscale(1);
    opacity: 0.5;
  }
  
  .streak-dimmed {
    opacity: 0.6;
  }
`;

// Study Progress Widget Component with Line Chart
const StudyProgressWidget: React.FC = () => {
  const { monthlyProgress, stats, setDailyGoal } = useApp();
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalInput, setGoalInput] = useState(monthlyProgress.dailyGoal.toString());

  // Get today's count
  const today = new Date().toISOString().split('T')[0];
  const todayRecord = monthlyProgress.dailyRecords.find(r => r.date === today);
  const todayCount = todayRecord?.count || 0;
  const dailyGoal = monthlyProgress.dailyGoal;
  const progressPercent = Math.min(100, (todayCount / dailyGoal) * 100);
  const goalReached = todayCount >= dailyGoal;

  // Get last 7 days for chart
  const chartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const record = monthlyProgress.dailyRecords.find(r => r.date === dateStr);
      days.push({
        date: dateStr,
        count: record?.count || 0,
        dayName: date.toLocaleDateString('id-ID', { weekday: 'short' }),
        shortDate: date.getDate().toString(),
      });
    }
    return days;
  }, [monthlyProgress.dailyRecords]);

  // Get month name
  const monthName = new Date().toLocaleDateString('id-ID', { month: 'long' });

  const handleSaveGoal = () => {
    const newGoal = parseInt(goalInput, 10);
    if (!isNaN(newGoal) && newGoal >= 1 && newGoal <= 500) {
      setDailyGoal(newGoal);
      setShowGoalModal(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
      {/* Header with Settings */}
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-semibold text-gray-800 dark:text-gray-100">Statistik</h4>
        <button
          onClick={() => {
            setGoalInput(dailyGoal.toString());
            setShowGoalModal(true);
          }}
          className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/30 rounded-lg transition-colors"
          title="Set Goal"
        >
          <Settings size={18} />
        </button>
      </div>

      {/* Today's Goal Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Hari Ini</span>
          <span className={`text-sm font-bold ${goalReached ? 'text-green-600 dark:text-green-400' : 'text-brand-600 dark:text-brand-400'}`}>
            {todayCount}/{dailyGoal} kartu
          </span>
        </div>
        <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${goalReached ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-[#00CCFF] to-brand-500'}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        {goalReached && (
          <p className="text-xs text-green-600 dark:text-green-400 mt-1 font-medium">
            🎉 Target harian tercapai!
          </p>
        )}
      </div>

      {/* Line Chart */}
      <div className="mb-6">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-3">7 Hari Terakhir</p>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00CCFF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00CCFF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis
                dataKey="shortDate"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#9ca3af' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#9ca3af' }}
                width={30}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  borderRadius: '12px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
                labelFormatter={(value, payload) => {
                  if (payload && payload[0]) return payload[0].payload.dayName;
                  return value;
                }}
                formatter={(value: number) => [`${value} kartu`, 'Dipelajari']}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#00CCFF"
                strokeWidth={2}
                fill="url(#colorCount)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{monthlyProgress.monthlyTotal}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium">Total {monthName}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-orange-500 dark:text-orange-400">{stats.streak}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium">Day Streak</p>
        </div>
      </div>

      {/* Goal Settings Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowGoalModal(false)} />
          <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Set Target Harian</h3>

            <div className="mb-4">
              <label className="text-sm text-gray-600 dark:text-gray-400 block mb-2">
                Jumlah kartu per hari (1-500)
              </label>
              <input
                type="number"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                min={1}
                max={500}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none text-lg font-bold text-center"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowGoalModal(false)}
                className="flex-1 px-4 py-2.5 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition"
              >
                Batal
              </button>
              <button
                onClick={handleSaveGoal}
                className="flex-1 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl transition"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { stats, cards, notes, apiKey, setApiKey, theme, toggleTheme } = useApp();
  const location = useLocation();
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [streakMessage, setStreakMessage] = useState("");
  const [showIgnition, setShowIgnition] = useState(false);

  const cardsDue = cards.filter(c => c.nextReviewDate <= Date.now()).length;

  // Check if user has studied today
  const hasStudiedToday = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return stats.lastStudyDate === today;
  }, [stats.lastStudyDate]);

  // Streak Popup Logic - Only show once per day
  useEffect(() => {
    // Check if we returned from a completed study session
    if (location.state && (location.state as any).sessionCompleted) {
      const today = new Date().toISOString().split('T')[0];
      const lastNotificationDate = localStorage.getItem('vbmind_lastNotificationDate');

      // Only show notification if streak > 0 AND we haven't shown it today
      if (stats.streak > 0 && lastNotificationDate !== today) {
        const messages = [
          `Gokil, streak lo udah ${stats.streak} hari! Jujurly lo keren parah, gas terus! 🔥`,
          `Vibes belajar lo lagi peak nih! Streak ${stats.streak} hari secured. Don't stop now, ya!`,
          `Anjirr, ${stats.streak} hari, sebelum lampu ditemukan loo udah menyala duluan!🔥`,
          `Streak ${stats.streak} hari diamankan. Gak sia-sia effort lo, otak makin cerah kayak masa depan!`,
          `Seriously? ${stats.streak} hari berturut-turut! Api streak lo lagi membara banget, jangan sampe padam! 🔥`,
          `No debat! ${stats.streak} hari belajar tanpa putus itu effort banget. Proud of you! 👏`,
          `Streak ${stats.streak} hari checked! Besok kita gas lagi biar makin sepuh! 🚀`,
          `Gwacor lekk! ${stats.streak} hari konsisten. Lo bener-bener definisi ambis bgtt ye! ✨`,
          `Streak ${stats.streak} hari? Valid no kecot! Lo bener-bener lagi on fire banget! 🔥`,
          `Anak VBMind paling rajin emang lo doang. Streak ${stats.streak} hari is real! Keep it up!`,
          `Gak perlu fomo, lo udah di jalur yang benar. Streak ${stats.streak} hari secured! 💅`,
          `Gila sih, ${stats.streak} hari belajar nonstop. Mental lo emang built different! 💪`,
          `Real recognize real! Streak ${stats.streak} hari lo bukti kalau lo emang niat sukses. Gaskeun!`,
          `Mood belajar lo lagi stabil banget ya? ${stats.streak} hari streak itu pencapaian besar, lho!`,
          `GG banget! Streak ${stats.streak} hari. Besok lanjut lagi ya, jangan kasih kendor kak! ⚡`
        ];
        // Select random message
        const randomMsg = messages[Math.floor(Math.random() * messages.length)];
        setStreakMessage(randomMsg);
        setShowStreakModal(true);

        // Trigger ignition animation
        setShowIgnition(true);
        setTimeout(() => setShowIgnition(false), 600);

        // Save today's date to prevent showing again today
        localStorage.setItem('vbmind_lastNotificationDate', today);
      }

      // Clear the state so it doesn't trigger on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location, stats.streak]);

  const closeStreakModal = () => {
    setShowStreakModal(false);
  };

  // Determine flame state
  const flameClassName = useMemo(() => {
    if (showIgnition) return 'flame-ignition';
    if (hasStudiedToday) return 'flame-active';
    return 'flame-inactive';
  }, [hasStudiedToday, showIgnition]);

  return (
    <div className="w-full min-h-full p-4 md:p-6 lg:p-8 max-w-7xl mx-auto relative pb-20 md:pb-8">
      {/* Inject animation styles */}
      <style>{fireAnimationStyles}</style>

      {/* Floating Theme Toggle - Top Right */}
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 z-50 w-11 h-11 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg hover:shadow-xl flex items-center justify-center transition-all active:scale-95 md:hidden"
        aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
      >
        {theme === 'light' ? (
          <Moon size={20} className="text-gray-600" />
        ) : (
          <Sun size={20} className="text-yellow-400" />
        )}
      </button>

      <header className="mb-6">
        <h2 className="text-xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">VBMind</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Ready to learn something new today?</p>
      </header>

      {/* Stats Row - Compact Single Horizontal Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 mb-8 overflow-hidden">
        <div className="flex flex-row items-center justify-between divide-x divide-gray-100 dark:divide-gray-700">

          {/* Streak - Dynamic Visual State */}
          <div className="flex-1 py-4 px-2 flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 mb-1">
              <div className={flameClassName}>
                <Flame
                  size={20}
                  className={hasStudiedToday ? "text-orange-500 dark:text-orange-400" : "text-slate-400 dark:text-slate-500"}
                  fill={hasStudiedToday ? "currentColor" : "none"}
                  fillOpacity={hasStudiedToday ? 0.8 : 0}
                />
              </div>
              <span className={`text-2xl font-bold ${hasStudiedToday ? 'text-gray-800 dark:text-gray-100' : 'text-gray-400 dark:text-gray-500 streak-dimmed'}`}>
                {stats.streak}
              </span>
            </div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${hasStudiedToday ? 'text-orange-500 dark:text-orange-400' : 'text-gray-400'}`}>
              {hasStudiedToday ? '🔥 On Fire!' : 'Day Streak'}
            </span>
          </div>

          {/* Cards */}
          <div className="flex-1 py-4 px-2 flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 mb-1">
              <Layers size={18} className="text-blue-500 dark:text-blue-400" />
              <span className="text-2xl font-bold text-gray-800 dark:text-gray-100">{cards.length}</span>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Cards</span>
          </div>

          {/* Review */}
          <div className="flex-1 py-4 px-2 flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 mb-1">
              <Trophy size={18} className="text-green-500 dark:text-green-400" />
              <span className="text-2xl font-bold text-gray-800 dark:text-gray-100">{cardsDue}</span>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Finish now</span>
          </div>

        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        {/* Quick Actions */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Quick Actions</h3>

          {/* Container tombol diubah jadi Grid 2 Kolom agar horizontal */}
          <div className="grid grid-cols-2 gap-4">

            <Link to="/study" className="group block p-5 bg-gradient-to-r from-brand-500 to-brand-600 rounded-2xl text-white shadow-lg hover:shadow-xl transition-all active:scale-[0.98]">
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  <p className="font-bold text-base md:text-lg mb-1 leading-tight">Start Review</p>
                  <p className="text-brand-100 text-xs md:text-sm">{cardsDue} cards waiting.</p>
                </div>
                <ChevronRight size={18} className="opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1 hidden sm:block" />
              </div>
            </Link>

            <Link to="/notes" className="block p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl hover:border-brand-500 transition-all active:scale-[0.98]">
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  <p className="font-bold text-gray-900 dark:text-gray-100 text-base md:text-lg leading-tight">New Note</p>
                  <p className="text-gray-500 text-xs md:text-sm line-clamp-1">Write & generate flashcards.</p>
                </div>
                <ChevronRight size={18} className="text-gray-400 hidden sm:block" />
              </div>
            </Link>

          </div>
        </div>

        {/* Study Progress Widget */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Study Progress</h3>
          <StudyProgressWidget />
        </div>

      </div>

      {/* Settings section removed */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-400 text-center">VBMind - Belajar lebih efektif dengan Spaced Repetition</p>
      </div>

      {/* Streak Modal */}
      {showStreakModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={closeStreakModal}></div>

          {/* Content */}
          <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8 max-w-xs md:max-w-sm w-full text-center animate-in zoom-in-95 duration-300 border border-orange-100 dark:border-gray-700">
            <div className="mx-auto w-16 h-16 md:w-20 md:h-20 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-orange-500/30">
              <Flame size={36} className="text-white flame-active" fill="currentColor" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Streakk!! 🔥</h2>

            <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed text-sm md:text-base">
              {streakMessage}
            </p>

            <button
              onClick={closeStreakModal}
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-orange-500/25 active:scale-95"
            >
              Keep Going 🚀
            </button>

            {/* Decorations */}
            <div className="absolute top-4 left-4 text-yellow-400 opacity-50 transform -rotate-12"><Trophy size={20} /></div>
            <div className="absolute top-10 right-8 text-orange-400 opacity-50 transform rotate-12"><Flame size={18} /></div>
            <div className="absolute bottom-12 left-6 text-red-400 opacity-30"><Sparkles size={14} /></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;