import { useState, useEffect } from 'react';
import { BIBLE_BOOKS } from '../types';
import { ChevronLeft, ChevronRight, Search, Book } from 'lucide-react';

export default function BibleView() {
  const [selectedBook, setSelectedBook] = useState<string>('Genesis');
  const [selectedChapter, setSelectedChapter] = useState<number>(1);
  const [chapterText, setChapterText] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showBooks, setShowBooks] = useState(true);

  const fetchChapter = async (book: string, chapter: number) => {
    setIsLoading(true);
    setChapterText(null);
    try {
      const res = await fetch(`/api/bible/passage?ref=\${encodeURIComponent(book + ' ' + chapter)}`);
      const data = await res.json();
      if (data && data.text) {
        setChapterText(data);
        setShowBooks(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch if a book is selected but not displaying books list
    if (!showBooks) {
      fetchChapter(selectedBook, selectedChapter);
    }
  }, [selectedBook, selectedChapter, showBooks]);

  const handleBookSelect = (bookName: string) => {
    setSelectedBook(bookName);
    setSelectedChapter(1);
    setShowBooks(false);
  };

  const handleNextChapter = () => {
    const bookIndex = BIBLE_BOOKS.findIndex(b => b.name === selectedBook);
    const bookInfo = BIBLE_BOOKS[bookIndex];
    
    if (selectedChapter < bookInfo.chapters) {
      setSelectedChapter(selectedChapter + 1);
    } else if (bookIndex < BIBLE_BOOKS.length - 1) {
      setSelectedBook(BIBLE_BOOKS[bookIndex + 1].name);
      setSelectedChapter(1);
    }
  };

  const handlePrevChapter = () => {
    const bookIndex = BIBLE_BOOKS.findIndex(b => b.name === selectedBook);
    
    if (selectedChapter > 1) {
      setSelectedChapter(selectedChapter - 1);
    } else if (bookIndex > 0) {
      const prevBook = BIBLE_BOOKS[bookIndex - 1];
      setSelectedBook(prevBook.name);
      setSelectedChapter(prevBook.chapters);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Book className="text-blue-600 dark:text-blue-400" size={24} />
          Bible Reader
        </h1>
        <button 
          onClick={() => setShowBooks(!showBooks)}
          className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-lg"
        >
          {showBooks ? 'Back to Reading' : 'Books'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        {showBooks ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {BIBLE_BOOKS.map(book => (
              <button
                key={book.name}
                onClick={() => handleBookSelect(book.name)}
                className={`p-4 rounded-xl border text-left transition-all \${
                  selectedBook === book.name 
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' 
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-300 dark:hover:border-slate-500'
                }`}
              >
                <div className="font-medium text-slate-800 dark:text-slate-200">{book.name}</div>
                <div className="text-xs text-slate-500 mt-1">{book.chapters} Chapters</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            {/* Navigation Bar */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200 dark:border-slate-700">
              <button onClick={handlePrevChapter} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                <ChevronLeft size={24} />
              </button>
              
              <div className="text-center group relative">
                <h2 className="text-2xl font-serif font-bold text-slate-800 dark:text-slate-100">
                  {selectedBook} {selectedChapter}
                </h2>
                {chapterText && (
                  <p className="text-xs text-slate-500 mt-1">{chapterText.translation_name}</p>
                )}
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm rounded-lg p-1 z-10">
                   <button 
                     onClick={() => navigator.clipboard.writeText(`\${selectedBook} \${selectedChapter}`)} 
                     className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded"
                   >
                     Copy
                   </button>
                </div>
              </div>
              
              <button onClick={handleNextChapter} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                <ChevronRight size={24} />
              </button>
            </div>

            {/* Reading Area */}
            {isLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3"></div>
              </div>
            ) : chapterText && chapterText.verses ? (
              <div className="font-serif text-lg leading-relaxed text-slate-800 dark:text-slate-200 pb-20 space-y-2">
                {chapterText.verses.map((v: any) => (
                  <span key={v.verse} className="block mb-2">
                    <sup className="text-xs text-slate-400 font-sans mr-1">{v.verse}</sup>
                    {v.text.trim()}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-center text-slate-500 py-12">
                Failed to load chapter.
              </div>
            )}
            
            {/* Bottom Nav Replicated */}
            {!isLoading && chapterText && (
               <div className="flex items-center justify-between mt-8 pt-6 pb-20 border-t border-slate-200 dark:border-slate-700">
                 <button onClick={handlePrevChapter} className="flex items-center text-sm font-medium text-slate-500 hover:text-blue-600">
                   <ChevronLeft size={18} className="mr-1" /> Previous
                 </button>
                 <button onClick={handleNextChapter} className="flex items-center text-sm font-medium text-slate-500 hover:text-blue-600">
                   Next <ChevronRight size={18} className="ml-1" />
                 </button>
               </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
