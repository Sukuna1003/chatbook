"use client";

import { Dialog, DialogContent } from "@/components/UI/Dialog";
import { X, Users, Calendar, Clock, AtSign, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion"; 

interface UserData {
    uid: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    username?: string;
    lastSeen?: number;
    createdAt?: number;
    isGroup?: boolean;
    participants?: Record<string, boolean>;
    about?: string;
}

interface ParticipantData {
    uid: string;
    displayName?: string;
    photoURL?: string;
}

interface ProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: UserData | null;
    participants?: ParticipantData[];
}

export default function ProfileModal({ isOpen, onClose, user, participants }: ProfileModalProps) {
    if (!user) return null;

    const formatDate = (timestamp?: number) => {
        if (!timestamp) return "Unknown";
        return new Date(timestamp).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const formatTime = (timestamp?: number) => {
        if (!timestamp) return "Unknown";
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return "Just now";
        if (diffMins < 60) return `${diffMins} min ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
        if (diffDays === 1) return "Yesterday";
        return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: '2-digit', minute: '2-digit' });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            {/* CRITICAL FIX: Overriding all default rounded corners and forcing transparency on the Dialog itself */}
            <DialogContent className="sm:max-w-md bg-transparent border-none p-0 overflow-visible shadow-none !rounded-[2.5rem] sm:!rounded-[2.5rem]">
                
                {/* The Main Card: Absolute clipping with overflow-hidden to kill any rectangular bleed */}
                <div className="relative w-full rounded-[2.5rem] overflow-hidden bg-black/80 backdrop-blur-3xl shadow-[0_0_80px_rgba(0,255,163,0.2),0_20px_40px_rgba(0,0,0,0.8)] border border-white/10">
                    
                    {/* PREMIUM HIGHLIGHT: The Dynamic Border Beam (Upgraded to bright #00ffa3) */}
                    <div className="absolute inset-0 rounded-[2.5rem] overflow-hidden mask-composite z-0 pointer-events-none">
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-[-150%] bg-gradient-conic from-[#00ffa3] via-transparent to-[#00ffa3]/50 opacity-100"
                        />
                    </div>
                    
                    {/* Inner clipping mask to ensure the beam ONLY stays on the border */}
                    <div className="absolute inset-[1px] bg-gradient-to-b from-black/90 to-[#050f0c] rounded-[2.5rem] z-10 pointer-events-none" />

                    {/* The "Eclipse" Background Glow - Brighter and vastly more visible */}
                    <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[180%] h-[80%] bg-gradient-to-b from-[#00ffa3]/40 to-transparent rounded-full blur-[100px] pointer-events-none z-20" />

                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2.5 text-white/70 hover:text-white bg-black/40 hover:bg-white/20 rounded-full transition-all z-50 backdrop-blur-md border border-white/10 shadow-lg"
                    >
                        <X size={18} />
                    </button>

                    {/* Profile Header */}
                    <div className="relative z-30 pt-12 pb-6 flex flex-col items-center px-8">
                        {/* Premium Avatar Ring - Hyper-visible glow */}
                        <div className="relative p-1.5 rounded-full bg-gradient-to-br from-[#00ffa3] via-[#00ffa3]/30 to-transparent shadow-[0_0_50px_rgba(0,255,163,0.5)] mb-6">
                            <div className="h-32 w-32 rounded-full bg-black overflow-hidden flex items-center justify-center border-[3px] border-black relative shadow-inner">
                                {user.photoURL ? (
                                    <img src={user.photoURL} alt={user.displayName} className="h-full w-full object-cover" />
                                ) : user.isGroup ? (
                                    <Users size={40} className="text-[#00ffa3]/80" />
                                ) : (
                                    <span className="text-4xl font-extralight text-white tracking-widest drop-shadow-md">
                                        {user.displayName?.[0]?.toUpperCase() || "?"}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Typography Layout */}
                        <h2 className="text-3xl font-bold text-white tracking-tight drop-shadow-[0_2px_15px_rgba(0,0,0,0.8)] mb-1.5 text-center">
                            {user.displayName || "Unknown"}
                        </h2>
                        
                        {!user.isGroup && user.email && (
                            <p className="text-sm text-[#00ffa3] font-semibold tracking-wider drop-shadow-[0_0_10px_rgba(0,255,163,0.4)] opacity-100">
                                {user.email}
                            </p>
                        )}

                        {/* Online Status Badge */}
                        {!user.isGroup && (
                            <div className="mt-5 px-5 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center gap-2.5 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                                <span className={cn("w-2.5 h-2.5 rounded-full", user.lastSeen ? "bg-white/40" : "bg-[#00ffa3] shadow-[0_0_15px_#00ffa3]")} />
                                <span className={cn("text-xs font-extrabold uppercase tracking-[0.2em]", user.lastSeen ? "text-white/80" : "text-white")}>
                                    {user.lastSeen ? formatTime(user.lastSeen) : "Online Now"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Information Cards (Nested Glass) */}
                    <div className="relative z-30 px-8 pb-10 space-y-4">
                        {!user.isGroup ? (
                            <>
                                {user.about && (
                                    <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5 backdrop-blur-md hover:bg-white/[0.09] transition-all shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                                        <div className="flex items-center gap-2 mb-2.5 text-[#00ffa3]/80">
                                            <Info size={14} />
                                            <span className="text-[10px] font-extrabold uppercase tracking-[0.25em]">About</span>
                                        </div>
                                        <p className="text-sm text-white/95 leading-relaxed font-medium">{user.about}</p>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5 backdrop-blur-md hover:bg-white/[0.09] transition-all flex flex-col justify-center shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                                        <div className="flex items-center gap-2 mb-2 text-[#00ffa3]/80">
                                            <Calendar size={14} />
                                            <span className="text-[10px] font-extrabold uppercase tracking-[0.25em]">Joined</span>
                                        </div>
                                        <span className="text-sm text-white font-bold truncate">{formatDate(user.createdAt)}</span>
                                    </div>

                                    {user.username && (
                                        <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-5 backdrop-blur-md hover:bg-white/[0.09] transition-all flex flex-col justify-center shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                                            <div className="flex items-center gap-2 mb-2 text-[#00ffa3]/80">
                                                <AtSign size={14} />
                                                <span className="text-[10px] font-extrabold uppercase tracking-[0.25em]">Username</span>
                                            </div>
                                            <span className="text-sm text-white font-bold truncate drop-shadow-sm">@{user.username}</span>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            /* Premium Group Participants Layout */
                            <div className="bg-white/[0.05] border border-white/10 rounded-[2rem] p-6 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                                <div className="flex items-center justify-between mb-5">
                                    <span className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-[#00ffa3]/80">Members</span>
                                    <span className="text-xs font-extrabold text-black bg-[#00ffa3] px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(0,255,163,0.5)]">
                                        {participants?.length || 0}
                                    </span>
                                </div>
                                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-2 custom-scrollbar">
                                    {participants?.map((p) => (
                                        <div key={p.uid} className="flex items-center gap-4 py-2.5 px-3 rounded-xl hover:bg-white/10 transition-all cursor-pointer group border border-transparent hover:border-white/10">
                                            <div className="h-11 w-11 rounded-full bg-black/60 border border-white/20 overflow-hidden flex items-center justify-center shadow-inner group-hover:border-[#00ffa3] group-hover:shadow-[0_0_15px_rgba(0,255,163,0.3)] transition-all">
                                                {p.photoURL ? (
                                                    <img src={p.photoURL} alt={p.displayName} className="h-full w-full object-cover" />
                                                ) : (
                                                    <span className="text-sm font-bold text-white/70 tracking-widest">
                                                        {p.displayName?.[0]?.toUpperCase() || "?"}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-sm text-white/90 font-bold tracking-wide group-hover:text-[#00ffa3] transition-colors">{p.displayName || "Unknown"}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
            
            <style jsx global>{`
                .mask-composite {
                    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
                    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
                    -webkit-mask-composite: xor;
                    mask-composite: exclude;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.2);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #00ffa3;
                }
            `}</style>
        </Dialog>
    );
}