"use client";

import { useState, useRef, useEffect } from "react";
import { cn, formatDate } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { Reply, Copy, Forward, Trash2, Pencil, Smile, MoreHorizontal, Play, Pause } from "lucide-react";
import type { Message } from "./ChatWindow";
import { motion, useMotionValue, useTransform, PanInfo, AnimatePresence } from "framer-motion";

interface MessageBubbleProps {
    message: Message;
    onReply: (message: Message) => void;
    getReplyName: (senderId: string) => string;
    onReplyClick?: (messageId: string) => void;
    onImageClick?: (src: string) => void;
    senderName?: string;
    onDelete?: (messageId: string) => void;
    onEdit?: (message: Message) => void;
    onForward?: (message: Message) => void;
    onReact?: (messageId: string, emoji: string) => void;
    isFirstInGroup?: boolean; // Resolves the TypeScript Error
    isLastInGroup?: boolean;  // Resolves the TypeScript Error
}

const QUICK_REACTIONS = ["❤️", "😂", "😮", "😢", "🙏", "👍"];

function AudioPlayer({ src, isMe }: { src: string, isMe: boolean }) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const handleTimeUpdate = () => {
            if (audio.duration) {
                setProgress((audio.currentTime / audio.duration) * 100);
            }
        };

        const handleEnded = () => {
            setIsPlaying(false);
            setProgress(100);
        };

        audio.addEventListener("timeupdate", handleTimeUpdate);
        audio.addEventListener("ended", handleEnded);
        return () => {
            audio.removeEventListener("timeupdate", handleTimeUpdate);
            audio.removeEventListener("ended", handleEnded);
        };
    }, []);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    return (
        <div className="flex items-center gap-3 w-full pr-2 mb-2">
            <audio ref={audioRef} src={src} className="hidden" />
            <button
                onClick={togglePlay}
                className={cn(
                    "w-10 h-10 flex items-center justify-center rounded-full transition-colors",
                    isMe ? "bg-white/20 text-white hover:bg-white/30" : "bg-[#3ae8ba]/20 text-[#3ae8ba] hover:bg-[#3ae8ba]/30"
                )}
            >
                {isPlaying ? <Pause size={20} className="fill-current" /> : <Play size={20} className="fill-current ml-0.5" />}
            </button>
            <div className="flex-1">
                <div className="h-1.5 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
                    <div
                        className={cn(
                            "h-full transition-all duration-100",
                            isMe ? "bg-white" : "bg-[#3ae8ba]"
                        )}
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>
            <div className="relative">
                <div className="w-10 h-10 rounded-full bg-black/20 flex items-center justify-center border border-white/10 shadow-inner">
                    <span className="text-xl">🎤</span>
                </div>
            </div>
        </div>
    );
}

export default function MessageBubble({
    message,
    onReply,
    getReplyName,
    onReplyClick,
    onImageClick,
    senderName,
    onDelete,
    onEdit,
    onForward,
    onReact,
    isFirstInGroup = true,
    isLastInGroup = true,
}: MessageBubbleProps) {
    const { user } = useAuth();
    const isMe = message.senderId === user?.uid;
    const [showMenu, setShowMenu] = useState(false);
    const [showReactions, setShowReactions] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const longPressTimer = useRef<NodeJS.Timeout | null>(null);

    const x = useMotionValue(0);
    const opacity = useTransform(x, [0, 50], [0, 1]);
    const scale = useTransform(x, [0, 50], [0.5, 1]);

    const handleDragEnd = (event: any, info: PanInfo) => {
        if (info.offset.x > 50) {
            onReply(message);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowMenu(false);
                setShowReactions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleTouchStart = () => {
        longPressTimer.current = setTimeout(() => {
            setShowMenu(true);
        }, 500);
    };

    const handleTouchEnd = () => {
        if (longPressTimer.current) {
            clearTimeout(longPressTimer.current);
        }
    };

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        setShowMenu(true);
    };

    const handleCopy = async () => {
        if (message.text) {
            await navigator.clipboard.writeText(message.text);
        }
        setShowMenu(false);
    };

    const handleReaction = (emoji: string) => {
        onReact?.(message.id, emoji);
        setShowReactions(false);
        setShowMenu(false);
    };

    const hasReactions = message.reactions && Object.keys(message.reactions).length > 0;
    
    // Smart Grouping Margins: Tightly pack messages in a cluster!
    const marginBottom = hasReactions ? "mb-6" : (isLastInGroup ? "mb-3" : "mb-[2px]");

    return (
        <div id={`message-${message.id}`} className={cn("relative w-full group", marginBottom, showMenu ? "z-50" : "z-10")}>
            
            {/* Focus Mode Overlay: Dims the chat when menu opens */}
            <AnimatePresence>
                {showMenu && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-40 cursor-default"
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowMenu(false);
                            setShowReactions(false);
                        }}
                    />
                )}
            </AnimatePresence>

            <motion.div
                style={{ opacity, scale, x: -30 }}
                className="absolute left-0 top-1/2 -translate-y-1/2 text-white/50 z-0"
            >
                <div className="bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10 shadow-lg">
                    <Reply size={20} />
                </div>
            </motion.div>

            <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0, right: 0.5 }}
                onDragEnd={handleDragEnd}
                style={{ x }}
                className={cn(
                    "flex w-full relative z-50",
                    isMe ? "justify-end" : "justify-start"
                )}
            >
                {isMe && (
                    <button
                        onClick={() => onReply(message)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity self-center mr-2 p-1.5 rounded-full hover:bg-white/10"
                        title="Reply"
                    >
                        <Reply size={16} className="text-white/60" />
                    </button>
                )}

                <div
                    ref={menuRef}
                    onContextMenu={handleContextMenu}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    onTouchCancel={handleTouchEnd}
                    className={cn(
                        "max-w-[85%] sm:max-w-[75%] lg:max-w-[65%] w-fit px-3.5 py-2 relative transition-all select-none backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.2)] border",
                        isMe
                            ? cn("bg-gradient-to-br from-[#3ae8ba]/20 to-[#25d366]/10 border-[#3ae8ba]/30 text-white rounded-2xl", isFirstInGroup && "rounded-tr-sm")
                            : cn("bg-white/10 border-white/10 text-white rounded-2xl", isFirstInGroup && "rounded-tl-sm")
                    )}
                >
                    {/* Reactions Display */}
                    {hasReactions && (
                        <div className={cn(
                            "absolute -bottom-4 flex gap-1 bg-black/60 backdrop-blur-xl rounded-full px-2.5 py-1 border border-white/10 shadow-lg z-20",
                            isMe ? "right-2" : "left-2"
                        )}>
                            {Object.entries(message.reactions!).slice(0, 3).map(([emoji, users]) => (
                                <span key={emoji} className="text-xs drop-shadow-md">{emoji}</span>
                            ))}
                            {Object.keys(message.reactions!).length > 3 && (
                                <span className="text-[10px] font-bold text-white/70 ml-0.5">+{Object.keys(message.reactions!).length - 3}</span>
                            )}
                        </div>
                    )}

                    {/* Context Menu */}
                    <AnimatePresence>
                        {showMenu && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8, y: -10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.8, y: -10 }}
                                transition={{ duration: 0.15 }}
                                className={cn(
                                    "absolute z-50 bg-black/70 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden min-w-[200px]",
                                    isMe ? "right-0 bottom-full mb-2" : "left-0 bottom-full mb-2"
                                )}
                            >
                                <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 bg-white/5">
                                    {QUICK_REACTIONS.map((emoji) => (
                                        <button
                                            key={emoji}
                                            onClick={() => handleReaction(emoji)}
                                            className="text-xl hover:scale-125 transition-transform p-1 hover:bg-white/10 rounded-full"
                                        >
                                            {emoji}
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => setShowReactions(!showReactions)}
                                        className="p-1 hover:bg-white/10 rounded-full text-white/70 ml-1"
                                    >
                                        <MoreHorizontal size={18} />
                                    </button>
                                </div>

                                <div className="py-1">
                                    <button
                                        onClick={() => { onReply(message); setShowMenu(false); }}
                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                                    >
                                        <Reply size={16} className="text-white/60" />
                                        Reply
                                    </button>

                                    {message.text && (
                                        <button
                                            onClick={handleCopy}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                                        >
                                            <Copy size={16} className="text-white/60" />
                                            Copy
                                        </button>
                                    )}

                                    <button
                                        onClick={() => { onForward?.(message); setShowMenu(false); }}
                                        className="w-full flex items-center gap-3 px-4 py-2.5 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                                    >
                                        <Forward size={16} className="text-white/60" />
                                        Forward
                                    </button>

                                    {isMe && message.text && (
                                        <button
                                            onClick={() => { onEdit?.(message); setShowMenu(false); }}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                                        >
                                            <Pencil size={16} className="text-white/60" />
                                            Edit
                                        </button>
                                    )}

                                    {isMe && (
                                        <button
                                            onClick={() => { onDelete?.(message.id); setShowMenu(false); }}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-red-400 hover:bg-red-500/10 transition-colors text-sm font-bold"
                                        >
                                            <Trash2 size={16} />
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {senderName && !isMe && isFirstInGroup && (
                        <p className="text-xs font-bold text-[#3ae8ba] mb-1 drop-shadow-sm">
                            {senderName}
                        </p>
                    )}

                    {/* Reply Preview Card */}
                    {message.replyTo && (
                        <div
                            onClick={() => onReplyClick && message.replyTo && onReplyClick(message.replyTo.id)}
                            className={cn(
                                "mb-2 px-3 py-2 rounded-lg text-sm border-l-4 cursor-pointer hover:opacity-90 transition-opacity backdrop-blur-sm shadow-inner",
                                isMe
                                    ? "bg-black/20 border-l-white"
                                    : "bg-black/30 border-l-[#3ae8ba]"
                            )}
                        >
                            <p className={cn(
                                "font-bold text-xs tracking-wide",
                                message.replyTo.senderId === user?.uid ? "text-white" : "text-[#3ae8ba]"
                            )}>
                                {getReplyName(message.replyTo.senderId)}
                            </p>
                            <p className="text-white/80 truncate text-xs mt-1">
                                {message.replyTo.text}
                            </p>
                        </div>
                    )}

                    {/* Image Render */}
                    {message.image && (
                        <div className="mb-2 -mx-1 mt-1">
                            <img
                                src={message.image}
                                alt="Sent image"
                                className="max-w-full max-h-72 rounded-xl object-cover cursor-pointer hover:opacity-95 transition-opacity shadow-md border border-white/10"
                                onClick={() => onImageClick && onImageClick(message.image!)}
                            />
                        </div>
                    )}

                    {/* Audio Render */}
                    {message.audio && (
                        <AudioPlayer src={message.audio} isMe={isMe} />
                    )}

                    <div className="relative text-[15px] leading-relaxed text-white whitespace-pre-wrap break-words drop-shadow-sm">
                        {message.text}
                        {message.edited && <span className="text-[10px] text-white/50 italic ml-2 font-medium">edited</span>}

                        <span className="inline-block w-[75px] opacity-0 pointer-events-none align-middle h-0">&nbsp;</span>

                        {/* Timestamp & Fixed Read Receipt */}
                        <span className="float-right mt-1.5 -ml-[75px] flex items-center justify-end gap-1.5 select-none">
                            <span className="text-[11px] text-white/60 font-medium min-w-fit tracking-wide drop-shadow-md">
                                {message.timestamp ? formatDate(new Date(message.timestamp)) : "..."}
                            </span>
                            {isMe && isLastInGroup &&(
                                <span className={cn(
                                    "flex-shrink-0 flex items-center justify-center", 
                                    message.read ? "text-[#3ae8ba]" : "text-white/50"
                                )}>
                                    <svg viewBox="0 0 16 11" className="w-[16px] h-[11px] fill-current flex-shrink-0 drop-shadow-sm">
                                        <path d="M11.5153 0.270923C11.1611 -0.089856 10.5878 -0.0905476 10.2343 0.269434L4.85694 5.75961L2.8312 3.75058C2.4727 3.39501 1.89436 3.3986 1.54041 3.75861C1.1895 4.11553 1.19232 4.69083 1.54668 5.04416L4.22558 7.71537C4.40263 7.8919 4.63935 7.98502 4.8817 7.98144C5.12285 7.9778 5.35336 7.8778 5.52554 7.702L11.5033 1.56475C11.8543 1.20443 11.8573 0.628929 11.5153 0.270923Z" />
                                        <path d="M14.9095 0.270923C14.5553 -0.089856 13.982 -0.0905476 13.6285 0.269434L13.1165 0.792443C12.7816 1.13452 12.7661 1.68114 13.0822 2.04169C13.0822 2.04169 13.0826 2.04213 13.083 2.04257C13.083 2.04257 14.8058 4.02029 14.8058 4.02029C15.0116 4.25656 15.0116 4.60948 14.8058 4.84575L9.62319 10.7963C9.29654 11.1714 8.71887 11.1983 8.36034 10.8562L7.69708 10.2234C7.69578 10.2222 7.69449 10.2209 7.6932 10.2197C7.30606 9.85025 7.28854 9.23232 7.65349 8.8407L8.71186 7.62551C8.71186 7.62551 6.84055 5.7562 6.84055 5.7562L7.50294 5.08013C7.50294 5.08013 9.40776 6.97985 9.40776 6.97985C9.40776 6.97985 14.8975 1.56475 14.8975 1.56475C15.2486 1.20443 15.2515 0.628929 14.9095 0.270923Z" />
                                    </svg>
                                </span>
                            )}
                        </span>
                    </div>
                </div>

                {!isMe && (
                    <button
                        onClick={() => onReply(message)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity self-center ml-2 p-1.5 rounded-full hover:bg-white/10"
                        title="Reply"
                    >
                        <Reply size={16} className="text-white/60" />
                    </button>
                )}
            </motion.div>
        </div>
    );
}