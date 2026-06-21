import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { MessageCircle, ArrowLeft } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useLanguage } from '../context/LanguageContext';
import { getFullImageUrl } from '../services/api';

interface ChatDropdownProps {
  onClose: () => void;
}

export function ChatDropdown({ onClose }: ChatDropdownProps) {
  const { rooms, refreshRooms, markRoomRead, totalUnread } = useChat();
  const { isRTL } = useLanguage();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    refreshRooms();
  }, [refreshRooms]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  // Rooms are pre-sorted descending by ChatContext — but sort defensively here too.
  // Handle both field names: lastMessageTime (my-rooms API) and lastMessageDate (admin API).
  const sortedRooms = [...rooms].sort((a, b) => {
    const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
    const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
    return new Date(tB).getTime() - new Date(tA).getTime();
  });

  const handleSelectRoom = (roomId: number) => {
    markRoomRead(roomId);           // ← clear the unread badge for this room
    onClose();
    localStorage.setItem('lastChatVisit', Date.now().toString());
    navigate('/chat', { state: { roomId } });
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    return isToday
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };
  return (
    <div
      ref={ref}
      className={`
        fixed xl:absolute 
        top-[75px] xl:top-full 
        left-0 right-0 mx-auto xl:mx-0 
        w-[92vw] xl:w-80 max-w-[400px] 
        ${isRTL ? 'xl:left-0 xl:right-auto' : 'xl:right-0 xl:left-auto'} 
        mt-2 bg-[#1f2937] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[100]
      `}
      style={{ backdropFilter: 'blur(12px)' }}
    >
      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
        <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <MessageCircle className="w-4 h-4 text-[#d4af37]" />
          <span
            className="text-white text-sm font-black"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {isRTL ? 'محادثاتي' : 'My Chats'}
          </span>
        </div>

        {/* Badge: total unread count (or room count) */}
        {totalUnread > 0 ? (
          <span className="text-[10px] text-white bg-red-500 px-2 py-0.5 rounded-full font-black min-w-[20px] text-center animate-pulse">
            {totalUnread}
          </span>
        ) : rooms.length > 0 ? (
          <span className="text-[10px] text-[#d4af37]/60 bg-[#d4af37]/10 px-2 py-0.5 rounded-full font-bold">
            {rooms.length}
          </span>
        ) : null}
      </div>

      {/* ── Room List ── */}
      <div className="max-h-72 overflow-y-auto">
        {sortedRooms.length === 0 ? (
          <div className="py-10 flex flex-col items-center gap-3 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-gray-600" />
            </div>
            <p
              className="text-gray-400 text-xs leading-relaxed"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {isRTL ? 'لا توجد محادثات بعد' : 'No conversations yet'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {sortedRooms.map(room => {
              const name = room.otherPartyName || room.guideName || (isRTL ? 'مستخدم' : 'User');
              const photo = room.guidePhoto;
              const isUnread = (room.unreadCount || 0) > 0;
              const snippet = room.lastMessage
                ? room.lastMessage.slice(0, 38) + (room.lastMessage.length > 38 ? '…' : '')
                : (isRTL ? 'اضغط لفتح المحادثة' : 'Click to open chat');

              return (
                <button
                  key={room.roomId}
                  onClick={() => handleSelectRoom(room.roomId)}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3
                    transition-colors active:bg-white/10
                    ${isRTL ? 'flex-row-reverse text-right' : 'text-left'}
                    ${isUnread ? 'bg-red-500/5 hover:bg-red-500/10' : 'hover:bg-white/5'}
                  `}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/10">
                      {photo ? (
                        <img
                          src={getFullImageUrl(photo)}
                          alt={name}
                          className="w-full h-full object-cover"
                          onError={e => {
                            (e.target as HTMLImageElement).src =
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=d4af37&color=000&bold=true`;
                          }}
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-black text-xs font-black"
                          style={{ backgroundColor: '#d4af37' }}
                        >
                          {name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    {/* ── Per-room unread red dot ── */}
                    {isUnread && (
                      <span
                        className="absolute -top-0.5 -right-0.5 block h-3 w-3 rounded-full bg-red-500 ring-2 ring-[#1f2937] animate-pulse"
                        aria-label="Unread message"
                      />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className={`flex items-center justify-between gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <span
                        className={`text-sm truncate ${isUnread ? 'font-black text-white' : 'font-bold text-gray-200'}`}
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {name}
                      </span>
                      <span className={`text-[10px] whitespace-nowrap flex-shrink-0 ${isUnread ? 'text-red-400 font-bold' : 'text-gray-500'}`}>
                        {(() => {
                          const anyRoom = room as any;
                          const latestMsgInDropdown = anyRoom.messages && anyRoom.messages.length > 0 
                            ? anyRoom.messages[anyRoom.messages.length - 1] 
                            : null;
                          const dropdownDisplayDate = latestMsgInDropdown 
                            ? formatTime(latestMsgInDropdown.createdAt || latestMsgInDropdown.sentAt) 
                            : (room.lastMessageTime ? formatTime(room.lastMessageTime) : (room.createdAt ? formatTime(room.createdAt) : ''));
                          return dropdownDisplayDate;
                        })()}
                      </span>
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${isUnread ? 'text-gray-300 font-medium' : 'text-gray-400'}`}
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {snippet}
                    </p>
                  </div>

                  {/* Unread label badge (right/left edge) */}
                  {isUnread && (
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-red-500" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Footer: "عرض كل المحادثات" ── */}
      <div className="border-t border-white/5 px-4 py-3">
        <Link
          to="/chat"
          onClick={onClose}
          className={`
            flex items-center justify-center gap-1.5 w-full
            text-[#d4af37] hover:text-white
            text-xs font-black tracking-wide
            py-2 px-4 rounded-xl
            bg-[#d4af37]/5 hover:bg-[#d4af37]/15
            border border-[#d4af37]/10 hover:border-[#d4af37]/30
            transition-all duration-150 active:scale-95
          `}
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {isRTL ? (
            <>
              <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
              عرض كل المحادثات
            </>
          ) : (
            <>
              View all chats
              <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
            </>
          )}
        </Link>
      </div>
    </div>
  );
}
