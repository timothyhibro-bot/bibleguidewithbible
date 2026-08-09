import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Home, BookOpen, Search, Heart, RotateCcw, Settings, Send, Loader2, Menu, X } from 'lucide-react';
import SearchView from './components/SearchView';
import SavedView from './components/SavedView';
import HistoryView from './components/HistoryView';
import SettingsView from './components/SettingsView';

type Message = {
  role: 'user' | 'model';
  content: string;
  passages?: any[];
  error?: boolean;
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [bibleRef, setBibleRef] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  const navigateToBible = (ref: string) => {
    setBibleRef(ref);
    setActiveTab('bible');
  };

  return (
    <div className={`flex h-screen w-full font-sans overflow-hidden ${darkMode ? 'dark bg-slate-900 text-slate-100' : 'bg-[#FDFCFB] text-slate-800'}`}>
      {/* Mobile Menu Toggle */}
      <button 
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside className={`
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 transition-transform duration-300 ease-in-out
        fixed md:static inset-y-0 left-0 z-40
        w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col p-6 space-y-8
      `}>
        <div className="flex flex-col space-y-1 mt-8 md:mt-0">
          <h1 className="text-2xl font-serif font-bold text-slate-900 dark:text-slate-100 tracking-tight">BibleGuide AI</h1>
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-widest">Digital Sanctuary</p>
        </div>
        <nav className="flex-1 flex flex-col space-y-1">
          <NavItem icon={<Home size={18} />} label="Home" active={activeTab === 'home'} onClick={() => {setActiveTab('home'); setIsMobileMenuOpen(false);}} />
          <NavItem icon={<BookOpen size={18} />} label="Bible Reader" active={activeTab === 'bible'} onClick={() => {setActiveTab('bible'); setIsMobileMenuOpen(false);}} />
          <NavItem icon={<Search size={18} />} label="Scripture Search" active={activeTab === 'search'} onClick={() => {setActiveTab('search'); setIsMobileMenuOpen(false);}} />
          <NavItem icon={<Heart size={18} />} label="Saved Verses" active={activeTab === 'saved'} onClick={() => {setActiveTab('saved'); setIsMobileMenuOpen(false);}} />
          <NavItem icon={<RotateCcw size={18} />} label="History" active={activeTab === 'history'} onClick={() => {setActiveTab('history'); setIsMobileMenuOpen(false);}} />
        </nav>
        <div className="pt-6 border-t border-slate-100 dark:border-slate-700 flex flex-col space-y-1">
          <NavItem icon={<Settings size={18} />} label="Settings" active={activeTab === 'settings'} onClick={() => {setActiveTab('settings'); setIsMobileMenuOpen(false);}} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative h-full overflow-hidden">
        {activeTab === 'home' && <ChatView onVerseClick={navigateToBible} />}
        {activeTab === 'bible' && <BibleReader initialRef={bibleRef} />}
        {activeTab === 'search' && <SearchView />}
        {activeTab === 'saved' && <SavedView />}
        {activeTab === 'history' && <HistoryView />}
        {activeTab === 'settings' && <SettingsView darkMode={darkMode} setDarkMode={setDarkMode} />}
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
        active ? 'bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
      }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function ChatView({ onVerseClick }: { onVerseClick: (ref: string) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (question: string = input) => {
    if (!question.trim() || isLoading) return;
    
    const userMsg: Message = { role: 'user', content: question.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setLoadingStatus('Searching Scripture...');

    const history = [...messages, userMsg];

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history })
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');

      const decoder = new TextDecoder();
      let done = false;
      let aiText = '';
      let passages: any[] = [];
      
      setMessages(prev => [...prev, { role: 'model', content: '' }]);

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunkStr = decoder.decode(value, { stream: true });
          const events = chunkStr.split('\\n\\n');
          for (const event of events) {
            if (event.startsWith('data: ')) {
              try {
                const data = JSON.parse(event.slice(6));
                if (data.type === 'passages') {
                  passages = data.data;
                  setLoadingStatus('Preparing your biblical answer...');
                  setMessages(prev => {
                    const newMsgs = [...prev];
                    newMsgs[newMsgs.length - 1].passages = passages;
                    return newMsgs;
                  });
                } else if (data.type === 'text') {
                  setLoadingStatus('');
                  aiText += data.data;
                  setMessages(prev => {
                    const newMsgs = [...prev];
                    newMsgs[newMsgs.length - 1].content = aiText;
                    return newMsgs;
                  });
                } else if (data.type === 'done') {
                  done = true;
                }
              } catch (e) {
                // Ignore parse errors on partial chunks
              }
            }
          }
        }
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => {
        const newMsgs = [...prev];
        if (newMsgs[newMsgs.length - 1].role === 'model' && !newMsgs[newMsgs.length - 1].content) {
          newMsgs[newMsgs.length - 1].error = true;
          newMsgs[newMsgs.length - 1].content = "I couldn't prepare your answer right now.";
        } else {
          newMsgs.push({ role: 'model', content: "I couldn't prepare your answer right now.", error: true });
        }
        return newMsgs;
      });
    } finally {
      setIsLoading(false);
      setLoadingStatus('');
    }
  };

  const handleRetry = () => {
    // find the last user message
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      // remove the error message
      setMessages(prev => prev.filter(m => !m.error));
      handleSend(lastUserMsg.content);
    }
  };

  const handleEdit = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      setInput(lastUserMsg.content);
      // pop the last user and error messages
      setMessages(prev => {
        let newMsgs = [...prev];
        while (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role !== 'user') {
          newMsgs.pop();
        }
        if (newMsgs.length > 0) newMsgs.pop();
        return newMsgs;
      });
    }
  };

  return (
    <div className="flex-1 p-4 md:p-10 overflow-hidden flex flex-col pt-16 md:pt-10">
      {messages.length === 0 ? (
        <header className="mb-8 text-center flex-1 flex flex-col justify-center">
          <h2 className="text-3xl font-serif text-slate-900 mb-2">Good morning</h2>
          <p className="text-slate-500 mb-8">Explore Scripture. Grow in faith. Find your peace today.</p>
          
          <div className="flex flex-wrap gap-2 justify-center max-w-2xl mx-auto">
            {['What does the Bible say about fear?', 'Why does God allow suffering?', 'How can I forgive someone?', 'Who was David?'].map(q => (
              <button 
                key={q}
                onClick={() => handleSend(q)}
                className="text-xs px-4 py-2 bg-white border border-slate-200 rounded-full text-slate-600 hover:border-slate-400 hover:bg-slate-50 transition-colors shadow-sm"
              >
                {q}
              </button>
            ))}
          </div>
        </header>
      ) : (
        <div className="flex-1 space-y-6 overflow-y-auto pr-2 md:pr-4 pb-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start items-start space-x-3'}`}>
              {msg.role === 'model' && (
                <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-white text-[10px] flex-shrink-0 font-serif">BG</div>
              )}
              <div className={`max-w-[95%] md:max-w-[85%] ${msg.role === 'user' ? 'bg-slate-100 px-5 py-3 rounded-2xl rounded-tr-none shadow-sm text-sm' : ''}`}>
                {msg.role === 'user' ? (
                  msg.content
                ) : (
                  <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-2xl rounded-tl-none shadow-sm space-y-4">
                    {msg.error ? (
                      <div className="text-red-500 text-sm flex flex-col space-y-3">
                        <p>{msg.content}</p>
                        <div className="flex space-x-3">
                          <button onClick={handleRetry} className="px-4 py-1.5 bg-red-50 text-red-700 rounded-lg font-medium hover:bg-red-100 transition-colors">Try Again</button>
                          <button onClick={handleEdit} className="px-4 py-1.5 bg-slate-50 text-slate-700 rounded-lg font-medium hover:bg-slate-100 transition-colors">Edit Question</button>
                        </div>
                      </div>
                    ) : (
                      <div className="markdown-body prose prose-slate prose-sm max-w-none">
                        <ReactMarkdown
                          components={{
                            h3: ({node, ...props}) => <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-6 mb-3" {...props} />,
                            p: ({node, ...props}) => <p className="text-sm leading-relaxed text-slate-700 mb-3" {...props} />,
                            strong: ({node, ...props}) => <strong className="font-semibold text-slate-900" {...props} />,
                            a: ({node, href, children, ...props}) => {
                              if (href === '#verse' || href?.startsWith('#')) {
                                return <button className="text-blue-600 font-medium no-underline hover:underline cursor-pointer" onClick={() => onVerseClick(children?.toString() || '')}>{children}</button>;
                              }
                              return <a className="text-blue-600 font-medium no-underline hover:underline cursor-pointer" href={href} target="_blank" {...props}>{children}</a>
                            }
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {isLoading && loadingStatus && (
            <div className="flex justify-start items-start space-x-3">
              <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-white text-[10px] flex-shrink-0 font-serif animate-pulse">BG</div>
              <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center space-x-3 text-slate-500 text-sm">
                <Loader2 size={16} className="animate-spin" />
                <span>{loadingStatus}</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-slate-100">
        <div className="relative">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
            placeholder="Ask anything about the Bible..." 
            className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-5 pr-16 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-300 shadow-sm text-sm"
            disabled={isLoading}
          />
          <button 
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="absolute right-3 top-2.5 bottom-2.5 w-10 flex items-center justify-center bg-slate-900 text-white rounded-xl hover:bg-black transition-colors disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-3 hidden md:block">Refining your study with biblical accuracy and compassionate guidance.</p>
      </div>
    </div>
  );
}

function BibleReader({ initialRef }: { initialRef: string }) {
  const [reference, setReference] = useState(initialRef || 'John 3');
  const [passageData, setPassageData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPassage = async (ref: string) => {
    if (!ref) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/bible/passage?ref=${encodeURIComponent(ref)}`);
      if (!response.ok) throw new Error('Failed to fetch passage');
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setPassageData(data);
    } catch (e) {
      setError('Could not load this passage. Please try another reference.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPassage(reference);
  }, [reference]);

  return (
    <div className="flex-1 flex flex-col p-6 md:p-10 h-full overflow-hidden pt-16 md:pt-10">
      <div className="flex space-x-3 mb-6">
        <input 
          type="text" 
          value={reference}
          onChange={e => setReference(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && fetchPassage(reference)}
          className="flex-1 px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-300"
          placeholder="e.g., John 3:16, Romans 8"
        />
        <button 
          onClick={() => fetchPassage(reference)}
          className="px-6 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-black transition-colors"
        >
          Read
        </button>
      </div>

      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-10 overflow-y-auto">
        {isLoading ? (
          <div className="flex h-full items-center justify-center text-slate-400 space-x-3">
            <Loader2 size={24} className="animate-spin" />
            <span>Loading Scripture...</span>
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center text-red-500">
            {error}
          </div>
        ) : passageData ? (
          <div className="max-w-2xl mx-auto space-y-6 pb-20">
            <h2 className="text-2xl md:text-3xl font-serif text-slate-900 text-center mb-8 border-b border-slate-100 pb-6">
              {passageData.reference}
            </h2>
            <div className="text-slate-800 leading-loose text-lg font-serif">
              {passageData.verses?.map((verse: any) => (
                <span key={verse.verse} className="mr-2">
                  <sup className="text-slate-400 text-xs font-sans mr-1 select-none">{verse.verse}</sup>
                  {verse.text.trim()}
                </span>
              ))}
            </div>
            <div className="pt-10 mt-10 border-t border-slate-100 text-center text-xs text-slate-400">
              {passageData.translation_name}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
