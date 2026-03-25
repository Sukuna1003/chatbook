"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { ref, onValue, push, set, update, remove, query, limitToLast } from "firebase/database";
import { rtdb } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useCall } from "@/context/CallContext";
import MessageBubble from "./MessageBubble";
import { Image as ImageIcon, Send, ArrowLeft, X, Reply, Smile, MoreVertical, Video, Phone, Mic } from "lucide-react";
import VoiceRecorder from "./VoiceRecorder";
import EmojiPicker, { EmojiClickData, Theme } from "emoji-picker-react";
import PinModal from "@/components/UI/PinModal";
import MediaGallery from "./MediaGallery";
import ImageModal from "@/components/UI/ImageModal";
import WallpaperModal from "./WallpaperModal";
import ProfileModal from "@/components/UI/ProfileModal";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { sendPushNotification } from "@/lib/sendNotification";

interface UserData {
    uid: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    username?: string;
    lastSeen?: number;
    isGroup?: boolean;
    participants?: Record<string, boolean>;
}

interface ChatWindowProps {
    selectedUser: UserData;
    onBack: () => void;
}

export interface Message {
    id: string;
    senderId: string;
    receiverId: string;
    text: string;
    image?: string | null;
    audio?: string;
    type?: 'text' | 'image' | 'audio';
    timestamp: number;
    read: boolean;
    edited?: boolean;
    reactions?: Record<string, string[]>;
    replyTo?: {
        id: string;
        text: string;
        senderId: string;
    } | null;
}

export default function ChatWindow({ selectedUser, onBack }: ChatWindowProps) {
    const { user } = useAuth();
    const { startCall } = useCall();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [image, setImage] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [sending, setSending] = useState(false);
    const [replyingTo, setReplyingTo] = useState<Message | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [isOtherTyping, setIsOtherTyping] = useState(false);
    const [chatSettings, setChatSettings] = useState<{ lastClearedTimestamp?: number } | null>(null);
    const [showMenu, setShowMenu] = useState(false);
    const [showPinModal, setShowPinModal] = useState(false);
    const [showMediaGallery, setShowMediaGallery] = useState(false);
    const [showWallpaperModal, setShowWallpaperModal] = useState(false);
    const [wallpaper, setWallpaper] = useState<string>("");
    const [viewingImage, setViewingImage] = useState<string | null>(null);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [editingMessage, setEditingMessage] = useState<Message | null>(null);
    const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
    const [messageLimit, setMessageLimit] = useState(50);
    const [loadingMore, setLoadingMore] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const scrollPosRef = useRef<number>(0);
    const scrollHeightRef = useRef<number>(0);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const chatId =
        user && selectedUser
            ? [user.uid, selectedUser.uid].sort().join("_")
            : null;

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowMenu(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!chatId || !user) return;

        const messagesRef = query(ref(rtdb, `chats/${chatId}/messages`), limitToLast(messageLimit));

        const unsubscribe = onValue(messagesRef, (snapshot) => {
            const msgs: Message[] = [];
            if (snapshot.exists()) {
                const data = snapshot.val();
                Object.keys(data).forEach((key) => {
                    msgs.push({ id: key, ...data[key] });
                });
                msgs.sort((a, b) => a.timestamp - b.timestamp);

                msgs.forEach((msg) => {
                    if (msg.receiverId === user.uid && !msg.read) {
                        update(ref(rtdb, `chats/${chatId}/messages/${msg.id}`), { read: true });
                    }
                });
            }
            setMessages(msgs);
            setLoadingMore(false);
        });

        return () => unsubscribe();
    }, [chatId, user, messageLimit]);

    useEffect(() => {
        if (!loadingMore) return;

        const container = document.getElementById("messages-container");
        if (container && scrollHeightRef.current) {
            const newScrollHeight = container.scrollHeight;
            const diff = newScrollHeight - scrollHeightRef.current;
            container.scrollTop = diff;
        }
    }, [messages]);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight } = e.currentTarget;

        if (scrollTop < 50 && !loadingMore && messages.length >= messageLimit) {
            setLoadingMore(true);
            scrollHeightRef.current = scrollHeight;
            setMessageLimit(prev => prev + 50);
        }
    };

    useEffect(() => {
        if (!chatId || !user) return;
        const settingsRef = ref(rtdb, `users/${user.uid}/chatSettings/${chatId}`);
        const unsubscribe = onValue(settingsRef, (snapshot) => {
            setChatSettings(snapshot.val());
        });
        return () => unsubscribe();
    }, [chatId, user]);

    useEffect(() => {
        if (!user) return;
        const wallpaperRef = ref(rtdb, `users/${user.uid}/settings/wallpaper`);
        const unsubscribe = onValue(wallpaperRef, (snapshot) => {
            if (snapshot.exists()) {
                setWallpaper(snapshot.val());
            } else {
                setWallpaper("");
            }
        });
        return () => unsubscribe();
    }, [user]);

    const handleClearChat = async () => {
        if (!user || !chatId) return;
        try {
            await update(ref(rtdb, `users/${user.uid}/chatSettings/${chatId}`), {
                lastClearedTimestamp: Date.now()
            });
            setShowMenu(false);
        } catch (error) {
            console.error("Error clearing chat:", error);
        }
    };

    const handleRetrieveChat = () => {
        setShowMenu(false);
        setShowPinModal(true);
    };

    const onPinSuccess = async () => {
        if (!user || !chatId) return;
        try {
            await remove(ref(rtdb, `users/${user.uid}/chatSettings/${chatId}/lastClearedTimestamp`));
            setShowPinModal(false);
        } catch (error) {
            console.error("Error retrieving chat:", error);
        }
    };

    const handleWallpaperSelect = async (url: string) => {
        if (!user) return;
        setWallpaper(url);
        try {
            await set(ref(rtdb, `users/${user.uid}/settings/wallpaper`), url);
        } catch (error) {
            console.error("Error setting wallpaper:", error);
        }
    };

    const visibleMessages = messages.filter(msg => {
        if (!chatSettings?.lastClearedTimestamp) return true;
        return msg.timestamp > chatSettings.lastClearedTimestamp;
    });

    useEffect(() => {
        if (!chatId || !user) return;

        const typingRef = ref(rtdb, `chats/${chatId}/typing/${selectedUser.uid}`);
        const unsubscribe = onValue(typingRef, (snapshot) => {
            if (snapshot.exists()) {
                setIsOtherTyping(true);
            } else {
                setIsOtherTyping(false);
            }
        });

        return () => unsubscribe();
    }, [chatId, selectedUser.uid, user]);

    useEffect(() => {
        return () => {
            if (chatId && user) {
                remove(ref(rtdb, `chats/${chatId}/typing/${user.uid}`));
            }
        };
    }, [chatId, user]);

    // FIX: Instant scroll without timeouts
    const scrollToBottom = (smooth = false) => {
        const container = document.getElementById("messages-container");
        if (container) {
            if (smooth) {
                container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
            } else {
                // Instantly snap to bottom
                container.scrollTop = container.scrollHeight;
            }
        }
    };

    const scrollToMessage = (messageId: string) => {
        const element = document.getElementById(`message-${messageId}`);
        if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            element.classList.add("message-highlight");
            setTimeout(() => {
                element.classList.remove("message-highlight");
            }, 1000);
        }
    };

    // FIX: Snap instantly on load, no timeouts causing visual jumps
    useEffect(() => {
        if (!loadingMore) {
            scrollToBottom(false); // Snap instantly
            
            // Backup snap just in case heavy images finish rendering a split second later
            const timeoutId = setTimeout(() => scrollToBottom(false), 150);
            return () => clearTimeout(timeoutId);
        }
    }, [messages, loadingMore]);

    useEffect(() => {
        if (window.visualViewport) {
            const handleResize = () => {
                if (!loadingMore) scrollToBottom(false);
            };
            window.visualViewport.addEventListener('resize', handleResize);
            return () => window.visualViewport?.removeEventListener('resize', handleResize);
        }
    }, []);

    const updateTypingStatus = useCallback((isTyping: boolean) => {
        if (!chatId || !user) return;
        const typingRef = ref(rtdb, `chats/${chatId}/typing/${user.uid}`);
        if (isTyping) {
            set(typingRef, {
                isTyping: true,
                timestamp: Date.now(),
            });
        } else {
            remove(typingRef);
        }
    }, [chatId, user]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);
        updateTypingStatus(true);

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            updateTypingStatus(false);
        }, 2000);
    };

    const handleReply = (message: Message) => {
        setReplyingTo(message);
        inputRef.current?.focus();
    };

    const cancelReply = () => {
        setReplyingTo(null);
    };

    const handleEmojiClick = (emojiData: EmojiClickData) => {
        setNewMessage((prev) => prev + emojiData.emoji);
        inputRef.current?.focus();
        updateTypingStatus(true);

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => {
            updateTypingStatus(false);
        }, 2000);
    };

    const toggleEmojiPicker = () => {
        setShowEmojiPicker((prev) => !prev);
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSelectedFile(file);
            const reader = new FileReader();

            reader.onload = (event) => {
                const img = new window.Image();
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    let width = img.width;
                    let height = img.height;

                    const MAX_WIDTH = 800;
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    ctx?.drawImage(img, 0, 0, width, height);

                    const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
                    setImage(dataUrl);
                };
                img.src = event.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
    };

    const handleVoiceSend = async (audioBlob: Blob) => {
        setIsRecording(false);
        try {
            const formData = new FormData();
            formData.append('file', audioBlob);

            const upRes = await fetch('/api/upload/voice', {
                method: 'POST',
                body: formData
            });

            if (!upRes.ok) throw new Error('Upload failed');
            const { url } = await upRes.json();

            const newMessageRef = push(ref(rtdb, `chats/${chatId}/messages`));
            const messageData: Message = {
                id: newMessageRef.key!,
                audio: url,
                senderId: user!.uid,
                receiverId: selectedUser.uid,
                timestamp: Date.now(),
                read: false,
                type: 'audio',
                text: 'Voice Message'
            };
            await set(newMessageRef, messageData);

            if (!isOtherTyping) {
                await sendPushNotification({
                    receiverId: selectedUser.uid,
                    senderName: user?.displayName || 'User',
                    messageText: `🎤 Voice Message`,
                    chatId: chatId!,
                    senderId: user!.uid
                });
            }

        } catch (err) {
            console.error(err);
            alert("Failed to send voice message");
        }
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();

        if (editingMessage) {
            await handleSaveEdit();
            return;
        }

        const msgText = newMessage;
        const msgImage = image;
        const fileToUpload = selectedFile;
        const currentReply = replyingTo;

        if ((!msgText.trim() && !msgImage) || !user || !chatId) return;

        setNewMessage("");
        setImage(null);
        setSelectedFile(null);
        setReplyingTo(null);
        setShowEmojiPicker(false);
        updateTypingStatus(false);

        setTimeout(() => inputRef.current?.focus(), 10);

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        try {
            let imageUrl = null;
            if (msgImage) {
                if (fileToUpload) {
                    try {
                        const secureUrl = await uploadToCloudinary(fileToUpload);
                        imageUrl = secureUrl;
                    } catch (err) {
                        console.error("Cloudinary upload failed", err);
                        imageUrl = msgImage;
                    }
                } else {
                    imageUrl = msgImage;
                }
            }

            await set(ref(rtdb, `chats/${chatId}/metadata`), {
                participants: [user.uid, selectedUser.uid],
                lastMessage: msgText || (imageUrl ? "📷 Image" : ""),
                lastMessageTimestamp: Date.now(),
            });

            const messageData: any = {
                senderId: user.uid,
                receiverId: selectedUser.uid,
                text: msgText,
                image: imageUrl || null,
                timestamp: Date.now(),
                read: false,
            };

            if (currentReply) {
                messageData.replyTo = {
                    id: currentReply.id,
                    text: currentReply.text || (currentReply.image ? "📷 Image" : ""),
                    senderId: currentReply.senderId,
                };
            }

            const messagesRef = ref(rtdb, `chats/${chatId}/messages`);
            await push(messagesRef, messageData);

            sendPushNotification({
                receiverId: selectedUser.uid,
                senderName: user.displayName || "Someone",
                messageText: msgText || (imageUrl ? "📷 Image" : ""),
                chatId,
                senderId: user.uid,
            });

            try {
                const updates: any = {};
                updates[`users/${user.uid}/chats/${selectedUser.uid}`] = true;
                updates[`users/${selectedUser.uid}/chats/${user.uid}`] = true;
                await update(ref(rtdb), updates);
            } catch (err) {
                console.error("Error updating active chats:", err);
            }

        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    const getReplyPreviewName = (senderId: string) => {
        if (senderId === user?.uid) return "You";
        return selectedUser.displayName || "User";
    };

    const handleDeleteMessage = async (messageId: string) => {
        if (!chatId) return;
        try {
            await remove(ref(rtdb, `chats/${chatId}/messages/${messageId}`));
        } catch (error) {
            console.error("Error deleting message:", error);
        }
    };

    const handleEditMessage = (message: Message) => {
        setEditingMessage(message);
        setNewMessage(message.text);
        inputRef.current?.focus();
    };

    const handleSaveEdit = async () => {
        if (!editingMessage || !chatId || !newMessage.trim()) return;
        try {
            await update(ref(rtdb, `chats/${chatId}/messages/${editingMessage.id}`), {
                text: newMessage,
                edited: true
            });
            setEditingMessage(null);
            setNewMessage("");
        } catch (error) {
            console.error("Error editing message:", error);
        }
    };

    const handleCancelEdit = () => {
        setEditingMessage(null);
        setNewMessage("");
    };

    const handleReactToMessage = async (messageId: string, emoji: string) => {
        if (!chatId || !user) return;
        try {
            const reactionRef = ref(rtdb, `chats/${chatId}/messages/${messageId}/reactions/${emoji}`);
            const msg = messages.find(m => m.id === messageId);
            const existingReactions = msg?.reactions?.[emoji] || [];

            if (existingReactions.includes(user.uid)) {
                const newReactions = existingReactions.filter(uid => uid !== user.uid);
                if (newReactions.length === 0) {
                    await remove(reactionRef);
                } else {
                    await set(reactionRef, newReactions);
                }
            } else {
                await set(reactionRef, [...existingReactions, user.uid]);
            }
        } catch (error) {
            console.error("Error reacting to message:", error);
        }
    };

    const handleForwardMessage = (message: Message) => {
        setForwardingMessage(message);
        alert("Forward feature coming soon!");
    };

    useEffect(() => {
        if (window.innerWidth < 640) {
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.width = '100%';
            document.body.style.height = '100%';
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.height = '';
        };
    }, []);

    return (
        <div className="fixed inset-0 z-40 sm:z-auto sm:static sm:inset-auto flex flex-col bg-transparent h-[100dvh] sm:h-full w-full overflow-hidden supports-[height:100dvh]:h-[100dvh]">
            
            {/* Glass Header */}
            <header className="flex-shrink-0 flex items-center gap-2 bg-white/5 backdrop-blur-xl px-2 py-2 sm:px-6 sm:py-4 z-50 border-b border-white/10 shadow-sm transition-all" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
                <button
                    onClick={onBack}
                    className="sm:hidden text-white/80 p-1.5 active:bg-white/10 rounded-full transition-colors flex-shrink-0"
                >
                    <ArrowLeft size={22} />
                </button>
                <div
                    className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-black/20 border border-white/20 overflow-hidden flex-shrink-0 cursor-pointer hover:scale-105 transition-transform shadow-md"
                    onClick={() => setShowProfileModal(true)}
                >
                    {selectedUser.photoURL ? (
                        <img src={selectedUser.photoURL} alt={selectedUser.displayName} className="h-full w-full object-cover" />
                    ) : (
                        <span className="font-medium text-white/70 text-lg">{selectedUser.displayName?.[0]?.toUpperCase()}</span>
                    )}
                </div>
                <div
                    className="flex-1 min-w-0 cursor-pointer ml-2"
                    onClick={() => setShowProfileModal(true)}
                >
                    <h3 className="font-semibold text-white text-lg tracking-wide truncate drop-shadow-sm">{selectedUser.displayName}</h3>
                    {isOtherTyping ? (
                        <p className="text-sm text-[#3ae8ba] font-medium animate-pulse">
                            typing...
                        </p>
                    ) : selectedUser.lastSeen ? (
                        <p className="text-xs text-white/60">
                            last seen {new Date(selectedUser.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    ) : (
                        <p className="text-xs text-[#3ae8ba]/80 font-medium">online</p>
                    )}
                </div>
                
                {/* Header Actions */}
                <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
                    <button
                        onClick={() => startCall(selectedUser, 'video')}
                        className="p-2 text-white/80 hover:bg-white/10 hover:text-white rounded-full transition-all"
                        title="Video Call"
                    >
                        <Video size={22} className="sm:w-6 sm:h-6" />
                    </button>
                    <button
                        onClick={() => startCall(selectedUser, 'audio')}
                        className="p-2 text-white/80 hover:bg-white/10 hover:text-white rounded-full transition-all"
                        title="Voice Call"
                    >
                        <Phone size={20} className="sm:w-[22px] sm:h-[22px]" />
                    </button>
                </div>
                
                {/* Dropdown Menu */}
                <div className="relative flex-shrink-0 ml-1" ref={menuRef}>
                    <button
                        onClick={() => setShowMenu(!showMenu)}
                        className="p-2 text-white/80 hover:bg-white/10 hover:text-white rounded-full transition-all"
                    >
                        <MoreVertical size={22} className="sm:w-6 sm:h-6" />
                    </button>
                    {showMenu && (
                        <div className="absolute right-0 top-14 w-56 bg-black/60 backdrop-blur-2xl rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] py-2 z-50 animate-in fade-in zoom-in duration-200 origin-top-right border border-white/10">
                            <button
                                onClick={handleClearChat}
                                className="w-full text-left px-5 py-3 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                            >
                                Clear Chat
                            </button>
                            {chatSettings?.lastClearedTimestamp && (
                                <button
                                    onClick={handleRetrieveChat}
                                    className="w-full text-left px-5 py-3 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                                >
                                    Retrieve Messages
                                </button>
                            )}
                            <button
                                onClick={() => {
                                    setShowMenu(false);
                                    setShowMediaGallery(true);
                                }}
                                className="w-full text-left px-5 py-3 text-white hover:bg-white/10 transition-colors text-sm font-medium border-t border-white/10"
                            >
                                Media, Links, and Docs
                            </button>
                            <button
                                onClick={() => {
                                    setShowMenu(false);
                                    setShowWallpaperModal(true);
                                }}
                                className="w-full text-left px-5 py-3 text-white hover:bg-white/10 transition-colors text-sm font-medium"
                            >
                                Change Wallpaper
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Scrollable Message Area */}
            <div
                id="messages-container"
                onScroll={handleScroll}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 lg:px-12 smooth-scroll relative"
                style={{
                    backgroundColor: 'transparent',
                    backgroundImage: wallpaper ? `url("${wallpaper}")` : 'none',
                    backgroundSize: wallpaper ? 'cover' : 'auto',
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'center',
                }}
            >
                <div className="flex flex-col justify-end min-h-full">
                    <div className="space-y-2">
                        {visibleMessages.length === 0 && chatSettings?.lastClearedTimestamp && (
                            <div className="text-center py-6">
                                <span className="bg-black/20 backdrop-blur-md text-white/60 text-xs px-4 py-2 rounded-full border border-white/10 shadow-sm">
                                    Messages cleared. Use menu to retrieve.
                                </span>
                            </div>
                        )}
                        {visibleMessages.map((msg, index) => {
                            const msgDate = new Date(msg.timestamp);
                            const prevMsg = index > 0 ? visibleMessages[index - 1] : null;
                            const prevDate = prevMsg ? new Date(prevMsg.timestamp) : null;

                            const showDateSeparator = !prevDate ||
                                msgDate.toDateString() !== prevDate.toDateString();

                            const getDateLabel = (date: Date) => {
                                const today = new Date();
                                const yesterday = new Date(today);
                                yesterday.setDate(yesterday.getDate() - 1);

                                if (date.toDateString() === today.toDateString()) return "Today";
                                if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
                                return date.toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: msgDate.getFullYear() !== today.getFullYear() ? "numeric" : undefined
                                });
                            };

                            return (
                                <div key={msg.id}>
                                    {showDateSeparator && (
                                        <div className="flex justify-center py-3 my-2">
                                            <span className="bg-black/30 backdrop-blur-md border border-white/10 text-white/80 text-xs px-4 py-1.5 rounded-xl shadow-md uppercase tracking-widest font-medium">
                                                {getDateLabel(msgDate)}
                                            </span>
                                        </div>
                                    )}
                                    <MessageBubble
                                        message={msg}
                                        onReply={handleReply}
                                        getReplyName={getReplyPreviewName}
                                        onReplyClick={scrollToMessage}
                                        onImageClick={(src) => setViewingImage(src)}
                                        onDelete={handleDeleteMessage}
                                        onEdit={handleEditMessage}
                                        onForward={handleForwardMessage}
                                        onReact={handleReactToMessage}
                                    />
                                </div>
                            );
                        })}
                    </div>
                    <div ref={messagesEndRef} className="h-4" />
                </div>
            </div>

            {/* Reply / Edit Preview Bars */}
            {replyingTo && (
                <div className="bg-black/40 backdrop-blur-2xl border-l-4 border-[#3ae8ba] border-t border-white/10 px-5 py-3 flex items-center justify-between shadow-inner">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm text-[#3ae8ba] font-bold tracking-wide">
                            <Reply size={16} />
                            Replying to {getReplyPreviewName(replyingTo!.senderId)}
                        </div>
                        <p className="text-sm text-white/80 truncate mt-1">
                            {replyingTo.text || (replyingTo.image ? "📷 Image" : "")}
                        </p>
                    </div>
                    <button onClick={cancelReply} className="text-white/50 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors ml-4">
                        <X size={20} />
                    </button>
                </div>
            )}

            {editingMessage && (
                <div className="bg-black/40 backdrop-blur-2xl border-l-4 border-blue-400 border-t border-white/10 px-5 py-3 flex items-center justify-between shadow-inner">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm text-blue-400 font-bold tracking-wide">
                            ✏️ Editing message
                        </div>
                        <p className="text-sm text-white/80 truncate mt-1">
                            {editingMessage.text}
                        </p>
                    </div>
                    <button onClick={handleCancelEdit} className="text-white/50 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors ml-4">
                        <X size={20} />
                    </button>
                </div>
            )}

            {/* Emoji Picker */}
            {showEmojiPicker && (
                <div ref={emojiPickerRef} className="absolute bottom-24 left-4 z-50 shadow-2xl rounded-2xl overflow-hidden border border-white/10">
                    <EmojiPicker
                        onEmojiClick={handleEmojiClick}
                        theme={Theme.DARK}
                        width={320}
                        height={350}
                        searchPlaceholder="Search emoji..."
                        previewConfig={{ showPreview: false }}
                    />
                </div>
            )}

            {/* Floating Glass Input Area */}
            <div className="flex-shrink-0 bg-black/20 backdrop-blur-2xl border-t border-white/10 px-2 py-3 sm:px-6 sm:py-4 transition-all" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
                {image && (
                    <div className="mb-3 relative inline-block ml-4">
                        <img src={image || undefined} alt="Preview" className="h-20 rounded-xl border-2 border-white/20 shadow-lg object-cover" />
                        <button
                            onClick={() => { setImage(null); setSelectedFile(null); }}
                            className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold shadow-xl transition-colors"
                        >
                            ✕
                        </button>
                    </div>
                )}

                <form onSubmit={handleSend} className="flex items-center gap-2 sm:gap-4 max-w-5xl mx-auto">
                    <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleImageSelect}
                    />

                    {!isRecording && (
                        <>
                            <button
                                type="button"
                                onClick={toggleEmojiPicker}
                                className={`p-2 sm:p-3 rounded-full transition-colors flex-shrink-0 hover:bg-white/10 ${showEmojiPicker ? 'text-[#3ae8ba] bg-white/5' : 'text-white/70'}`}
                            >
                                <Smile size={26} />
                            </button>

                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="p-2 sm:p-3 text-white/70 rounded-full transition-colors flex-shrink-0 hover:bg-white/10 -ml-2 sm:-ml-1"
                            >
                                <ImageIcon size={26} />
                            </button>

                            <div className="flex-1 flex items-center bg-white/5 backdrop-blur-md rounded-full px-4 py-2 sm:py-3 border border-white/10 focus-within:border-[#3ae8ba]/50 focus-within:bg-white/10 transition-all shadow-inner">
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={newMessage}
                                    onChange={handleInputChange}
                                    placeholder={editingMessage ? "Edit message..." : replyingTo ? "Reply..." : "Type a message..."}
                                    className="flex-1 min-w-0 bg-transparent text-white placeholder-white/40 text-[15px] sm:text-base focus:outline-none"
                                />
                            </div>
                        </>
                    )}

                    {isRecording && (
                        <VoiceRecorder
                            onSend={handleVoiceSend}
                            onCancel={() => setIsRecording(false)}
                        />
                    )}

                    {!isRecording && (
                        <button
                            type={newMessage.trim() || image ? "submit" : "button"}
                            onClick={(e) => {
                                if (!newMessage.trim() && !image) {
                                    e.preventDefault();
                                    setIsRecording(true);
                                }
                            }}
                            className={`p-3 sm:p-4 rounded-full flex-shrink-0 flex items-center justify-center transition-all shadow-md
                                ${(newMessage.trim() || image) ? 'bg-[#3ae8ba] text-black hover:bg-[#2bc9a1] hover:shadow-[0_0_15px_rgba(58,232,186,0.5)] hover:scale-105' : 'bg-white/10 text-white/70 hover:bg-white/20'}`}
                        >
                            {(newMessage.trim() || image) ? <Send size={22} className="ml-1" /> : <Mic size={22} />}
                        </button>
                    )}
                </form>
            </div>

            <PinModal
                isOpen={showPinModal}
                onClose={() => setShowPinModal(false)}
                onSuccess={onPinSuccess}
                title="Retrieve Hidden Messages"
            />
            <MediaGallery
                isOpen={showMediaGallery}
                onClose={() => setShowMediaGallery(false)}
                messages={messages}
                onImageClick={(src) => setViewingImage(src)}
            />
            <ImageModal
                src={viewingImage}
                onClose={() => setViewingImage(null)}
            />
            <WallpaperModal
                isOpen={showWallpaperModal}
                onClose={() => setShowWallpaperModal(false)}
                onSelect={handleWallpaperSelect}
                currentWallpaper={wallpaper}
            />
            <ProfileModal
                isOpen={showProfileModal}
                onClose={() => setShowProfileModal(false)}
                user={selectedUser}
            />
        </div>
    );
}