"use client";

import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/UI/Dialog";
import { X, Camera, Edit2, User, Image as ImageIcon, ChevronLeft, Check, Moon, LogOut, Info } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { updateProfile } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { ref, update } from "firebase/database";
import { rtdb, db, storage, auth } from "@/lib/firebase";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

// DiceBear Avatar Collections
const AVATAR_STYLES = [
    "adventurer", "avataaars", "big-ears", "bottts", "fun-emoji", 
    "lorelei", "notionists", "open-peeps", "pixel-art", "thumbs"
];

const PREDEFINED_AVATARS = [
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Felix",
    "https://api.dicebear.com/9.x/adventurer/svg?seed=Aneka",
    "https://api.dicebear.com/9.x/avataaars/svg?seed=Jack",
    "https://api.dicebear.com/9.x/avataaars/svg?seed=Jocelyn",
    "https://api.dicebear.com/9.x/lorelei/svg?seed=Sasha",
    "https://api.dicebear.com/9.x/lorelei/svg?seed=Sam",
    "https://api.dicebear.com/9.x/notionists/svg?seed=Leo",
    "https://api.dicebear.com/9.x/notionists/svg?seed=Mila",
    "https://api.dicebear.com/9.x/open-peeps/svg?seed=Alex",
    "https://api.dicebear.com/9.x/open-peeps/svg?seed=Micah",
    "https://api.dicebear.com/9.x/bottts/svg?seed=Bot1",
    "https://api.dicebear.com/9.x/bottts/svg?seed=Bot2",
    "https://api.dicebear.com/9.x/fun-emoji/svg?seed=Happy",
    "https://api.dicebear.com/9.x/fun-emoji/svg?seed=Cool",
    "https://api.dicebear.com/9.x/big-ears/svg?seed=Buddy"
];

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentAbout?: string;
}

export default function SettingsModal({ isOpen, onClose, currentAbout = "Hey there! I am using Chatbook." }: SettingsModalProps) {
    const { user } = useAuth();
    const router = useRouter();
    const [view, setView] = useState<"main" | "profile" | "avatars">("main");

    // Profile State
    const [displayName, setDisplayName] = useState("");
    const [about, setAbout] = useState(currentAbout);
    const [loading, setLoading] = useState(false);
    const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (user) {
            setDisplayName(user.displayName || "");
        }
    }, [user, isOpen]);

    const handleSaveProfile = async () => {
        if (!user) return;
        setLoading(true);
        try {
            if (displayName !== user.displayName) {
                await updateProfile(user, { displayName });
            }

            const updates: any = { displayName, about };

            if (selectedAvatar) {
                updates.photoURL = selectedAvatar;
                await updateProfile(user, { photoURL: selectedAvatar });
            }

            await updateDoc(doc(db, "users", user.uid), updates);
            await update(ref(rtdb, `users/${user.uid}`), updates);

            setView("main");
        } catch (error) {
            console.error("Error saving profile:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && user) {
            const file = e.target.files[0];
            setLoading(true);
            try {
                const imageRef = storageRef(storage, `profile_images/${user.uid}`);
                await uploadBytes(imageRef, file);
                const downloadURL = await getDownloadURL(imageRef);

                setSelectedAvatar(downloadURL);
                await updateProfile(user, { photoURL: downloadURL });
                await updateDoc(doc(db, "users", user.uid), { photoURL: downloadURL });
                await update(ref(rtdb, `users/${user.uid}`), { photoURL: downloadURL });

                setView("profile"); 
            } catch (error) {
                console.error("Error uploading image:", error);
            } finally {
                setLoading(false);
            }
        }
    };

    const handleLogout = async () => {
        await auth.signOut();
        router.push("/login");
    };

    if (!user) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            {/* OVERRIDE: Transparent background, killing default corners */}
            <DialogContent className="sm:max-w-md bg-transparent border-none p-0 overflow-visible shadow-none !rounded-[2.5rem] sm:!rounded-[2.5rem] h-[85vh] sm:h-[600px] flex flex-col !bg-black/50 !backdrop-blur-sm">

                {/* The Main Container with Beam & Overflow Hidden */}
                <div className="relative w-full h-full flex flex-col rounded-[2.5rem] overflow-hidden bg-black/80 backdrop-blur-3xl shadow-[0_0_80px_rgba(0,255,163,0.2),0_20px_40px_rgba(0,0,0,0.8)] border border-white/10">
                    
                    {/* DYNAMIC BORDER BEAM */}
                    <div className="absolute inset-0 rounded-[2.5rem] overflow-hidden mask-composite z-0 pointer-events-none">
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-[-150%] bg-gradient-conic from-[#00ffa3] via-transparent to-[#00ffa3]/50 opacity-100"
                        />
                    </div>
                    
                    {/* Inner Masking to push beam to edges */}
                    <div className="absolute inset-[1px] bg-gradient-to-b from-black/90 to-[#050f0c] rounded-[2.5rem] z-10 pointer-events-none" />

                    {/* The Eclipse Glow */}
                    <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[150%] h-[50%] bg-gradient-to-b from-[#00ffa3]/30 to-transparent rounded-full blur-[90px] pointer-events-none z-20" />

                    {/* Glass Header */}
                    <div className="relative z-30 px-6 py-5 flex items-center space-x-3 border-b border-white/10 bg-white/[0.02] backdrop-blur-md">
                        {view !== "main" ? (
                            <button onClick={() => setView(view === "avatars" ? "profile" : "main")} className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors">
                                <ChevronLeft size={22} className="text-white/80" />
                            </button>
                        ) : (
                            <div className="w-8" /> 
                        )}
                        <h2 className="text-xl font-bold text-white tracking-wide flex-1 drop-shadow-md text-center mr-8">
                            {view === "main" ? "Settings" : view === "profile" ? "Edit Profile" : "Avatar"}
                        </h2>
                        <button onClick={onClose} className="absolute right-6 p-2 rounded-full hover:bg-white/10 bg-black/20 border border-white/5 transition-colors">
                            <X size={20} className="text-white/70 hover:text-white" />
                        </button>
                    </div>

                    {/* Scrollable Content Area */}
                    <div className="relative z-30 flex-1 overflow-y-auto p-6 custom-scrollbar">

                        <AnimatePresence mode="wait">
                            {/* MAIN SETTINGS VIEW */}
                            {view === "main" && (
                                <motion.div key="main" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                                    
                                    {/* Profile Summary Card */}
                                    <div 
                                        onClick={() => setView("profile")}
                                        className="group flex items-center px-5 py-5 bg-white/[0.05] border border-white/10 rounded-3xl hover:bg-white/[0.08] cursor-pointer transition-all shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
                                    >
                                        <div className="h-16 w-16 rounded-full bg-black overflow-hidden mr-5 border-2 border-transparent group-hover:border-[#00ffa3] transition-all shadow-inner relative">
                                            <img src={user.photoURL || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.displayName}`} alt="Profile" className="h-full w-full object-cover" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-xl font-bold text-white tracking-tight truncate">{user.displayName}</h3>
                                            <p className="text-[#00ffa3] font-medium text-sm truncate opacity-90">{about}</p>
                                        </div>
                                    </div>

                                    <div className="py-2"><div className="h-[1px] w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" /></div>

                                    {/* Settings Options Group */}
                                    <div className="bg-white/[0.03] border border-white/10 rounded-3xl overflow-hidden shadow-inner flex flex-col">
                                        <div className="px-5 py-4 hover:bg-white/[0.08] cursor-pointer flex items-center transition-colors border-b border-white/5">
                                            <div className="p-2.5 bg-black/40 rounded-xl mr-4 border border-white/5 shadow-inner">
                                                <Moon size={20} className="text-[#00ffa3]" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-white font-bold tracking-wide">Theme</h3>
                                                <p className="text-white/50 text-xs font-medium mt-0.5 uppercase tracking-widest">Dark (Default)</p>
                                            </div>
                                        </div>

                                        <div className="px-5 py-4 hover:bg-white/[0.08] cursor-pointer flex items-center transition-colors">
                                            <div className="p-2.5 bg-black/40 rounded-xl mr-4 border border-white/5 shadow-inner">
                                                <ImageIcon size={20} className="text-[#00ffa3]" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-white font-bold tracking-wide">Chat Wallpaper</h3>
                                                <p className="text-white/50 text-xs font-medium mt-0.5 uppercase tracking-widest">Change Background</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Danger Zone */}
                                    <div className="mt-6">
                                        <button
                                            onClick={handleLogout}
                                            className="w-full px-5 py-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 rounded-3xl cursor-pointer flex items-center text-red-400 transition-all shadow-inner"
                                        >
                                            <div className="p-2.5 bg-red-500/20 rounded-xl mr-4">
                                                <LogOut size={20} className="text-red-400" />
                                            </div>
                                            <h3 className="font-bold tracking-wide">Log Out Securely</h3>
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* PROFILE EDIT VIEW */}
                            {view === "profile" && (
                                <motion.div key="profile" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 pb-6">
                                    
                                    {/* Glowing Editable Avatar */}
                                    <div className="flex justify-center py-4 relative group">
                                        <div className="relative p-1 rounded-full bg-gradient-to-br from-[#00ffa3] via-[#00ffa3]/30 to-transparent shadow-[0_0_40px_rgba(0,255,163,0.3)]">
                                            <div className="h-36 w-36 rounded-full bg-black overflow-hidden border-4 border-black relative">
                                                <img src={selectedAvatar || user.photoURL || ""} alt="Profile" className="h-full w-full object-cover group-hover:opacity-60 transition-opacity" />
                                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                    <Camera size={32} className="text-white drop-shadow-lg" />
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => setView("avatars")}
                                                className="absolute bottom-1 right-1 bg-[#00ffa3] p-3.5 rounded-full text-black shadow-[0_0_15px_#00ffa3] hover:scale-110 transition-transform z-10"
                                            >
                                                <Camera size={20} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Glass Input Fields */}
                                    <div className="space-y-5">
                                        {/* Display Name */}
                                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 backdrop-blur-md shadow-inner focus-within:bg-white/[0.06] focus-within:border-[#00ffa3]/50 transition-all">
                                            <div className="flex items-center text-[#00ffa3] text-[10px] font-extrabold uppercase tracking-[0.2em] mb-3">
                                                <User size={14} className="mr-2" /> Display Name
                                            </div>
                                            <div className="flex items-center">
                                                <input
                                                    type="text"
                                                    value={displayName}
                                                    onChange={(e) => setDisplayName(e.target.value)}
                                                    className="bg-transparent w-full text-white font-bold text-lg focus:outline-none placeholder-white/30"
                                                    placeholder="Your Name"
                                                />
                                                <Edit2 size={18} className="text-white/40" />
                                            </div>
                                        </div>

                                        {/* About */}
                                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 backdrop-blur-md shadow-inner focus-within:bg-white/[0.06] focus-within:border-[#00ffa3]/50 transition-all">
                                            <div className="flex items-center text-[#00ffa3] text-[10px] font-extrabold uppercase tracking-[0.2em] mb-3">
                                                <Info size={14} className="mr-2" /> About Me
                                            </div>
                                            <div className="flex items-center">
                                                <input
                                                    type="text"
                                                    value={about}
                                                    onChange={(e) => setAbout(e.target.value)}
                                                    className="bg-transparent w-full text-white font-medium text-base focus:outline-none placeholder-white/30"
                                                    placeholder="Hey there! I am using Chatbook."
                                                />
                                                <Edit2 size={18} className="text-white/40" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Save Button */}
                                    <div className="pt-4 mt-auto">
                                        <button
                                            onClick={handleSaveProfile}
                                            disabled={loading}
                                            className="w-full bg-gradient-to-r from-[#00ffa3] to-[#00cc82] text-black font-extrabold py-4 rounded-full hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_20px_rgba(0,255,163,0.4)] disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2 text-lg uppercase tracking-wide"
                                        >
                                            {loading ? (
                                                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: "linear", duration: 1 }} className="w-5 h-5 border-2 border-black border-t-transparent rounded-full" />
                                            ) : (
                                                <><Check size={22} strokeWidth={3} /> Update Profile</>
                                            )}
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* AVATAR SELECTOR VIEW */}
                            {view === "avatars" && (
                                <motion.div key="avatars" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="pb-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-[#00ffa3] text-[10px] font-extrabold uppercase tracking-[0.2em]">Avatar Library</h3>
                                        <span className="text-xs font-bold text-white/50 bg-white/10 px-3 py-1 rounded-full border border-white/10">16 Options</span>
                                    </div>

                                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                                        {/* Custom Upload Block */}
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="aspect-square rounded-[2rem] bg-black/40 flex items-center justify-center cursor-pointer hover:bg-black/60 hover:border-[#00ffa3] transition-all border border-dashed border-white/30 group shadow-inner"
                                        >
                                            <div className="flex flex-col items-center justify-center text-white/50 group-hover:text-[#00ffa3] transition-colors">
                                                <Camera size={28} className="mb-2" />
                                                <span className="text-[10px] font-bold uppercase tracking-wider">Upload</span>
                                            </div>
                                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                                        </div>

                                        {/* Predefined Avatars */}
                                        {PREDEFINED_AVATARS.map((url, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    setSelectedAvatar(url);
                                                    setView("profile"); 
                                                }}
                                                className="aspect-square rounded-[2rem] bg-black/40 border border-white/10 overflow-hidden cursor-pointer hover:border-[#00ffa3] hover:shadow-[0_0_20px_rgba(0,255,163,0.3)] hover:scale-105 transition-all shadow-inner p-1"
                                            >
                                                <div className="w-full h-full rounded-[1.8rem] bg-black overflow-hidden flex items-center justify-center">
                                                    <img src={url} alt={`Avatar ${idx}`} className="h-full w-full object-cover" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </DialogContent>

            {/* Injected Styles for the Beam and Scrollbar */}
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