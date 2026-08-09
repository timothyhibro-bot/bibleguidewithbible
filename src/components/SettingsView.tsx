import { Settings, Moon, Sun, Book, Info } from 'lucide-react';

export default function SettingsView({ darkMode, setDarkMode }: { darkMode: boolean, setDarkMode: (v: boolean) => void }) {
  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Settings className="text-blue-600 dark:text-blue-400" size={24} />
          Settings
        </h1>
      </div>
      <div className="p-6 space-y-8">
        
        <section>
          <h2 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4">Appearance</h2>
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                {darkMode ? <Moon size={20} className="text-slate-500" /> : <Sun size={20} className="text-slate-500" />}
                <span className="font-medium text-slate-700 dark:text-slate-200">Dark Mode</span>
              </div>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`w-12 h-6 rounded-full transition-colors relative \${darkMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform \${darkMode ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4">Preferences</h2>
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Book size={20} className="text-slate-500" />
                <span className="font-medium text-slate-700 dark:text-slate-200">Bible Translation</span>
              </div>
              <select className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-none rounded-lg text-sm font-medium py-2 px-3 focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="web">WEB (World English Bible)</option>
              </select>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4">About</h2>
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/50 rounded-xl flex items-center justify-center">
                <Book className="text-blue-600 dark:text-blue-400" size={20} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100">BibleGuide AI</h3>
                <p className="text-xs text-slate-500">Version 1.0.0</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              A friendly AI Bible assistant built to help you explore Scripture and grow in faith. 
              Answers are generated using AI and grounded in the World English Bible (WEB) translation.
            </p>
          </div>
        </section>

      </div>
    </div>
  );
}
