import { useState, useRef, useEffect } from 'react';
import { Send, RefreshCcw, Edit2, BookOpen, User, Sparkles } from 'lucide-react';
import Markdown from 'react-markdown';
import { Message, Passage } from '../types';

const SUGGESTED_QUESTIONS = [
  "What does the Bible say about fear?",
  "Why does God allow suffering?",
  "What does John 3:16 mean?",
  "How can I forgive someone?",
  "How can I grow closer to God?",
  "Who was David?",
  "What does the Bible say about prayer?"
];

export default function ChatView() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    
    const userMessage: Message = { role: 'user', content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);
    setError(null);
    setFailedQuestion(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch response');
      }

      if (!response.body) throw new Error('No body');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let aiMessage: Message = { role: 'ai', content: '', passages: [] };
      setMessages((prev) => [...prev, aiMessage]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '');
            try {
              const data = JSON.parse(dataStr);
              if (data.type === 'passages') {
                aiMessage = { ...aiMessage, passages: data.data };
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = aiMessage;
                  return updated;
                });
              } else if (data.type === 'text') {
                aiMessage = { ...aiMessage, content: aiMessage.content + data.data };
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = aiMessage;
                  return updated;
                });
              } else if (data.type === 'done') {
                break;
              }
            } catch (e) {}
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setError("I couldn't prepare your answer right now.");
      setFailedQuestion(text);
      // Remove the last message from user to allow retry cleanly, or just keep it and show error below.
      // Usually keeping it is better.
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = () => {
    if (failedQuestion) {
      // Remove last user message
      setMessages(messages.slice(0, -1));
      sendMessage(failedQuestion);
    }
  };

  const handleEdit = () => {
    if (failedQuestion) {
      setInput(failedQuestion);
      setMessages(messages.slice(0, -1));
      setError(null);
      setFailedQuestion(null);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full relative">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="text-blue-600 dark:text-blue-400" size={24} />
            BibleGuide AI
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Ask questions. Explore Scripture. Grow in faith.</p>
        </div>
        {messages.length > 0 && (
          <button 
            onClick={() => setMessages([])}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full"
          >
            New Chat
          </button>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-8">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-8 pb-12">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-3xl mb-4">
              <Sparkles className="w-12 h-12 text-blue-500 dark:text-blue-400" />
            </div>
            <h2 className="text-3xl md:text-4xl font-serif text-slate-800 dark:text-slate-100 max-w-md">
              Ask anything about the Bible...
            </h2>
            <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(q)}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 rounded-full px-4 py-2 text-sm text-slate-600 dark:text-slate-300 transition-all hover:shadow-sm"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-8 pb-20">
            {messages.map((msg, i) => (
              <div key={i} className={`flex \${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'ai' && (
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center mr-3 shrink-0 mt-1">
                    <BookOpen size={16} className="text-blue-600 dark:text-blue-400" />
                  </div>
                )}
                
                <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 \${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-sm' 
                    : 'bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 rounded-tl-sm text-slate-800 dark:text-slate-200'
                }`}>
                  {msg.role === 'ai' && msg.passages && msg.passages.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-2">
                      {msg.passages.map((p, idx) => (
                        <div key={idx} className="inline-flex items-center text-xs bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-md font-medium border border-blue-100 dark:border-slate-600 cursor-pointer hover:bg-blue-100 dark:hover:bg-slate-600 transition-colors">
                          <BookOpen size={12} className="mr-1.5" />
                          {p.reference}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className={`markdown-body \${msg.role === 'user' ? 'text-white' : ''} prose dark:prose-invert prose-sm md:prose-base max-w-none`}>
                    <Markdown>{msg.content}</Markdown>
                  </div>
                  
                  {msg.role === 'ai' && msg.content === '' && isLoading && (
                    <div className="flex items-center text-slate-400 gap-2 h-6">
                      <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></span>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center ml-3 shrink-0 mt-1">
                    <User size={16} className="text-slate-600 dark:text-slate-300" />
                  </div>
                )}
              </div>
            ))}

            {error && (
              <div className="flex justify-start">
                <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mr-3 shrink-0 mt-1">
                  <span className="text-red-500 font-bold">!</span>
                </div>
                <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/50 rounded-2xl rounded-tl-sm px-5 py-4 max-w-[85%] md:max-w-[75%]">
                  <p className="text-red-700 dark:text-red-400 font-medium mb-3">{error}</p>
                  <div className="flex gap-3">
                    <button onClick={handleRetry} className="flex items-center px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
                      <RefreshCcw size={14} className="mr-1.5" />
                      Try Again
                    </button>
                    <button onClick={handleEdit} className="flex items-center px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                      <Edit2 size={14} className="mr-1.5" />
                      Edit Question
                    </button>
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 md:p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
        <form 
          onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
          className="relative max-w-4xl mx-auto flex items-end gap-2"
        >
          <div className="relative flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl overflow-hidden focus-within:border-blue-400 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-400 dark:focus-within:ring-blue-500 transition-all shadow-sm">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="Ask anything about the Bible..."
              className="w-full bg-transparent border-none px-5 py-4 pr-12 focus:outline-none resize-none min-h-[56px] max-h-32 text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
              rows={1}
              style={{ fieldSizing: 'content' } as any}
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="shrink-0 h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:text-slate-400 text-white flex items-center justify-center transition-colors shadow-sm disabled:shadow-none"
          >
            <Send size={20} className="ml-1" />
          </button>
        </form>
        {isLoading && !error && (
          <div className="text-center mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
            <RefreshCcw size={12} className="animate-spin" />
            Searching Scripture...
          </div>
        )}
      </div>
    </div>
  );
}
