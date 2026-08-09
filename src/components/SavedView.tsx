import { Bookmark } from 'lucide-react';

export default function SavedView() {
  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Bookmark className="text-blue-600 dark:text-blue-400" size={24} />
          Saved Verses
        </h1>
      </div>
      <div className="p-6 flex flex-col items-center justify-center h-[50vh] text-slate-500 text-center">
        <Bookmark size={48} className="mb-4 text-slate-300 dark:text-slate-600" />
        <h2 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">No saved verses yet</h2>
        <p className="max-w-xs">Verses you bookmark while reading or chatting will appear here.</p>
      </div>
    </div>
  );
}
