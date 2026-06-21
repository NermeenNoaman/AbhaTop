import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { chatService, ChatRoom, ChatMessage } from '../services/chatService';
import signalrService from '../services/signalrService';
import { useLanguage } from '../context/LanguageContext';
import {
  Send, MessageCircle, Clock, Loader2, Search,
  MessagesSquare, ChevronLeft, User,
} from 'lucide-react';
import { useAlert } from '../context/AlertContext';
import { useChat } from '../context/ChatContext';
import { getFullImageUrl } from '../services/api';
import { parseUserIdFromToken } from '../services/authService';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const getStoredUserId = (): string => {
  const direct =
    localStorage.getItem('userId') ??
    localStorage.getItem('UserId') ??
    localStorage.getItem('userid') ??
    null;
  if (direct && direct !== '') return direct;

  const token = localStorage.getItem('token') ?? '';
  const fromToken = parseUserIdFromToken(token);
  if (fromToken) localStorage.setItem('userId', fromToken);
  return fromToken;
};

const formatTime = (dateStr?: string): string => {
  if (!dateStr) return '';
  const safeDateStr = dateStr.endsWith('Z') ? dateStr : dateStr + 'Z';
  const d = new Date(safeDateStr);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

// ─── Room Avatar ─────────────────────────────────────────────────────────────

function RoomAvatar({ room, size = 10 }: { room: ChatRoom; size?: number }) {
  const name = room.guideNameEn || room.otherPartyName || room.guideName || 'U';
  const photo = room.guidePhoto;
  return photo ? (
    <img
      src={getFullImageUrl(photo)}
      alt={name}
      onError={e => {
        (e.target as HTMLImageElement).src =
          `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=d4af37&color=000&bold=true`;
      }}
      className={`w-${size} h-${size} rounded-full object-cover border-2 border-gray-100 flex-shrink-0`}
    />
  ) : (
    <div
      className={`w-${size} h-${size} rounded-full flex items-center justify-center flex-shrink-0 border-2 border-gray-100 text-black font-black text-sm shadow-sm`}
      style={{ backgroundColor: '#d4af37' }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

// ─── Sidebar Room Card ────────────────────────────────────────────────────────

function RoomCard({
  room,
  isActive,
  isUnread,
  isRTL,
  onClick,
}: {
  room: ChatRoom;
  isActive: boolean;
  isUnread: boolean;
  isRTL: boolean;
  onClick: () => void;
}) {
  // Always show the guide's English name regardless of site language
  const name = room.guideNameEn || room.otherPartyName || room.guideName || 'User';
  const snippet = room.lastMessage
    ? room.lastMessage.slice(0, 52) + (room.lastMessage.length > 52 ? '…' : '')
    : (isRTL ? 'اضغط لفتح المحادثة' : 'Click to open chat');

  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center gap-3 px-4 py-3.5 transition-all duration-150 relative
        ${isRTL ? 'flex-row-reverse text-right' : 'text-left'}
        ${isActive
          ? 'bg-gray-100 border-r-[3px] border-gray-400'
          : isUnread
            ? 'bg-red-50 hover:bg-red-100 border-r-[3px] border-red-500/50'
            : 'hover:bg-gray-50 border-r-[3px] border-transparent'}
      `}
    >
      {/* Avatar with optional unread dot */}
      <div className="relative flex-shrink-0">
        <RoomAvatar room={room} size={10} />
        {isUnread && !isActive && (
          <span
            className="absolute -top-0.5 -right-0.5 block h-3 w-3 rounded-full bg-red-500 ring-2 ring-[#161b22] animate-pulse"
            aria-label="Unread"
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className={`flex items-center justify-between gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <span
            className={`text-sm truncate ${
              isActive ? 'font-black text-gray-900' :
              isUnread ? 'font-black text-gray-900' :
              'font-bold text-gray-700'
            }`}
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {name}
          </span>
          <span className={`text-[10px] whitespace-nowrap flex-shrink-0 ${
            isUnread && !isActive ? 'text-red-400 font-bold' : 'text-gray-500'
          }`}>
            {room.lastMessageTime ? formatTime(room.lastMessageTime) : ''}
          </span>
        </div>
        <p
          className={`text-xs truncate mt-0.5 leading-relaxed ${
            isUnread && !isActive ? 'text-gray-600 font-medium' : 'text-gray-500'
          }`}
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {snippet}
        </p>
      </div>

      {/* Right-edge unread dot */}
      {isUnread && !isActive && (
        <span className="flex-shrink-0 w-2 h-2 rounded-full bg-red-500" />
      )}
    </button>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyConversation({ isRTL }: { isRTL: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center px-8 bg-gray-50">
      <div
        className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-sm bg-white border border-gray-200"
      >
        <MessagesSquare className="w-12 h-12 text-[#d4af37]" />
      </div>
      <div>
        <h3
          className="text-xl font-black text-gray-900 mb-2"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {isRTL ? 'اختر محادثة للبدء' : 'Select a Conversation'}
        </h3>
        <p
          className="text-gray-400 text-sm leading-relaxed max-w-xs"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {isRTL
            ? 'الرجاء اختيار محادثة من القائمة للبدء بالدردشة'
            : 'Please select a conversation from the list to start chatting'}
        </p>
      </div>
      {/* Decorative dots */}
      <div className="flex gap-2 mt-2">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-[#d4af37]/30 animate-pulse"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── No Rooms ─────────────────────────────────────────────────────────────────

function NoRooms({ isRTL }: { isRTL: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-6 py-16">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center border border-gray-200">
        <MessageCircle className="w-8 h-8 text-[#d4af37]" />
      </div>
      <p
        className="text-gray-900 font-bold text-sm leading-relaxed"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {isRTL ? 'لا توجد محادثات بعد' : 'No conversations yet'}
      </p>
      <p className="text-gray-600 text-xs" style={{ fontFamily: 'var(--font-sans)' }}>
        {isRTL
          ? 'تواصل مع أحد المرشدين لبدء محادثة'
          : 'Reach out to a guide to start a conversation'}
      </p>
    </div>
  );
}

// ─── Main Chat Component ──────────────────────────────────────────────────────

export default function Chat() {
  const { isRTL } = useLanguage();
  const { showAlert } = useAlert();
  const { markRoomRead, unreadRoomIds, updateRoomLatestMessage } = useChat();
  const location = useLocation();

  // ── State ──
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [search, setSearch] = useState('');
  const [mobileShowConversation, setMobileShowConversation] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUserId = getStoredUserId();

  // ── Auto-scroll: natively handled by flex-col-reverse CSS ──
  // We keep messagesEndRef for potential future use but the container
  // self-anchors to the bottom via flex-col-reverse

  // ── Select & load room ──
  const handleSelectRoom = useCallback(async (room: ChatRoom) => {
    if (!room?.roomId) return;
    setActiveRoom(room);
    setMobileShowConversation(true);
    setLoadingHistory(true);
    // Clear unread badge for this room in global context
    markRoomRead(room.roomId);
    try {
      const history = await chatService.getRoomHistory(room.roomId);
      setMessages(Array.isArray(history) ? history : []);
      await signalrService.joinRoom(room.roomId);
    } catch {
      showAlert({ messageAr: 'فشل تحميل تاريخ المحادثة', messageEn: 'Failed to load chat history', type: 'error' });
    } finally {
      setLoadingHistory(false);
    }
  }, [showAlert, markRoomRead]);

  // ── Init: fetch rooms + SignalR ──
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        setLoadingRooms(true);
        await signalrService.startConnection();
        const myRooms = await chatService.getMyRooms();
        if (cancelled) return;
        setRooms(Array.isArray(myRooms) ? myRooms : []);

        // Resolve target room from navigation state or URL query string
        const stateRoomId: number | undefined = location.state?.roomId;
        const queryRoomId = new URLSearchParams(location.search).get('roomId')
          ? Number(new URLSearchParams(location.search).get('roomId'))
          : undefined;
        const targetId = stateRoomId ?? queryRoomId;

        let targetRoom: ChatRoom | undefined;

        if (targetId) {
          targetRoom = myRooms.find(r => r.roomId === targetId);
          // If not found yet (room just created), refresh once
          if (!targetRoom) {
            const fresh = await chatService.getMyRooms();
            if (!cancelled) setRooms(Array.isArray(fresh) ? fresh : []);
            targetRoom = fresh.find(r => r.roomId === targetId) ?? fresh[0];
          }
        } else {
          targetRoom = myRooms[0];
        }

        if (targetRoom && !cancelled) handleSelectRoom(targetRoom);
      } catch (err) {
        console.error('Chat initialization failed', err);
      } finally {
        if (!cancelled) setLoadingRooms(false);
      }
    };

    init();

    // Real-time incoming messages
    const handleReceiveMessage = (userId: string, messageBody: string) => {
      setMessages(prev => {
        // Prevent duplicating the optimistic message we just sent
        if (String(userId) === String(currentUserId)) {
          const isDupe = prev.some(m => m.messageBody === messageBody && (Date.now() - new Date(m.sentAt.endsWith('Z') ? m.sentAt : m.sentAt + 'Z').getTime()) < 5000);
          if (isDupe) return prev;
        }
        return [
          ...prev,
          {
            id: Date.now(),
            roomId: activeRoom?.roomId || 0,
            senderId: userId,
            messageBody,
            sentAt: new Date().toISOString(),
          },
        ];
      });
    };
    signalrService.onReceiveMessage(handleReceiveMessage);

    return () => {
      cancelled = true;
      signalrService.offReceiveMessage(handleReceiveMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.roomId, location.search]);

  // ── Send message ──
  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeRoom?.roomId || !newMessage.trim()) return;
    const text = newMessage;
    setNewMessage('');
    
    // Optimistic Update
    const tempId = Date.now();
    const tempMsg: ChatMessage = {
      id: tempId,
      roomId: activeRoom.roomId,
      senderId: currentUserId,
      messageBody: text,
      sentAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      await chatService.sendMessage(activeRoom.roomId, text);
      // Immediately update context so sidebar/dropdown show latest text & timestamp
      updateRoomLatestMessage(activeRoom.roomId, text);
    } catch {
      showAlert({ messageAr: 'فشل إرسال الرسالة', messageEn: 'Failed to send message', type: 'error' });
      setNewMessage(text);
      setMessages(prev => prev.filter(m => m.id !== tempId));
    }
  };

  // ── Filtered rooms ──
  const filteredRooms = search.trim()
    ? rooms.filter(r =>
        (r.otherPartyName || r.guideName || '').toLowerCase().includes(search.toLowerCase()) ||
        (r.lastMessage || '').toLowerCase().includes(search.toLowerCase())
      )
    : rooms;

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#f9fafb' }} dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      <main className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 py-6">

        {/* Page Title */}
        <div className={`mb-4 flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/15 flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5 text-[#d4af37]" />
          </div>
          <div>
            <h1
              className="text-gray-900 font-black text-xl leading-tight"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {isRTL ? 'صندوق الرسائل' : 'My Inbox'}
            </h1>
            <p className="text-gray-500 text-xs mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
              {isRTL
                ? `${rooms.length} محادثة`
                : `${rooms.length} conversation${rooms.length !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        {/* ── Split pane container ── */}
        <div
          className="flex rounded-2xl overflow-hidden shadow-sm border border-gray-200 h-[500px] w-full bg-white"
        >

          {/* ══════════════════════════════════════════
              LEFT SIDEBAR — Room List (30%)
              On mobile: shown when !mobileShowConversation
          ══════════════════════════════════════════ */}
          <aside
            className={`
              flex flex-col bg-white border-r border-gray-200
              w-full md:w-[30%] flex-shrink-0
              ${mobileShowConversation ? 'hidden md:flex' : 'flex'}
            `}
          >
            {/* Sidebar header + search */}
            <div className="px-4 pt-4 pb-3 border-b border-gray-200 space-y-3 flex-shrink-0">
              <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <MessageCircle className="w-4 h-4 text-[#d4af37]" />
                <span
                  className="text-gray-900 text-sm font-black"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {isRTL ? 'محادثاتي' : 'My Chats'}
                </span>
              </div>
              {/* Search */}
              <div className="relative">
                <Search
                  className={`absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none ${isRTL ? 'right-3' : 'left-3'}`}
                />
                  <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={isRTL ? 'بحث...' : 'Search...'}
                  className={`w-full py-2 text-xs text-gray-900 bg-gray-100 rounded-lg border border-gray-200 outline-none focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] transition-all placeholder-gray-500 ${isRTL ? 'pr-8 pl-3 text-right' : 'pl-8 pr-3'}`}
                  style={{ fontFamily: 'var(--font-sans)' }}
                />
              </div>
            </div>

            {/* Room list */}
            <div className="flex-1 overflow-y-auto">
              {loadingRooms ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-[#d4af37]/50" />
                  <p className="text-gray-500 text-xs" style={{ fontFamily: 'var(--font-sans)' }}>
                    {isRTL ? 'جاري التحميل...' : 'Loading...'}
                  </p>
                </div>
              ) : filteredRooms.length === 0 ? (
                <NoRooms isRTL={isRTL} />
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredRooms.map(room => (
                    <RoomCard
                      key={room.roomId}
                      room={room}
                      isActive={activeRoom?.roomId === room.roomId}
                      isUnread={unreadRoomIds.has(room.roomId)}
                      isRTL={isRTL}
                      onClick={() => handleSelectRoom(room)}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* ══════════════════════════════════════════
              RIGHT PANE — Conversation (70%)
              On mobile: shown when mobileShowConversation
          ══════════════════════════════════════════ */}
          <section
            className={`
              flex-1 flex flex-col bg-white
              ${mobileShowConversation ? 'flex' : 'hidden md:flex'}
            `}
          >
            {activeRoom ? (
              <>
                {/* Conversation header */}
                <header className="px-5 py-3.5 border-b border-gray-200 bg-white flex items-center gap-3 flex-shrink-0">
                  {/* Mobile back button */}
                  <button
                    className="md:hidden w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:text-black transition-colors flex-shrink-0"
                    onClick={() => setMobileShowConversation(false)}
                  >
                    <ChevronLeft className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
                  </button>

                  <RoomAvatar room={activeRoom} size={10} />

                  <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : ''}`}>
                    <p
                      className="text-gray-900 text-sm font-black leading-tight truncate"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {/* Always display English guide name regardless of site language */}
                      {activeRoom.guideNameEn || activeRoom.otherPartyName || activeRoom.guideName}
                    </p>
                    <p className="text-[11px] text-gray-500 font-bold mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                      {isRTL ? 'محادثة مباشرة' : 'Live Chat'}
                    </p>
                  </div>
                </header>

                {/* Messages area — flex-col-reverse anchors viewport to bottom natively */}
                <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col-reverse gap-1 max-h-[500px] bg-gray-50">
                  {loadingHistory ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-10">
                      <Loader2 className="w-10 h-10 animate-spin text-[#d4af37]/50" />
                      <p className="text-gray-500 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>
                        {isRTL ? 'جاري تحميل الرسائل...' : 'Loading messages...'}
                      </p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-4 text-center py-10">
                      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center border border-gray-200 shadow-sm">
                        <MessageCircle className="w-8 h-8 text-[#d4af37]" />
                      </div>
                      <div>
                        <h4
                          className="font-black text-gray-900 text-base mb-1"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          {isRTL ? 'ابدأ المحادثة' : 'Start the Conversation'}
                        </h4>
                        <p className="text-gray-500 text-xs font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
                          {isRTL ? 'أرسل رسالتك الأولى' : 'Send your first message'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    // Reverse so that with flex-col-reverse, newest message ends up visually at the bottom
                    [...messages].reverse().map((msg, idx, arr) => {
                      const isMe = String(msg.senderId) === String(currentUserId);
                      // In reversed array: show date separator when the NEXT element (older) has a different date
                      const nextMsg = arr[idx + 1];
                      
                      const safeSentAt = msg.sentAt.endsWith('Z') ? msg.sentAt : msg.sentAt + 'Z';
                      const safeNextSentAt = nextMsg ? (nextMsg.sentAt.endsWith('Z') ? nextMsg.sentAt : nextMsg.sentAt + 'Z') : '';
                      
                      const showDate =
                        !nextMsg ||
                        new Date(safeNextSentAt).toDateString() !== new Date(safeSentAt).toDateString();

                      return (
                        <div key={msg.id || idx}>
                          {/* Date separator — rendered BEFORE the bubble (visually above in reversed layout) */}
                          {showDate && (
                            <div className="flex items-center gap-3 my-4">
                              <div className="flex-1 h-px bg-gray-200" />
                              <span className="text-[10px] text-gray-500 bg-gray-100 px-3 py-1 rounded-full font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
                                {new Date(safeSentAt).toLocaleDateString(isRTL ? 'ar-SA' : 'en-US', {
                                  weekday: 'short', month: 'short', day: 'numeric',
                                })}
                              </span>
                              <div className="flex-1 h-px bg-gray-200" />
                            </div>
                          )}

                          {/* Message bubble */}
                          <div className={`flex w-full mb-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                            {!isMe && (
                              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-[10px] font-black flex-shrink-0 mr-2 mt-auto mb-1">
                                <User className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <div className={`flex flex-col max-w-[68%] ${isMe ? 'items-end' : 'items-start'}`}>
                              <div
                                className={`px-4 py-2.5 ${
                                  isMe
                                    ? 'bg-white border border-gray-200 text-gray-900 rounded-2xl rounded-br-sm'
                                    : 'bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm'
                                }`}
                              >
                                <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {msg.messageBody}
                                </p>
                              </div>
                              <div className={`flex items-center gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <Clock className="w-2.5 h-2.5 text-gray-600" />
                                <span className="text-[10px] text-gray-600" dir="ltr">
                                  {new Date(safeSentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                                </span>
                              </div>
                            </div>
                            {isMe && (
                              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 text-[10px] font-black flex-shrink-0 ml-2 mt-auto mb-1">
                                {(localStorage.getItem('userName') || 'U').charAt(0).toUpperCase()}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Input area */}
                <footer className="px-5 py-4 bg-white border-t border-gray-200 flex-shrink-0">
                  <form
                    onSubmit={handleSendMessage}
                    className="flex items-end gap-3 bg-white px-4 py-2.5 rounded-lg border border-gray-300 focus-within:border-gray-400 focus-within:ring-1 focus-within:ring-gray-200 transition-all shadow-sm"
                  >
                    <textarea
                      value={newMessage}
                      onChange={e => setNewMessage(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={isRTL ? 'اكتب رسالتك هنا...' : 'Type your message...'}
                      rows={2}
                      style={{ maxHeight: '80px', fontFamily: 'var(--font-sans)' }}
                      className="flex-1 bg-transparent border-none outline-none resize-none overflow-y-auto text-sm font-medium leading-relaxed py-1 text-gray-900 placeholder-gray-400"
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim()}
                      className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed mb-0.5"
                      style={{ background: newMessage.trim() ? '#4f46e5' : '#e5e7eb' }}
                    >
                      <Send className={`w-4 h-4 ${newMessage.trim() ? 'text-white' : 'text-gray-400'} ${isRTL ? 'rotate-180' : ''}`} />
                    </button>
                  </form>
                  <p className={`text-[10px] text-gray-500 mt-1.5 px-1 font-medium ${isRTL ? 'text-right' : ''}`} style={{ fontFamily: 'var(--font-sans)' }}>
                    {isRTL ? 'Enter للإرسال · Shift+Enter لسطر جديد' : 'Enter to send · Shift+Enter for new line'}
                  </p>
                </footer>
              </>
            ) : (
              <EmptyConversation isRTL={isRTL} />
            )}
          </section>

        </div>
      </main>

      <Footer />
    </div>
  );
}
