import { useState } from 'react';
import { Search, Loader2, BookOpen } from 'lucide-react';
import { Passage } from '../types';

export default function SearchView() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Passage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setSearched(true);
    setError(null);
    setResults([]);

    try {
      // Use concept search
      const res = await fetch('/api/bible/concept-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      
      if (!res.ok) throw new Error('Search failed');
      const data = await res.json();
      setResults(data.passages || []);
    } catch (err) {
      console.error(err);
      setError("Scripture search is temporarily unavailable. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Search className="text-blue-600 dark:text-blue-400" size={24} />
          Concept Search
        </h1>
      </div>

      <div className="p-6">
        <form onSubmit={handleSearch} className="relative mb-8">
          <div className="relative flex items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden focus-within:border-blue-400 focus-within:ring-1 focus-within:ring-blue-400 shadow-sm">
            <Search className="absolute left-4 text-slate-400" size={20} />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by topic, emotion, or verse..."
              className="w-full bg-transparent border-none py-4 pl-12 pr-4 focus:outline-none text-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="absolute right-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-700 text-white rounded-xl transition-colors font-medium text-sm"
            >
              Search
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2 ml-2">Example: "How to deal with anxiety" or "Forgiveness"</p>
        </form>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 space-y-4">
            <Loader2 size={32} className="animate-spin text-blue-500" />
            <p>Searching Scripture...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl text-center">
            {error}
          </div>
        ) : searched && results.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            No relevant passages found for "{query}".
          </div>
        ) : (
          <div className="space-y-4 pb-20">
            {results.map((passage, idx) => (
              <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen size={16} className="text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-slate-800 dark:text-slate-100">{passage.reference}</h3>
                </div>
                <p className="font-serif text-slate-700 dark:text-slate-300 leading-relaxed">
                  "{passage.text.trim()}"
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
