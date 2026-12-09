import { useState, useRef, useEffect } from 'react';
import API from '../../services/api.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { CloseIcon, MessageIcon, MicIcon, SendIcon, SpeakerIcon, StopIcon, TrashIcon } from '../Icons.jsx';
import './Chatbot.css';

function SafeRichText({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <>
      {lines.map((line, lIdx) => {
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <span key={lIdx}>
            {parts.map((part, pIdx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={pIdx}>{part.slice(2, -2)}</strong>
              ) : (
                <span key={pIdx}>{part}</span>
              )
            )}
            {lIdx < lines.length - 1 && <br />}
          </span>
        );
      })}
    </>
  );
}

function Chatbot() {
  const { language: appLang } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState(appLang || 'hi');
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      content:
        'नमस्ते! मैं **FarmGuru** सहायक हूँ।\n\nआप मुझसे पूछ सकते हैं:\n• फसल रोग व सही दवा\n• मंडी भाव व बिक्री समय\n• खाद व छिड़काव मात्रा\n• सरकारी योजनाएं\n\nलिखें या माइक दबाकर बोलें।',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);

  useEffect(() => {
    setLanguage(appLang);
  }, [appLang]);

  useEffect(() => {
    const lat = localStorage.getItem('farmguru_lat');
    const lon = localStorage.getItem('farmguru_lon');
    if (lat && lon) setUserLocation({ lat: Number(lat), lon: Number(lon) });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    const synth = synthRef.current;
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        setTimeout(() => sendMessage(transcript), 100);
      };
      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
    return () => synth?.cancel();
  }, [language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const startListening = () => {
    if (!recognitionRef.current) return;
    recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognitionRef.current.start();
    setIsListening(true);
  };

  const speakText = (text, messageId) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    if (speakingMessageId === messageId) {
      setSpeakingMessageId(null);
      return;
    }
    const clean = text.replace(/\*\*/g, '').trim();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = 0.92;
    u.onend = () => setSpeakingMessageId(null);
    synthRef.current.speak(u);
    setSpeakingMessageId(messageId);
  };

  const sendMessage = async (customMessage = null) => {
    const raw = customMessage !== null ? customMessage : input;
    if (!raw.trim() || loading) return;
    const text = raw.trim();

    setMessages((prev) => [...prev, { role: 'user', content: text, timestamp: new Date() }]);
    setInput('');
    setLoading(true);

    try {
      const response = await API.post('/chatbot/chat', {
        message: text,
        language,
        location: userLocation
      });
      setMessages((prev) => [
        ...prev,
        { role: 'bot', content: response.data.reply || response.data.message, timestamp: new Date() }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          content:
            language === 'hi'
              ? 'क्षमा करें, अभी सेवा व्यस्त है। कृपया कुछ देर बाद प्रयास करें।'
              : 'Service is temporarily busy. Please try again shortly.',
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions =
    language === 'hi'
      ? [
          { label: 'टमाटर रोग', query: 'मेरे टमाटर के पत्ते पीले हो रहे हैं, क्या करूं?' },
          { label: 'गेहूं भाव', query: 'आज गेहूं का मंडी भाव और MSP क्या है?' },
          { label: 'नीम तेल', query: 'नीम तेल का छिड़काव कितनी मात्रा में करें?' },
          { label: 'सरकारी योजना', query: 'किसानों के लिए प्रमुख सरकारी योजनाएं बताएं' }
        ]
      : [
          { label: 'Tomato Blight', query: 'How do I control early blight in tomatoes?' },
          { label: 'Wheat Market', query: 'When is the best time to sell wheat this season?' },
          { label: 'Neem Dosage', query: 'What is the neem oil dosage per liter of water?' },
          { label: 'Govt Schemes', query: 'List top government schemes for Indian farmers' }
        ];

  return (
    <div className="fg-chatbot-root">
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        aria-label={isOpen ? 'Close FarmGuru Assistant' : 'Open FarmGuru Assistant'}
        aria-expanded={isOpen}
        className="fg-chatbot-fab"
      >
        {isOpen ? <CloseIcon size={20} /> : <MessageIcon size={22} />}
      </button>

      {isOpen && (
        <aside aria-label="FarmGuru Assistant" className="fg-card fg-enter fg-chatbot-panel">
          <div className="fg-chatbot-header">
            <div className="fg-chatbot-identity">
              <img src="/farmguru-logo.png" alt="" className="fg-chatbot-avatar" />
              <div>
                <strong className="fg-chatbot-title">FarmGuru Assistant</strong>
                <span className="fg-chatbot-sub">
                  {language === 'hi' ? 'बोलें या लिखें · 24x7' : 'Voice & Text · 24x7'}
                </span>
              </div>
            </div>
            <div className="fg-chatbot-controls">
              <button
                type="button"
                onClick={() => setLanguage((l) => (l === 'hi' ? 'en' : 'hi'))}
                className="fg-chatbot-hdr-btn"
              >
                {language === 'hi' ? 'EN' : 'हिंदी'}
              </button>
              <button
                type="button"
                onClick={() => setMessages([messages[0]])}
                aria-label="Clear chat"
                className="fg-chatbot-hdr-btn"
              >
                <TrashIcon size={13} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="fg-chatbot-hdr-btn"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          </div>

          <div className="fg-chatbot-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`fg-chatbot-msg-wrap ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}>
                <div className={`fg-chatbot-bubble ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}>
                  <SafeRichText text={msg.content} />
                </div>
                <div className="fg-chatbot-meta">
                  <span className="tabular">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {msg.role === 'bot' && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content, idx)}
                      className={`fg-chatbot-listen${speakingMessageId === idx ? ' is-speaking' : ''}`}
                      aria-label="Listen to answer"
                    >
                      {speakingMessageId === idx ? <StopIcon size={12} /> : <SpeakerIcon size={12} />}
                      <span>{language === 'hi' ? 'सुनें' : 'Listen'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="fg-chatbot-status">
                {language === 'hi' ? 'जवाब तैयार हो रहा है...' : 'Writing response...'}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="fg-chatbot-chips">
            {quickQuestions.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => sendMessage(q.query)}
                className="fg-chatbot-chip"
              >
                {q.label}
              </button>
            ))}
          </div>

          <div className="fg-chatbot-composer">
            <button
              type="button"
              onClick={startListening}
              aria-label={language === 'hi' ? 'बोलकर पूछें' : 'Voice input'}
              className={`fg-chatbot-mic${isListening ? ' is-listening' : ''}`}
            >
              <MicIcon size={17} />
            </button>
            <input
              type="text"
              className="fg-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) sendMessage();
              }}
              placeholder={language === 'hi' ? 'अपना सवाल लिखें...' : 'Ask a farming question...'}
              aria-label={language === 'hi' ? 'संदेश लिखें' : 'Message'}
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="fg-btn fg-btn-primary fg-btn-sm"
              style={{ minBlockSize: 40, paddingInline: 12 }}
              aria-label="Send message"
            >
              <SendIcon size={15} />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}

export default Chatbot;
