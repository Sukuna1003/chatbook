"use client";

import { useEffect, useState, useRef } from "react";
import { ref, onValue, update, get, query, limitToLast } from "firebase/database";
import { rtdb, auth, storage, db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { LogOut, User as UserIcon, RefreshCw, Search, MoreVertical, Camera, UserPlus, Users as GroupIcon, Book } from "lucide-react";
import { useRouter } from "next/navigation";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { updateProfile } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import AddContactModal from "@/components/Chat/AddContactModal";
import CreateGroupModal from "@/components/Chat/CreateGroupModal";
import SettingsModal from "@/components/Chat/SettingsModal";
import { motion } from "framer-motion";

interface UserData {
    uid: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    username?: string;
    isGroup?: boolean;
    id?: string;
    participants?: Record<string, boolean>;
    lastMessage?: string;
    lastMessageSenderId?: string;
    lastMessageTimestamp?: number;
    unreadCount?: number;
}

interface SidebarProps {
    selectedUser: UserData | null;
    onSelectUser: (user: UserData) => void;
}

export default function Sidebar({ selectedUser, onSelectUser }: SidebarProps) {
    const { user } = useAuth();
    const [users, setUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [uploading, setUploading] = useState(false);
    const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
    const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isAddContactOpen, setIsAddContactOpen] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        const contactsRef = ref(rtdb, `users/${user.uid}/contacts`);
        const chatsRef = ref(rtdb, `users/${user.uid}/chats`);
        const groupsRef = ref(rtdb, `users/${user.uid}/groups`);

        const loadProfiles = async (uids: string[]) => {
            const profiles: UserData[] = [];
            for (const uid of uids) {
                try {
                    const userSnap = await get(ref(rtdb, `users/${uid}`));
                    if (userSnap.exists()) {
                        profiles.push({
                            uid,
                            ...userSnap.val()
                        });
                    }
                } catch (e) {
                    console.error("Error fetching user profile:", uid, e);
                }
            }
            return profiles;
        };

        let mounted = true;

        const handleData = async (contactsSnap: any, chatsSnap: any, groupsSnap: any) => {
            if (!mounted) return;

            const contactIds = contactsSnap.exists() ? Object.keys(contactsSnap.val()) : [];
            const chatIds = chatsSnap.exists() ? Object.keys(chatsSnap.val()) : [];
            const groupIds = groupsSnap.exists() ? Object.keys(groupsSnap.val()) : [];

            const uniqueUserIds = Array.from(new Set([...contactIds, ...chatIds]));
            const loadedUsers = await loadProfiles(uniqueUserIds);

            const loadedGroups: UserData[] = [];
            for (const groupId of groupIds) {
                try {
                    const groupSnap = await get(ref(rtdb, `groups/${groupId}`));
                    if (groupSnap.exists()) {
                        const gData = groupSnap.val();
                        loadedGroups.push({
                            uid: groupId,
                            displayName: gData.name,
                            photoURL: gData.photoURL,
                            isGroup: true,
                            ...gData
                        });
                    }
                } catch (e) {
                    console.error("Error fetching group:", groupId, e);
                }
            }

            if (mounted) {
                setUsers([...loadedUsers, ...loadedGroups]);
                setLoading(false);
            }
        };

        const unsubContacts = onValue(contactsRef, (contactsSnap) => {
            get(chatsRef).then(chatsSnap => {
                get(groupsRef).then(groupsSnap => {
                    handleData(contactsSnap, chatsSnap, groupsSnap);
                });
            });
        });

        const unsubChats = onValue(chatsRef, (chatsSnap) => {
            get(contactsRef).then(contactsSnap => {
                get(groupsRef).then(groupsSnap => {
                    handleData(contactsSnap, chatsSnap, groupsSnap);
                });
            });
        });

        const unsubGroups = onValue(groupsRef, (groupsSnap) => {
            get(contactsRef).then(contactsSnap => {
                get(chatsRef).then(chatsSnap => {
                    handleData(contactsSnap, chatsSnap, groupsSnap);
                });
            });
        });

        return () => {
            mounted = false;
            unsubContacts();
            unsubChats();
            unsubGroups();
        };
    }, [user]);

    useEffect(() => {
        if (!user || users.length === 0) return;

        const unsubscribes: (() => void)[] = [];

        users.forEach((contact) => {
            const chatId = contact.isGroup
                ? contact.uid
                : [user.uid, contact.uid].sort().join("_");

            const messagesRef = query(ref(rtdb, `chats/${chatId}/messages`), limitToLast(50));

            const unsub = onValue(messagesRef, (snapshot) => {
                let lastMsg: any = null;
                let unreadProxy = 0;

                if (snapshot.exists()) {
                    const data = snapshot.val();
                    const messages = Object.values(data);
                    lastMsg = messages[messages.length - 1];
                    unreadProxy = messages.filter((m: any) =>
                        m.receiverId === user.uid && !m.read
                    ).length;
                }

                setUsers(prev => prev.map(u => {
                    if (u.uid === contact.uid) {
                        return {
                            ...u,
                            lastMessage: lastMsg ? (lastMsg.text || (lastMsg.image ? "📷 Image" : "")) : "",
                            lastMessageSenderId: lastMsg?.senderId,
                            lastMessageTimestamp: lastMsg?.timestamp,
                            unreadCount: unreadProxy
                        };
                    }
                    return u;
                }));
            });

            unsubscribes.push(unsub);
        });

        return () => {
            unsubscribes.forEach(u => u());
        };
    }, [users.length]);

    useEffect(() => {
        if (!user || users.length === 0) return;

        const unsubscribes: (() => void)[] = [];

        users.forEach(otherUser => {
            const chatId = otherUser.isGroup
                ? otherUser.uid
                : [user.uid, otherUser.uid].sort().join("_");

            if (otherUser.isGroup) return;

            const typingRef = ref(rtdb, `chats/${chatId}/typing/${otherUser.uid}`);
            const unsub = onValue(typingRef, (snapshot) => {
                if (snapshot.exists()) {
                    const data = snapshot.val();
                    if (data.timestamp && Date.now() - data.timestamp < 5000) {
                        setTypingUsers(prev => ({ ...prev, [otherUser.uid]: true }));
                    } else {
                        setTypingUsers(prev => ({ ...prev, [otherUser.uid]: false }));
                    }
                } else {
                    setTypingUsers(prev => ({ ...prev, [otherUser.uid]: false }));
                }
            });
            unsubscribes.push(unsub);
        });

        return () => unsubscribes.forEach(unsub => unsub());
    }, [users.length]);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && user) {
            const file = e.target.files[0];
            setUploading(true);
            try {
                const imageRef = storageRef(storage, `profile_images/${user.uid}`);
                await uploadBytes(imageRef, file);
                const downloadURL = await getDownloadURL(imageRef);
                await updateProfile(user, { photoURL: downloadURL });
                await updateDoc(doc(db, "users", user.uid), { photoURL: downloadURL });
                await update(ref(rtdb, `users/${user.uid}`), { photoURL: downloadURL });
            } catch (error) {
                console.error("Error uploading image:", error);
            } finally {
                setUploading(false);
            }
        }
    };

    const handleLogout = async () => {
        await auth.signOut();
        router.push("/login");
    };

    const sortedUsers = [...users].sort((a, b) => {
        const aTyping = typingUsers[a.uid];
        const bTyping = typingUsers[b.uid];
        if (aTyping && !bTyping) return -1;
        if (!aTyping && bTyping) return 1;

        if ((a.lastMessageTimestamp || 0) > (b.lastMessageTimestamp || 0)) return -1;
        if ((a.lastMessageTimestamp || 0) < (b.lastMessageTimestamp || 0)) return 1;

        return (a.displayName || "").localeCompare(b.displayName || "");
    });

    const filteredUsers = sortedUsers.filter((u) =>
        u.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatTime = (timestamp?: number) => {
        if (!timestamp) return "";
        const date = new Date(timestamp);
        const now = new Date();
        if (date.toDateString() === now.toDateString()) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        return date.toLocaleDateString();
    };

    const testNotification = async () => {
        if ("Notification" in window) {
            const perm = await Notification.requestPermission();
            if (perm === "granted") {
                new Notification("Test Notification", {
                    body: "This is a test notification from Sidebar!",
                    icon: "/logo.png"
                });
            } else {
                alert("Notification permission denied!");
            }
        }
    };

    // Stagger Animation Variants
    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.08 } // The delay between each contact sliding in
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, x: -20 },
        show: { 
            opacity: 1, 
            x: 0, 
            transition: { type: "spring", stiffness: 300, damping: 24 } 
        }
    };

    return (
        <div className="flex h-full w-full flex-col bg-transparent">
            
            {/* Header: Glass styling */}
            <div className="flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/10 backdrop-blur-md relative z-20">
                <div className="flex items-center space-x-3">
                    <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 border border-white/20 overflow-hidden cursor-pointer shadow-lg hover:scale-105 transition-transform">
                        {user?.photoURL ? (
                            <img src={user.photoURL} alt="Profile" className="h-full w-full object-cover" />
                        ) : (
                            <UserIcon size={24} className="text-white/70" />
                        )}
                        {uploading && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                                <RefreshCw className="animate-spin text-white" size={16} />
                            </div>
                        )}
                        {!uploading && (
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-sm"
                            >
                                <Camera className="text-white" size={20} />
                            </div>
                        )}
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                    </div>
                </div>
                
                {/* Header Action Buttons */}
                <div className="flex items-center space-x-2">
                    <button onClick={() => setIsAddContactOpen(true)} className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white transition-all" title="New Chat">
                        <UserPlus size={20} />
                    </button>
                    <button onClick={handleLogout} className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white transition-all" title="Logout">
                        <LogOut size={20} />
                    </button>
                    <div className="relative">
                        <button onClick={() => setShowMenu(!showMenu)} className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white transition-all">
                            <MoreVertical size={20} />
                        </button>
                        
                        {/* Dropdown Menu Glass */}
                        {showMenu && (
                            <div className="absolute right-0 top-10 w-48 bg-black/60 backdrop-blur-2xl border border-white/10 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] py-2 z-50 overflow-hidden">
                                <button onClick={() => { setShowMenu(false); setIsCreateGroupOpen(true); }} className="w-full text-left px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm">New Group</button>
                                <button onClick={() => { setShowMenu(false); setIsSettingsOpen(true); }} className="w-full text-left px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm">Settings</button>
                                <button onClick={() => { setShowMenu(false); testNotification(); }} className="w-full text-left px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm">Test Notification</button>
                                <button
                                    onClick={() => { setShowMenu(false); router.push("/docs"); }}
                                    className="w-full text-left px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm flex items-center gap-3"
                                >
                                    <Book size={18} /> Documentation
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Search Area */}
            <div className="px-3 py-3 bg-transparent">
                <div className="flex items-center bg-black/20 border border-white/10 rounded-xl px-4 py-2 backdrop-blur-sm shadow-inner focus-within:border-[#3ae8ba]/50 transition-colors">
                    <Search size={18} className="text-white/50 mr-4" />
                    <input type="text" placeholder="Search or start new chat" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="flex-1 bg-transparent text-white placeholder-white/50 text-sm outline-none" />
                </div>
            </div>

            {/* Contact List */}
            <div className="flex-1 overflow-y-auto">
                {loading ? (
                    // UX Upgrade 4: Shimmering Skeleton Loaders
                    <div className="px-2 py-2 w-full">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="flex items-center px-3 py-3 animate-pulse">
                                <div className="flex-shrink-0 h-12 w-12 rounded-full bg-white/10 mr-4"></div>
                                <div className="flex-1 space-y-2.5 py-1">
                                    <div className="h-3.5 bg-white/10 rounded w-1/2"></div>
                                    <div className="h-2.5 bg-white/5 rounded w-3/4"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-white/50 p-4 text-center">
                        <UserIcon size={32} className="mb-2 opacity-50" />
                        <p>{searchQuery ? "No users found" : "No contacts yet."}</p>
                    </div>
                ) : (
                    // UX Upgrade 2: Staggered Entrance Animations
                    <motion.div 
                        variants={containerVariants}
                        initial="hidden"
                        animate="show"
                    >
                        {filteredUsers.map((otherUser) => (
                            <motion.div
                                variants={itemVariants}
                                key={otherUser.uid}
                                onClick={() => onSelectUser(otherUser)}
                                className={cn(
                                    "flex cursor-pointer items-center px-4 py-3 transition-all duration-300 border-b border-white/5 hover:bg-white/5",
                                    selectedUser?.uid === otherUser.uid && "bg-white/10 backdrop-blur-md shadow-[inset_4px_0_0_0_#3ae8ba]"
                                )}
                            >
                                <div className="flex-shrink-0 flex h-12 w-12 items-center justify-center rounded-full bg-black/20 border border-white/10 overflow-hidden mr-4 shadow-sm">
                                    {otherUser.photoURL ? (
                                        <img src={otherUser.photoURL} alt={otherUser.displayName} className="h-full w-full object-cover" />
                                    ) : (
                                        <span className="text-lg font-medium text-white/70">
                                            {otherUser.isGroup ? <GroupIcon size={24} /> : (otherUser.displayName?.[0]?.toUpperCase() || "?")}
                                        </span>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-medium text-white truncate text-base drop-shadow-sm">
                                            {otherUser.displayName || "Unknown"}
                                        </h3>
                                        <span className={cn(
                                            "text-xs ml-2 flex-shrink-0 font-medium",
                                            otherUser.unreadCount ? "text-[#3ae8ba]" : "text-white/50"
                                        )}>
                                            {formatTime(otherUser.lastMessageTimestamp)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between mt-0.5">
                                        <div className="truncate flex-1 pr-2">
                                            {typingUsers[otherUser.uid] ? (
                                                <p className="text-sm text-[#3ae8ba] font-medium truncate animate-pulse">typing...</p>
                                            ) : (
                                                <p className="text-sm text-white/60 truncate">
                                                    {otherUser.lastMessageSenderId === user?.uid && <span className="text-white/40 mr-1">You:</span>}
                                                    {otherUser.lastMessage || otherUser.email}
                                                </p>
                                            )}
                                        </div>
                                        {!!otherUser.unreadCount && otherUser.unreadCount > 0 && (
                                            <div className="flex-shrink-0 bg-[#3ae8ba] text-black text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(58,232,186,0.5)]">
                                                {otherUser.unreadCount > 99 ? '99+' : otherUser.unreadCount}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </div>

            <AddContactModal isOpen={isAddContactOpen} onClose={() => setIsAddContactOpen(false)} />
            <CreateGroupModal isOpen={isCreateGroupOpen} onClose={() => setIsCreateGroupOpen(false)} />
            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        </div>
    );
}