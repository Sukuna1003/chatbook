"use client";

import { useEffect, useState, Suspense } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar from "@/components/Chat/Sidebar";
import ChatWindow from "@/components/Chat/ChatWindow";
import { cn } from "@/lib/utils";

interface UserData {
    uid: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    username?: string;
    lastSeen?: number;
}

function WebContent() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const selectedUserId = searchParams.get('chat');
    const [selectedUser, setSelectedUser] = useState<UserData | null>(null);

    useEffect(() => {
        if (selectedUserId) {
            const fetchUser = async () => {
                const { ref, get } = await import("firebase/database");
                const { rtdb } = await import("@/lib/firebase");
                const snap = await get(ref(rtdb, `users/${selectedUserId}`));
                if (snap.exists()) {
                    setSelectedUser({ uid: selectedUserId, ...snap.val() });
                }
            };

            fetchUser();
        } else {
            setSelectedUser(null);
        }
    }, [selectedUserId]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);

    const handleSelectUser = (u: UserData) => {
        router.push(`/chat?chat=${u.uid}`, { scroll: false });
        setSelectedUser(u);
    };

    const handleBack = () => {
        router.back();
    };

    if (loading || !user) {
        return (
            <div className="flex h-[100dvh] items-center justify-center bg-[#0b141a] relative overflow-hidden">
                <div className="absolute top-[20%] left-[20%] w-[40%] h-[40%] bg-[#3ae8ba]/20 rounded-full blur-[120px] pointer-events-none" />
                <div className="flex flex-col items-center gap-4 relative z-10 p-10 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#3ae8ba] border-t-transparent shadow-[0_0_15px_rgba(58,232,186,0.5)]"></div>
                    <p className="text-[#8696a0] text-sm font-medium tracking-wide">Loading Chatbook...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-[100dvh] overflow-hidden bg-[#0b141a] relative safe-area-top">
            
            <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[50%] bg-[#3ae8ba]/20 rounded-full blur-[140px] pointer-events-none z-0" />
            <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[50%] bg-[#25d366]/10 rounded-full blur-[140px] pointer-events-none z-0" />
            <div className="absolute top-[30%] left-[40%] w-[30%] h-[30%] bg-blue-500/10 rounded-full blur-[140px] pointer-events-none z-0" />

            {/* Changed from max-w-[1600px] to w-full edge-to-edge */}
            <div className="flex w-full h-full relative z-10 shadow-2xl bg-white/[0.02] backdrop-blur-3xl">

                <div
                    className={cn(
                        "flex-shrink-0 border-r border-white/10 transition-all duration-200 ease-in-out bg-black/40 backdrop-blur-xl",
                        "w-full",
                        "sm:w-[360px]",
                        "lg:w-[400px] xl:w-[30%] xl:max-w-[450px]",
                        selectedUser ? "hidden sm:flex" : "flex"
                    )}
                >
                    <Sidebar
                        selectedUser={selectedUser}
                        onSelectUser={handleSelectUser}
                    />
                </div>

                <div
                    className={cn(
                        "flex-1 flex-col min-w-0 transition-all duration-200 ease-in-out bg-black/20",
                        selectedUser ? "flex" : "hidden sm:flex"
                    )}
                >
                    {selectedUser ? (
                        <ChatWindow
                            selectedUser={selectedUser}
                            onBack={handleBack}
                        />
                    ) : (
                        <div className="hidden h-full flex-col items-center justify-center text-center sm:flex">
                            <div className="max-w-md p-10 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[3rem] shadow-2xl transform transition-all hover:scale-[1.02]">
                                <div className="mb-8 flex justify-center relative">
                                    <div className="absolute inset-0 bg-[#3ae8ba] blur-[40px] opacity-20 rounded-full" />
                                    <img
                                        src="/logo.png"
                                        alt="Chatbook"
                                        className="w-28 h-28 opacity-90 relative z-10 drop-shadow-2xl"
                                    />
                                </div>
                                <h2 className="text-3xl font-light text-white mb-4 tracking-wide">
                                    Chatbook <span className="font-bold">Web</span>
                                </h2>
                                <p className="text-base text-[#8696a0] leading-relaxed">
                                    Send and receive messages without keeping your phone online.
                                    <br />
                                    Experience the encrypted glass interface.
                                </p>
                                <div className="mt-8 pt-6 border-t border-white/10">
                                    <p className="text-xs text-[#3ae8ba] flex items-center justify-center gap-2 font-medium tracking-widest uppercase">
                                        <span className="inline-block w-4 h-4 text-lg">🔒</span>
                                        End-to-end encrypted
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function WebPage() {
    return (
        <Suspense fallback={
            <div className="flex h-screen items-center justify-center bg-[#0b141a]">
                 <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#3ae8ba] border-t-transparent"></div>
            </div>
        }>
            <WebContent />
        </Suspense>
    );
}