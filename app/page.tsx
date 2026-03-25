import { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Marketing/Navbar';
import Footer from '@/components/Marketing/Footer';
import { BLOG_POSTS } from '@/lib/blog-content';
import { Shield, Lock, Globe, Zap, Smartphone, Users } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Chatbook - Secure, Fast, and Private Messaging',
  description: 'Connect with friends globally with Chatbook. Simple, reliable, and secure.',
};

export default function LandingPage() {
  const recentPosts = BLOG_POSTS.slice(0, 3);

  return (
    // Changed: Removed padding-x constraints from the root to allow full edge-to-edge colors
    <div className="min-h-screen bg-[#0b141a] text-[#e9edef] flex flex-col relative overflow-x-hidden">
      
      {/* VIBRANT BACKGROUND BLOBS 
          These are essential for Glassmorphism. Without these "glows", 
          the blur effect has nothing to blur!
      */}
      <div className="fixed top-[-10%] left-[-5%] w-[60%] h-[60%] bg-[#00a884]/30 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-[-5%] right-[-5%] w-[50%] h-[50%] bg-[#25d366]/20 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed top-[30%] right-[10%] w-[30%] h-[30%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none z-0" />
      
      <div className="relative z-10 flex flex-col flex-grow">
        <Navbar />

        {/* Hero Section: Changed to w-full for edge-to-edge feel */}
        <section className="relative pt-32 pb-20 w-full">
          <div className="w-full px-6 lg:px-16 grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 text-center lg:text-left">
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white leading-[0.9]">
                Simple. <br /> 
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00a884] to-[#25d366] filter drop-shadow-[0_0_20px_rgba(0,168,132,0.3)]">Secure.</span>
              </h1>
              <p className="text-2xl text-[#8696a0] max-w-2xl mx-auto lg:mx-0 leading-relaxed font-light">
                Experience messaging through a <span className="text-white">crystal-clear</span>, encrypted interface.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-6">
                <Link
                  href="/chat"
                  className="px-10 py-5 bg-[#00a884] text-[#111b21] rounded-2xl font-black text-xl transition-all hover:scale-105 shadow-[0_0_30px_rgba(0,168,132,0.4)] w-full sm:w-auto text-center"
                >
                  Open Chatbook Web
                </Link>
                <Link
                  href="#features"
                  className="px-10 py-5 bg-white/5 backdrop-blur-2xl hover:bg-white/10 text-white rounded-2xl font-bold text-xl transition-all border border-white/20 w-full sm:w-auto text-center"
                >
                  Learn More
                </Link>
              </div>
            </div>

            {/* Hero Image Mockup: Heavy Glass Styling */}
            <div className="relative w-full flex justify-center lg:justify-end">
              <div className="w-full max-w-[600px] aspect-video rounded-[3rem] border border-white/30 bg-white/5 backdrop-blur-[40px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] flex items-center justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-50" />
                <Globe size={120} className="text-[#00a884] animate-pulse filter drop-shadow-[0_0_30px_rgba(0,168,132,0.6)]" />
              </div>
            </div>
          </div>
        </section>

        {/* Features: Full Width Background */}
        <section id="features" className="py-24 w-full bg-white/[0.02] backdrop-blur-md border-y border-white/5">
          <div className="w-full px-6 lg:px-16">
            <div className="grid md:grid-cols-3 gap-10">
              {[
                { icon: <Lock size={40} />, title: "Encrypted", desc: "Military-grade end-to-end security." },
                { icon: <Zap size={40} />, title: "Fast", desc: "Real-time delivery on any network." },
                { icon: <Smartphone size={40} />, title: "Sync", desc: "Your chats, everywhere you are." }
              ].map((feature, i) => (
                <div key={i} className="p-10 rounded-[2.5rem] bg-white/5 backdrop-blur-3xl border border-white/10 hover:border-[#00a884]/50 transition-all hover:-translate-y-3">
                  <div className="text-[#00a884] mb-6">{feature.icon}</div>
                  <h3 className="text-3xl font-bold text-white mb-4">{feature.title}</h3>
                  <p className="text-xl text-[#8696a0]">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security Banner: Edge-to-Edge Glass */}
        <section className="py-32 px-6 w-full flex justify-center">
          <div className="w-full max-w-[1400px] rounded-[4rem] bg-gradient-to-br from-[#00a884]/30 to-blue-500/20 backdrop-blur-[60px] border border-white/30 p-16 text-center shadow-3xl">
            <Shield className="w-24 h-24 mx-auto mb-10 text-white" />
            <h2 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter">Security Without Compromise</h2>
            <Link
              href="/privacy"
              className="inline-block px-12 py-6 bg-white text-black rounded-full font-black text-2xl hover:scale-110 transition-transform shadow-2xl"
            >
              Our Privacy Policy
            </Link>
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
}