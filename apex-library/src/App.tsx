/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Trash2, 
  Edit, 
  Book as BookIcon, 
  Search, 
  User as UserIcon, 
  ShieldCheck, 
  Settings,
  ChevronRight,
  Library,
  X
} from "lucide-react";

type Role = "STUDENT" | "EMPLOYEE" | "ADMIN";

interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  quantity: number;
  amount: number;
  category: string;
  cover?: string;
  specializedSkill?: string;
}

export default function App() {
  const [role, setRole] = useState<Role>("STUDENT");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [balance, setBalance] = useState(0);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [view, setView] = useState<"GRID" | "PORTAL">("GRID");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [loginStep, setLoginStep] = useState<"ROLE_SELECT" | "CREDENTIALS">("ROLE_SELECT");
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pendingRole) return;

    if (password !== "1245") {
      alert("Please enter correct password");
      return;
    }

    if (!username) {
      alert("OPERATOR NAME REQUIRED.");
      return;
    }

    setRole(pendingRole);
    setBalance(pendingRole === 'ADMIN' ? 999999 : pendingRole === 'EMPLOYEE' ? 10000 : 2500);
    setIsLoggedIn(true);
  };

  const FloatingOrbs = () => (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          x: [0, 100, 0],
          y: [0, 50, 0],
          opacity: [0.1, 0.2, 0.1],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        className="absolute -top-20 -left-20 w-[500px] h-[500px] bg-blue-600 rounded-full blur-[120px]"
      />
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          x: [0, -80, 0],
          y: [0, 120, 0],
          opacity: [0.1, 0.15, 0.1],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/2 -right-20 w-[600px] h-[600px] bg-f1-red rounded-full blur-[150px]"
      />
      <motion.div
        animate={{
          y: [0, -100, 0],
          opacity: [0.05, 0.1, 0.05],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        className="absolute bottom-[-25%] left-1/3 w-[400px] h-[400px] bg-purple-600 rounded-full blur-[100px]"
      />
    </div>
  );

  const FloatingBooks = () => (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-[1]">
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ 
            x: Math.random() * 100 + "%", 
            y: Math.random() * 100 + "%", 
            rotate: Math.random() * 360,
            opacity: 0.05
          }}
          animate={{
            y: ["-10%", "110%"],
            rotate: [0, 360],
          }}
          transition={{
            duration: 20 + Math.random() * 20,
            repeat: Infinity,
            ease: "linear",
            delay: -Math.random() * 20
          }}
          className="absolute"
        >
          <BookIcon className="w-12 h-12 text-white" />
        </motion.div>
      ))}
    </div>
  );

  const fetchBooks = async () => {
    try {
      const res = await fetch("/api/books");
      const data = await res.json();
      setBooks(data);
    } catch (err) {
      console.error("Failed to fetch books", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBook = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const bookData = {
      title: formData.get("title") as string,
      author: formData.get("author") as string,
      isbn: formData.get("isbn") as string,
      quantity: parseInt(formData.get("quantity") as string),
      amount: parseFloat(formData.get("amount") as string) || 0,
      category: formData.get("category") as string,
      cover: formData.get("cover") as string,
      specializedSkill: formData.get("specializedSkill") as string,
    };

    try {
      if (editingBook) {
        await fetch(`/api/books/${editingBook.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookData),
        });
      } else {
        await fetch("/api/books", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookData),
        });
      }
      setIsModalOpen(false);
      setEditingBook(null);
      fetchBooks();
    } catch (err) {
      console.error("Failed to save book", err);
    }
  };

  const handleDeleteBook = async (id: string) => {
    if (!confirm("Are you sure you want to delete this book?")) return;
    try {
      await fetch(`/api/books/${id}`, { method: "DELETE" });
      fetchBooks();
    } catch (err) {
      console.error("Failed to delete book", err);
    }
  };

  const handleEnrollBook = async (id: string) => {
    const book = books.find(b => b.id === id);
    if (!book) return;

    if (role !== 'ADMIN' && balance < book.amount) {
      alert(`Insufficient clearance credits. Requirement: ₹${book.amount}, Available: ₹${balance}`);
      return;
    }

    setEnrolling(true);
    try {
      const res = await fetch(`/api/books/${id}/enroll`, {
        method: "POST",
      });
      if (res.ok) {
        const updatedBook = await res.json();
        setBooks(books.map(b => b.id === id ? updatedBook : b));
        setSelectedBook(updatedBook);
        if (role !== 'ADMIN') setBalance(prev => prev - book.amount);
        alert("Enrollment successful! Your holographic access key has been generated and credits deducted.");
      } else {
        const err = await res.json();
        alert(err.error || "Enrollment failed.");
      }
    } catch (err) {
      console.error("Failed to enroll", err);
    } finally {
      setEnrolling(false);
    }
  };

  const filteredBooks = books.filter(b => 
    b.title.toLowerCase().includes(search.toLowerCase()) || 
    b.author.toLowerCase().includes(search.toLowerCase()) ||
    b.isbn.includes(search)
  );

  const canManage = role === "EMPLOYEE" || role === "ADMIN";

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-f1-black text-white font-sans flex items-center justify-center p-4 relative overflow-hidden">
        <FloatingOrbs />
        <FloatingBooks />
        <div className="bg-f1-red h-1.5 w-full absolute top-0 z-[10]"></div>
        <div className="absolute inset-0 f1-grid opacity-20 z-0"></div>
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-md bg-[#1e1e2d]/40 backdrop-blur-xl border border-white/10 p-10 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden z-[5] rounded-2xl neon-shadow-blue"
        >
          {/* Holographic Scanline Effect */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-[1]">
            <div className="w-full h-full bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,white_2px,white_4px)]"></div>
          </div>

          <div className="mb-10 text-center relative z-[2]">
            <motion.div 
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="inline-flex items-center gap-2 mb-6"
            >
              <div className="bg-f1-red p-3 -skew-x-12 shadow-[0_0_20px_rgba(225,6,0,0.4)]">
                <Library className="w-10 h-10 text-white skew-x-12" />
              </div>
              <span className="font-display font-black text-4xl tracking-tighter uppercase italic">
                Kle <span className="text-f1-red drop-shadow-[0_0_8px_rgba(225,6,0,0.8)]">Library</span>
              </span>
            </motion.div>
            <h2 className="text-blue-400 font-mono text-[10px] uppercase tracking-[0.5em] font-bold">Biometric Data Required</h2>
          </div>

          <div className="relative z-[2]">
            <AnimatePresence mode="wait">
              {loginStep === "ROLE_SELECT" ? (
                <motion.div 
                  key="roles"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  <p className="text-sm text-white/40 mb-8 text-center italic font-mono tracking-tighter">Initialize security clearance to access terminal...</p>
                  
                  {(["STUDENT", "EMPLOYEE", "ADMIN"] as Role[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setPendingRole(r);
                        setLoginStep("CREDENTIALS");
                      }}
                      className="w-full group relative overflow-hidden bg-white/5 hover:bg-white/10 transition-all p-5 border border-white/5 flex items-center justify-between group rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded ${r === 'ADMIN' ? 'bg-red-500/20' : r === 'EMPLOYEE' ? 'bg-blue-500/20' : 'bg-green-500/20'}`}>
                          {r === "ADMIN" ? <ShieldCheck className="w-6 h-6 text-f1-red" /> : 
                          r === "EMPLOYEE" ? <UserIcon className="w-6 h-6 text-blue-400" /> : 
                          <Library className="w-6 h-6 text-green-400" />}
                        </div>
                        <div className="text-left">
                          <span className="font-display font-black uppercase italic tracking-widest text-lg transition-colors group-hover:text-f1-red block">
                            {r} Access
                          </span>
                          <span className="text-[8px] font-mono text-white/20 uppercase tracking-[0.2em]">
                            Auth Level: TIER_{r === 'ADMIN' ? '01' : r === 'EMPLOYEE' ? '02' : '03'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-white/10 group-hover:text-f1-red group-hover:translate-x-1 transition-all" />
                      
                      {/* Glow bar */}
                      <div className={`absolute left-0 top-0 w-1 h-full scale-y-0 group-hover:scale-y-100 transition-transform duration-300 ${r === 'ADMIN' ? 'bg-f1-red' : r === 'EMPLOYEE' ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                    </button>
                  ))}
                </motion.div>
              ) : (
                <motion.form 
                  key="credentials"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  onSubmit={handleLogin}
                  className="space-y-6"
                >
                  <p className="text-[10px] text-f1-red text-center font-mono uppercase tracking-[0.3em] font-black pulse-slow mb-6 border-y border-f1-red/20 py-2">
                    VERIFYING: {pendingRole} CLEARANCE
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-[8px] font-mono text-white/40 uppercase mb-1 tracking-widest">ID_NAME</label>
                      <input 
                        type="text" 
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="ENTER OPERATOR NAME"
                        className="w-full bg-white/5 border border-white/10 rounded p-4 font-mono text-xs tracking-widest text-white outline-none focus:border-f1-red transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] font-mono text-white/40 uppercase mb-1 tracking-widest">PASSCODE</label>
                      <input 
                        type="password" 
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-white/5 border border-white/10 rounded p-4 font-mono text-xs tracking-widest text-white outline-none focus:border-f1-red transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button 
                      type="button"
                      onClick={() => setLoginStep("ROLE_SELECT")}
                      className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 py-4 font-display font-black uppercase italic text-xs tracking-widest transition-all"
                    >
                      ABORT
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 bg-f1-red hover:bg-white hover:text-f1-red py-4 font-display font-black uppercase italic text-xs tracking-widest transition-all shadow-[0_0_20px_rgba(225,6,0,0.3)]"
                    >
                      AUTHORIZE
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-10 pt-6 border-t border-white/5 flex justify-between items-center text-[10px] font-mono uppercase text-white/20 tracking-widest">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Mainframe Online
            </span>
            <span>Uptime: 99.98%</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-f1-black text-white font-sans overflow-x-hidden relative">
      <FloatingOrbs />
      <FloatingBooks />
      <div className="absolute inset-0 f1-grid opacity-10 pointer-events-none z-0"></div>
      
      {/* Top Banner (F1 Style) */}
      <div className="bg-f1-red h-1 w-full fixed top-0 z-[100] shadow-[0_0_15px_rgba(225,6,0,0.5)]"></div>
      
      {/* Navigation */}
      <nav className="bg-f1-black/60 backdrop-blur-xl text-white px-4 md:px-12 py-5 flex flex-wrap items-center justify-between sticky top-0 z-50 border-b border-white/5 shadow-2xl">
        <div className="flex items-center gap-3">
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="bg-f1-red p-2.5 -skew-x-12 overflow-hidden flex items-center justify-center neon-shadow-red"
          >
            <Library className="w-6 h-6 text-white skew-x-12" />
          </motion.div>
          <span className="font-display font-black text-2xl tracking-tighter uppercase italic">
            Kle <span className="text-f1-red">Library</span>
          </span>
        </div>
        
        <div className="flex items-center gap-6 mt-4 md:mt-0">
          <div className="flex items-center gap-6 px-6 border-x border-white/10">
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-mono text-white/40 uppercase">Clearance Balance</span>
              <span className="text-lg font-display font-black text-blue-400 italic tracking-tighter">
                {role === 'ADMIN' ? '∞' : `₹${(balance || 0).toLocaleString()}`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 mr-4 pl-4 border-l border-white/10">
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-mono text-white/40 uppercase">Review</span>
              <span className="text-[10px] font-display font-black text-white italic">{role}</span>
            </div>
            <button 
              onClick={() => {
                setIsLoggedIn(false);
                setLoginStep("ROLE_SELECT");
                setPendingRole(null);
                setUsername("");
                setPassword("");
              }}
              className="p-2 bg-white/5 hover:bg-f1-red transition-colors border border-white/10 text-white/60 hover:text-white"
              title="Logout"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {isLoggedIn && (
            <div className="flex bg-white/5 p-1 -skew-x-12 mr-4">
              <button 
                onClick={() => setView("GRID")}
                className={`px-4 py-1 font-display font-black text-[10px] uppercase skew-x-12 transition-colors ${view === "GRID" ? "bg-f1-red text-white" : "text-white/40"}`}
              >
                Telemetry Grid
              </button>
              <button 
                onClick={() => setView("PORTAL")}
                className={`px-4 py-1 font-display font-black text-[10px] uppercase skew-x-12 transition-colors ${view === "PORTAL" ? "bg-f1-red text-white" : "text-white/40"}`}
              >
                {role === "ADMIN" ? "Command Center" : role === "EMPLOYEE" ? "Staff Paddock" : "Asset Portal"}
              </button>
            </div>
          )}
          {/* Role Switcher removed from header to simplify login flow */}
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative bg-f1-black/40 text-white py-20 px-4 md:px-12 overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 f1-grid opacity-20"></div>
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
          <div className="w-full h-full border-r-[100px] border-f1-red skew-x-[-45deg] translate-x-32"></div>
        </div>
        
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 max-w-5xl"
        >
          <div className="flex items-center gap-3 mb-6">
            <motion.div 
              animate={{ width: [48, 80, 48] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="h-1 bg-f1-red shadow-[0_0_10px_rgba(225,6,0,0.8)]"
            ></motion.div>
            <span className="font-display font-black text-blue-400 uppercase tracking-[0.3em] text-[10px]">
              Institutional Holographic Terminal v4.0
            </span>
          </div>
          <h1 className="font-display font-black text-6xl md:text-8xl lg:text-9xl italic uppercase leading-[0.85] mb-8 tracking-tighter">
            Harness <br />
            <span className="text-white/10 outline-text text-glow-blue transition-all duration-700 hover:text-white/20">The Power</span>
          </h1>
          <p className="text-xl md:text-2xl text-white/40 font-light max-w-2xl mb-12 leading-relaxed italic">
            Syncing your neural pathways with high-speed academic assets. Access the Institutional Excellence database with zero-latency.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl">
            <motion.div 
              whileHover={{ scale: 1.05, borderColor: "rgba(225,6,0,0.5)" }}
              className="bg-white/5 border border-white/10 p-6 -skew-x-12 backdrop-blur-sm relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-f1-red opacity-0 group-hover:opacity-5 transition-opacity"></div>
              <div className="skew-x-12">
                <span className="block text-f1-red font-mono text-[10px] uppercase mb-2 font-bold tracking-widest">Global Assets</span>
                <span className="text-4xl font-display font-black italic tabular-nums">{books.length.toString().padStart(2, '0')}</span>
                <span className="text-white/20 text-[10px] ml-2 font-mono uppercase">Items</span>
              </div>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.05, borderColor: "rgba(59,130,246,0.5)" }}
              className="bg-white/5 border border-white/10 p-6 -skew-x-12 backdrop-blur-sm relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-blue-600 opacity-0 group-hover:opacity-5 transition-opacity"></div>
              <div className="skew-x-12">
                <span className="block text-blue-400 font-mono text-[10px] uppercase mb-2 font-bold tracking-widest">Review</span>
                <span className="text-4xl font-display font-black italic color-pulse">ONLINE</span>
                <span className="text-white/20 text-[10px] ml-2 font-mono uppercase">Verified</span>
              </div>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.05, borderColor: "rgba(34,197,94,0.5)" }}
              className="bg-white/5 border border-white/10 p-6 -skew-x-12 backdrop-blur-sm relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-green-600 opacity-0 group-hover:opacity-5 transition-opacity"></div>
              <div className="skew-x-12">
                <span className="block text-green-400 font-mono text-[10px] uppercase mb-2 font-bold tracking-widest">Auth Level</span>
                <span className="text-4xl font-display font-black italic">{role.substring(0, 3)}</span>
                <span className="text-white/20 text-[10px] ml-2 font-mono uppercase">Clearance</span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="px-4 md:px-12 py-12">
        {view === "PORTAL" ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-7xl mx-auto"
          >
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="font-display font-black text-4xl uppercase italic mb-2">
                  {role === "ADMIN" ? "System Chief" : role === "EMPLOYEE" ? "Operations" : "Academic"} <span className="text-f1-red">Portal</span>
                </h2>
                <p className="text-white/40 font-mono text-xs uppercase tracking-widest">
                  Secure access authenticated for {role} ID: KLE-REF-2026-X
                </p>
              </div>
              <div className="flex gap-4">
                <div className="hidden lg:flex items-center gap-6 px-6 border-r border-white/10 text-right">
                  <div>
                    <div className="text-[8px] font-mono text-white/40 uppercase">Sync Rate</div>
                    <div className="text-sm font-display font-black text-green-400">98.2% ERP</div>
                  </div>
                  <div>
                    <div className="text-[8px] font-mono text-white/40 uppercase">Latency</div>
                    <div className="text-sm font-display font-black text-blue-400">14ms RMS</div>
                  </div>
                </div>
                {canManage && (
                  <button 
                    onClick={() => {
                      setEditingBook(null);
                      setIsModalOpen(true);
                    }}
                    className="f1-button-red flex items-center gap-2 group"
                  >
                    <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                    <span className="skew-x-12">New Asset Entry</span>
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="bg-white/5 border border-white/10 p-12 text-center rounded-lg">
                <div className="w-12 h-12 border-4 border-f1-red border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                <p className="font-mono text-xs uppercase tracking-widest text-white/40">Synchronizing with Kle Mainframe...</p>
              </div>
            ) : (
              <>
                {/* Admin Extra Skill Section */}
                {role === "ADMIN" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <motion.div 
                      whileHover={{ scale: 1.02 }}
                      className="bg-white/5 border-l-4 border-blue-500 p-6 relative overflow-hidden group"
                    >
                      <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-30 transition-opacity">
                        <ShieldCheck className="w-12 h-12" />
                      </div>
                      <span className="block text-blue-500 font-mono text-[10px] uppercase mb-2">System Skill: Encryption</span>
                      <h4 className="text-lg font-display font-black uppercase mb-2">Protocol Override</h4>
                      <div className="h-1 bg-white/10 w-full mb-4">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: "85%" }}
                          className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                        ></motion.div>
                      </div>
                      <p className="text-[10px] text-white/40">Ability to re-index encrypted research journals across parallel campuses.</p>
                    </motion.div>
                    <motion.div 
                      whileHover={{ scale: 1.02 }}
                      className="bg-white/5 border-l-4 border-green-500 p-6 relative overflow-hidden group"
                    >
                      <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-30 transition-opacity">
                        <Settings className="w-12 h-12" />
                      </div>
                      <span className="block text-green-500 font-mono text-[10px] uppercase mb-2">System Skill: Logistics</span>
                      <h4 className="text-lg font-display font-black uppercase mb-2">Resource Scaling</h4>
                      <div className="h-1 bg-white/10 w-full mb-4">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: "92%" }}
                          className="h-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                        ></motion.div>
                      </div>
                      <p className="text-[10px] text-white/40">Optimized allocation of high-demand technical documentation during peak research cycles.</p>
                    </motion.div>
                    <motion.div 
                      whileHover={{ scale: 1.02 }}
                      className="bg-white/5 border-l-4 border-f1-red p-6 relative overflow-hidden group"
                    >
                      <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-30 transition-opacity">
                        <Edit className="w-12 h-12" />
                      </div>
                      <span className="block text-f1-red font-mono text-[10px] uppercase mb-2">System Skill: Analysis</span>
                      <h4 className="text-lg font-display font-black uppercase mb-2">Telemetry Audit</h4>
                      <div className="h-1 bg-white/10 w-full mb-4">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: "78%" }}
                          className="h-full bg-f1-red shadow-[0_0_10px_rgba(225,6,0,0.5)]"
                        ></motion.div>
                      </div>
                      <p className="text-[10px] text-white/40">Advanced auditing of intellectual property distribution and archival integrity.</p>
                    </motion.div>
                  </div>
                )}

                <div className="bg-white/5 border border-white/10 overflow-hidden shadow-2xl backdrop-blur-md rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-white/5 font-display font-black uppercase text-[10px] tracking-widest text-f1-red">
                      <tr>
                        <th className="p-5 border-b border-white/10">Asset Info</th>
                        <th className="p-5 border-b border-white/10">Value (INR)</th>
                        <th className="p-5 border-b border-white/10">Inventory Level</th>
                        <th className="p-5 border-b border-white/10">Requirement</th>
                        <th className="p-5 border-b border-white/10 text-right">Mission Control</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono text-xs">
                      {books.map((book) => (
                        <tr 
                          key={book.id} 
                          onClick={() => {
                            setSelectedBook(book);
                            setIsDetailModalOpen(true);
                          }}
                          className="border-b border-white/5 hover:bg-white/5 transition-colors group cursor-pointer"
                        >
                          <td className="p-5">
                            <div className="flex items-center gap-4">
                              <img src={book.cover} className="w-10 h-14 object-cover border border-white/10 group-hover:border-f1-red transition-colors" alt="" />
                              <div>
                                <div className="font-display font-black text-sm uppercase italic group-hover:text-f1-red transition-colors">{book.title}</div>
                                <div className="text-white/40">{book.author} | {book.isbn}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-5">
                            <span className="text-blue-400 font-black italic">₹{(book.amount || 0).toLocaleString()}</span>
                          </td>
                          <td className="p-5">
                            <span className={`text-xl font-display font-black italic ${book.quantity < 3 ? 'text-f1-red' : 'text-white'}`}>
                              {book.quantity.toString().padStart(2, '0')}
                            </span>
                            <span className="text-[10px] ml-2 text-white/20">UNITS</span>
                          </td>
                          <td className="p-5">
                            <span className={`bg-white/10 px-2 py-1 text-[10px] uppercase italic border-l-2 ${book.specializedSkill ? 'border-f1-red' : 'border-white/20'}`}>
                              {book.specializedSkill || "General Access"}
                            </span>
                          </td>
                          <td className="p-5 text-right">
                            <div className="flex justify-end gap-2">
                              {canManage ? (
                                <>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingBook(book);
                                      setIsModalOpen(true);
                                    }}
                                    className="p-3 bg-white/5 hover:bg-f1-red transition-all border border-white/10 flex items-center gap-2 group-btn"
                                  >
                                    <Edit className="w-4 h-4" />
                                    <span className="font-display font-black uppercase text-[10px]">Update</span>
                                  </button>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteBook(book.id);
                                    }}
                                    className="p-3 bg-white/5 hover:bg-f1-red transition-all border border-white/10 flex items-center gap-2"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span className="font-display font-black uppercase text-[10px]">Retire</span>
                                  </button>
                                </>
                              ) : (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEnrollBook(book.id);
                                  }}
                                  disabled={book.quantity === 0 || enrolling}
                                  className="p-3 bg-blue-600 hover:bg-white hover:text-blue-600 transition-all border border-blue-500/20 flex items-center gap-2 uppercase font-display font-black italic text-[10px]"
                                >
                                  {enrolling ? "Syncing..." : "Quick Enroll"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </motion.div>
        ) : (
          <>
            {/* Trending Assets Row */}
            {!loading && books.length > 0 && !search && (
              <div className="mb-20">
                <div className="flex items-center gap-4 mb-8">
                  <div className="h-[2px] flex-1 bg-linear-to-r from-transparent via-f1-red/50 to-transparent"></div>
                  <h3 className="font-display font-black text-2xl uppercase italic tracking-tighter shrink-0">
                    Trending <span className="text-f1-red">Telemetry</span>
                  </h3>
                  <div className="h-[2px] flex-1 bg-linear-to-r from-transparent via-f1-red/50 to-transparent"></div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {books.slice(0, 3).map((book, i) => (
                    <motion.div 
                      key={`trending-${book.id}`}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => {
                        setSelectedBook(book);
                        setIsDetailModalOpen(true);
                      }}
                      className="relative overflow-hidden bg-[#1e1e2d] border border-white/5 p-4 flex gap-4 h-32 neon-shadow-blue rounded-lg cursor-pointer group"
                    >
                      <div className="absolute top-0 right-0 p-2 opacity-5">
                        <span className="font-display font-black text-6xl">#0{i+1}</span>
                      </div>
                      <img src={book.cover} className="w-20 h-full object-cover rounded border border-white/10 group-hover:border-blue-400 transition-colors" alt="" />
                      <div className="flex flex-col justify-center">
                        <span className="text-[8px] font-mono text-f1-red uppercase font-bold mb-1 tracking-widest">{book.category}</span>
                        <h4 className="font-display font-black text-md uppercase leading-tight mb-1 truncate w-40 group-hover:text-blue-400 transition-colors">{book.title}</h4>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-0.5 bg-white/10 group-hover:bg-blue-400 transition-colors"></div>
                          <span className="text-[10px] text-white/60 font-mono italic">VALUE: ₹{book.amount}</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-6 mb-12 border-b border-white/5 pb-10">
              <div className="flex-1 min-w-[300px]">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2 h-2 bg-f1-red animate-ping rounded-full"></span>
                  <h2 className="font-display font-black text-3xl uppercase italic leading-none">
                    Inventory <span className="text-blue-400">Database</span>
                  </h2>
                </div>
                <div className="relative group max-w-2xl">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <Search className="w-5 h-5 text-white/30 group-focus-within:text-f1-red transition-colors" />
                  </div>
                  <input 
                    type="text" 
                    placeholder="ENTER QUERY: TITLE, AUTHOR, OR ISBN REFERENCE..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg focus:border-f1-red focus:ring-1 focus:ring-f1-red/50 outline-none py-5 pl-14 pr-4 font-mono text-xs tracking-widest transition-all text-white placeholder:text-white/20 uppercase"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[8px] text-white/20 uppercase tracking-widest hidden sm:block">
                    {filteredBooks.length} RESULTS LOADED
                  </div>
                </div>
              </div>
              
              {canManage && (
                <button 
                  onClick={() => {
                    setEditingBook(null);
                    setIsModalOpen(true);
                  }}
                  className="f1-button-red flex items-center gap-2 group h-14 px-8"
                >
                  <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                  <span className="skew-x-12 uppercase font-black italic tracking-widest">Register Asset</span>
                </button>
              )}
            </div>

        {loading ? (
          <div className="flex flex-col gap-6 max-w-5xl mx-auto">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-48 bg-f1-gray/5 animate-pulse flex flex-col md:flex-row gap-6 p-6">
                <div className="w-full md:w-48 h-full bg-f1-gray/10 shrink-0"></div>
                <div className="flex-1 space-y-4">
                  <div className="h-8 bg-f1-gray/10 w-3/4"></div>
                  <div className="h-4 bg-f1-gray/10 w-1/2"></div>
                  <div className="h-20 bg-f1-gray/10 w-full"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-12 max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 flex-1">
              <AnimatePresence>
                {filteredBooks.map((book, idx) => (
                    <motion.div
                    key={book.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => {
                      setSelectedBook(book);
                      setIsDetailModalOpen(true);
                    }}
                    className="f1-card group flex flex-col relative cursor-pointer h-full"
                  >
                    {/* Hover Holographic Glow */}
                    <div className="absolute inset-0 bg-blue-500/0 group-hover:bg-blue-500/5 transition-all duration-500 pointer-events-none"></div>
                    
                    <div className="relative w-full aspect-[4/5] bg-f1-gray/5 overflow-hidden shrink-0">
                      <div className="scanline"></div>
                      {book.cover ? (
                        <img 
                          src={book.cover} 
                          alt={book.title} 
                          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${book.author === 'Vikram Publishers' ? 'brightness-110 contrast-105' : ''}`}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center holographic-overlay">
                          <BookIcon className="w-12 h-12 text-white/40" />
                        </div>
                      )}
                      
                      {/* Floating Data Bits on Hover */}
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none">
                        <motion.div 
                          animate={{ y: [0, -20, 0], opacity: [0, 1, 0] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute top-1/4 left-1/4 font-mono text-[8px] text-blue-400 bg-blue-900/40 px-1"
                        >
                          SYNC_OK
                        </motion.div>
                        <motion.div 
                          animate={{ y: [0, 20, 0], opacity: [0, 1, 0] }}
                          transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
                          className="absolute bottom-1/4 right-1/4 font-mono text-[8px] text-f1-red bg-f1-red/40 px-1"
                        >
                          REF_ID: {book.id}
                        </motion.div>
                      </div>

                      <div className="absolute top-0 left-0 p-3 w-full bg-linear-to-b from-f1-black/80 to-transparent z-10">
                        <div className="flex justify-between items-start">
                          <span className="bg-f1-red/80 backdrop-blur-md text-white px-2 py-0.5 font-mono text-[8px] uppercase neon-shadow-red italic font-bold">
                            {book.category}
                          </span>
                          <span className="font-mono text-[8px] text-white/70 uppercase font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                            REF: {book.isbn.substring(0, 8)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between relative z-10">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-1 h-3 bg-f1-red"></span>
                            <span className="text-f1-red font-mono text-[8px] uppercase tracking-widest font-black">
                              {book.category}
                            </span>
                          </div>
                        </div>
                        <h3 className={`font-display font-black text-xl uppercase mb-1 leading-tight transition-all duration-300 italic tracking-tighter truncate ${book.author === 'Vikram Publishers' ? 'text-blue-400 group-hover:text-blue-300' : 'group-hover:text-glow-blue'}`}>
                          {book.title.split('(')[0].trim()}
                        </h3>
                        {book.title.includes('(') && (
                          <div className="flex gap-2 mb-2">
                            <span className="text-[8px] font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30 px-1.5 py-0.5 uppercase font-bold tracking-tighter">
                              {book.title.match(/\(([^)]+)\)/)?.[1]}
                            </span>
                            {book.author === 'Vikram Publishers' && (
                              <span className="text-[8px] font-mono bg-f1-red/20 text-f1-red border border-f1-red/30 px-1.5 py-0.5 uppercase font-bold tracking-tighter">
                                Authentic Asset
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-white/50 font-medium text-sm mb-4 flex items-center gap-2 italic truncate">
                          <span className="text-blue-400 text-[10px] font-mono not-italic uppercase">BY //</span> {book.author}
                        </p>
                      </div>
                      
                      <div className="flex items-center justify-between pt-4 border-t border-white/5">
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col">
                            <span className="text-[8px] font-mono text-white/30 uppercase mb-0.5 font-bold">Units</span>
                            <span className={`text-xl font-display font-black italic tracking-tighter leading-none ${book.quantity < 3 ? 'text-f1-red' : 'text-white'}`}>
                              {book.quantity.toString().padStart(2, '0')}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[8px] font-mono text-white/30 uppercase mb-0.5 font-bold">Value</span>
                            <span className="text-blue-400 font-display font-black italic text-md tracking-tighter leading-none">
                              ₹{(book.amount || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        
                        {canManage ? (
                          <div className="flex gap-2">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingBook(book);
                                setIsModalOpen(true);
                              }}
                              className="p-2 bg-white/5 hover:bg-f1-red hover:text-white transition-all border border-white/10 flex items-center gap-2 group/btn relative overflow-hidden"
                              title="Sync Edits"
                            >
                              <Edit className="w-3 h-3 relative z-10" />
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteBook(book.id);
                              }}
                              className="p-2 bg-white/5 hover:bg-f1-red hover:text-white transition-all border border-white/10 flex items-center gap-2 group/btn relative overflow-hidden"
                              title="Retire Asset"
                            >
                              <Trash2 className="w-3 h-3 relative z-10" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col items-end">
                            <span className={`text-[8px] font-display font-black uppercase tracking-widest flex items-center gap-1 ${book.quantity > 0 ? 'text-green-500' : 'text-f1-red'}`}>
                              <span className={`w-1 h-1 rounded-full ${book.quantity > 0 ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]' : 'bg-f1-red'}`}></span>
                              {book.quantity > 0 ? 'LIVE' : 'DOWN'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Live Research Activity Sidebar */}
            <div className="w-full lg:w-80 space-y-8">
              <div className="bg-[#1e1e2d]/60 backdrop-blur-xl border border-white/10 p-6 rounded-xl neon-shadow-red relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-f1-red"></div>
                <h4 className="font-display font-black text-lg uppercase italic mb-6 border-b border-white/5 pb-4 flex items-center justify-between">
                  Live Research <span className="text-white/20 font-mono text-[8px] animate-pulse">● STREAMING</span>
                </h4>
                
                <div className="space-y-6">
                  {[
                    { user: "STU_4821", action: "Accessed", asset: "Intro to CS", time: "2m ago" },
                    { user: "FAC_0293", action: "Modified", asset: "Physics Vol 2", time: "5m ago" },
                    { user: "STU_1109", action: "Downloaded", asset: "Quantum Mech", time: "12m ago" },
                    { user: "STU_8827", action: "Searched", asset: "Economic Theory", time: "18m ago" },
                  ].map((act, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.2 }}
                      className="flex gap-4 items-start"
                    >
                      <div className="w-8 h-8 rounded bg-f1-red/10 flex items-center justify-center shrink-0 border border-f1-red/20 shadow-[0_0_10px_rgba(225,6,0,0.1)]">
                         <UserIcon className="w-4 h-4 text-f1-red" />
                      </div>
                      <div>
                        <div className="text-[10px] font-mono"><span className="text-blue-400">{act.user}</span> <span className="text-white/40">{act.action}</span></div>
                        <div className="text-[10px] font-display font-black uppercase italic truncate w-40">{act.asset}</div>
                        <div className="text-[8px] font-mono text-white/20">{act.time}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                <div className="mt-8 pt-6 border-t border-white/5">
                  <div className="bg-white/5 p-3 rounded font-mono text-[8px] flex flex-col gap-1">
                    <div className="flex justify-between"><span>THROUGHPUT</span> <span className="text-green-500">OPTIMAL</span></div>
                    <div className="flex justify-between"><span>ACTIVE NODES</span> <span className="text-blue-400">12,482</span></div>
                    <div className="w-full bg-white/10 h-1 mt-2">
                       <motion.div 
                         animate={{ width: ["20%", "80%", "40%", "90%"] }}
                         transition={{ duration: 10, repeat: Infinity }}
                         className="h-full bg-f1-red"
                       ></motion.div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Holographic Tip */}
              <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-xl relative overflow-hidden group">
                 <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:rotate-12 transition-transform duration-700">
                    <ShieldCheck className="w-24 h-24 text-blue-400" />
                 </div>
                 <h5 className="font-display font-black text-xs uppercase text-blue-400 mb-2 tracking-widest">Protocol Tip</h5>
                 <p className="text-[10px] text-white/60 leading-relaxed font-mono">
                    Ensure your biometric ID is synced before accessing Tier 4 technical archives. Parallel processing is recommended for large data exports.
                 </p>
              </div>
            </div>
          </div>
        )}

        {!loading && filteredBooks.length === 0 && (
          <div className="text-center py-20 border-2 border-dashed border-white/10">
            <Search className="w-12 h-12 text-white/10 mx-auto mb-4" />
            <p className="font-display font-bold text-white/40 uppercase tracking-widest text-lg">No matches found in telemetry</p>
          </div>
        )}
      </>
    )}
  </main>

      {/* Book Detail Modal */}
      <AnimatePresence>
        {isDetailModalOpen && selectedBook && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailModalOpen(false)}
              className="absolute inset-0 bg-f1-black/90 backdrop-blur-md"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-[#1e1e2d] border border-white/10 w-full max-w-4xl overflow-hidden shadow-[0_0_80px_rgba(59,130,246,0.3)] rounded-2xl flex flex-col md:flex-row"
            >
              {/* Holographic Header Bar */}
              <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-blue-500 via-white to-f1-red z-20"></div>
              
              {/* Modal UI */}
              <div className="relative w-full md:w-96 h-80 md:h-auto bg-f1-black overflow-hidden shrink-0">
                <img 
                  src={selectedBook.cover} 
                  alt={selectedBook.title}
                  className={`w-full h-full object-cover opacity-80 ${selectedBook.author === 'Vikram Publishers' ? 'brightness-110 contrast-105' : ''}`}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-linear-to-t from-f1-black via-f1-black/20 to-transparent"></div>
                <div className="absolute bottom-6 left-6 right-6">
                  <span className="bg-f1-red text-white text-[10px] font-mono px-3 py-1 uppercase italic font-bold mb-4 inline-block tracking-widest">
                    Telemetry Phase: Active
                  </span>
                  <div className="p-4 bg-white/5 border border-white/10 backdrop-blur-md text-[8px] font-mono text-white/40 grid grid-cols-2 gap-2 uppercase">
                    <div>Ref ID: {selectedBook.id.padStart(6, '0')}</div>
                    <div>Source: KLE_MAIN_ARCHIVE</div>
                    <div>Lat: 12.9716° N</div>
                    <div>Lon: 77.5946° E</div>
                  </div>
                </div>
                <div className="scanline"></div>
              </div>

              <div className="p-8 md:p-12 flex-1 relative">
                {/* Holographic Background Grid */}
                <div className="absolute inset-0 f1-grid opacity-[0.03] pointer-events-none"></div>

                <button 
                  onClick={() => setIsDetailModalOpen(false)}
                  className="absolute top-6 right-6 text-white/20 hover:text-white transition-colors p-2"
                >
                  <X className="w-6 h-6" />
                </button>

                <div className="mb-10">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-0.5 bg-blue-500"></div>
                    <span className="text-blue-400 font-mono text-[10px] uppercase font-black tracking-widest">
                      {selectedBook.category} // DATABASE_ASSET
                    </span>
                  </div>
                  <h2 className={`font-display font-black text-4xl md:text-5xl uppercase italic leading-none mb-4 tracking-tighter ${selectedBook.author === 'Vikram Publishers' ? 'text-blue-400' : 'text-glow-blue'}`}>
                    {selectedBook.title.split('(')[0].trim()}
                  </h2>
                  {selectedBook.title.includes('(') && (
                    <div className="flex gap-3 mb-4">
                      <span className="text-[10px] font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-1 uppercase font-black tracking-widest">
                        {selectedBook.title.match(/\(([^)]+)\)/)?.[1]}
                      </span>
                      {selectedBook.author === 'Vikram Publishers' && (
                        <span className="text-[10px] font-mono bg-f1-red/20 text-f1-red border border-f1-red/30 px-2 py-1 uppercase font-black tracking-widest flex items-center gap-2">
                          <ShieldCheck className="w-3 h-3" />
                          Authentic Asset
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-xl text-white/60 italic">by {selectedBook.author}</p>
                </div>

                <div className="grid grid-cols-2 gap-8 mb-12 border-y border-white/5 py-8">
                  <div>
                    <div className="text-[10px] font-mono text-white/30 uppercase mb-2">Available Capacity</div>
                    <div className="flex items-end gap-2">
                       <span className={`text-4xl font-display font-black italic tracking-tighter leading-none ${selectedBook.quantity < 3 ? 'text-f1-red' : 'text-white'}`}>
                        {selectedBook.quantity.toString().padStart(2, '0')}
                      </span>
                      <span className="text-[10px] text-white/20 font-mono uppercase mb-1">Stock Level</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-white/30 uppercase mb-2">Market Value</div>
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-display font-black italic tracking-tighter leading-none text-blue-400">
                        ₹{(selectedBook.amount || 0).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-white/20 font-mono uppercase mb-1">INR Credits</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-6">
                  {selectedBook.specializedSkill && (
                    <div className="bg-f1-red/5 border-l-2 border-f1-red p-4">
                      <span className="block text-[8px] font-mono text-f1-red uppercase font-black mb-1">Requirement Check</span>
                      <p className="text-xs text-white/80 uppercase font-display font-black italic">
                        Access requires {selectedBook.specializedSkill} skill verification.
                      </p>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleEnrollBook(selectedBook.id)}
                      disabled={selectedBook.quantity === 0 || enrolling}
                      className={`flex-1 py-5 rounded-lg flex items-center justify-center gap-3 transition-all font-display font-black uppercase italic tracking-widest ${
                        selectedBook.quantity > 0 
                        ? 'bg-f1-red hover:bg-white hover:text-f1-red shadow-[0_0_30px_rgba(225,6,0,0.3)]' 
                        : 'bg-white/5 text-white/20 cursor-not-allowed border border-white/10'
                      }`}
                    >
                      {enrolling ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Library className="w-5 h-5" />
                          <span>{selectedBook.quantity > 0 ? "Enroll Asset" : "Inventory Depleted"}</span>
                        </>
                      )}
                    </button>
                    
                    <button 
                      onClick={() => setIsDetailModalOpen(false)}
                      className="px-8 py-5 border border-white/10 hover:bg-white/5 transition-all font-mono text-xs uppercase tracking-widest rounded-lg"
                    >
                      CLOSE
                    </button>
                  </div>
                </div>
                
                {/* Decorative UI elements */}
                <div className="absolute bottom-4 right-4 flex gap-1 opacity-20">
                   {[...Array(5)].map((_, i) => <div key={i} className="w-1 h-3 bg-white skew-x-12"></div>)}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-f1-black/95 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, rotateY: 10 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              exit={{ opacity: 0, scale: 0.9, rotateY: -10 }}
              className="relative bg-f1-black border border-white/10 w-full max-w-xl overflow-hidden shadow-2xl"
            >
              <div className="bg-f1-red h-2 w-full"></div>
              <div className="p-8 text-white">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="font-display font-black text-3xl uppercase italic">
                    {editingBook ? "Edit" : "Register"} <span className="text-f1-red">Component</span>
                  </h2>
                  <button onClick={() => setIsModalOpen(false)} className="hover:text-f1-red transition-colors">
                    <X />
                  </button>
                </div>
                
                <form onSubmit={handleSaveBook} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">Book Title</label>
                      <input 
                        name="title" 
                        defaultValue={editingBook?.title || ""} 
                        required
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-semibold transition-all text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">Cover Image URL</label>
                      <input 
                        name="cover" 
                        defaultValue={editingBook?.cover || ""} 
                        placeholder="https://images.unsplash.com/..."
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-semibold transition-all text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">Author / Publisher</label>
                      <input 
                        name="author" 
                        defaultValue={editingBook?.author || ""} 
                        required
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-semibold transition-all text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">ISBN Reference</label>
                      <input 
                        name="isbn" 
                        defaultValue={editingBook?.isbn || ""} 
                        required
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-semibold transition-all text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">Unit Quantity</label>
                      <input 
                        type="number" 
                        name="quantity" 
                        defaultValue={editingBook?.quantity || 1} 
                        min="0"
                        required
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-bold text-xl transition-all text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">Asset Value (₹)</label>
                      <input 
                        type="number"
                        name="amount" 
                        defaultValue={editingBook?.amount || 0} 
                        required
                        min="0"
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-semibold transition-all text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">Category / Discipline</label>
                      <select 
                        name="category" 
                        defaultValue={editingBook?.category || "Computer Science"}
                        className="w-full bg-white/5 border-b-2 border-white/10 focus:border-f1-red outline-none p-3 font-semibold transition-all text-white appearance-none"
                      >
                        <option className="bg-f1-black">Computer Science</option>
                        <option className="bg-f1-black">Mathematics</option>
                        <option className="bg-f1-black">Physics</option>
                        <option className="bg-f1-black">Literature</option>
                        <option className="bg-f1-black">Economics</option>
                        <option className="bg-f1-black">Humanities</option>
                      </select>
                    </div>
                    {role === "ADMIN" && (
                      <div className="md:col-span-2">
                        <label className="block text-[10px] font-mono text-f1-red uppercase mb-1">Specialized Skill Requirement</label>
                        <input 
                          name="specializedSkill" 
                          defaultValue={editingBook?.specializedSkill || ""} 
                          placeholder="e.g. Telemetry Analysis, Protocol Override"
                          className="w-full bg-white/5 border-b-2 border-f1-red/20 focus:border-f1-red outline-none p-4 font-display font-black uppercase italic transition-all text-white placeholder:text-white/20"
                        />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-4 pt-6 border-t border-white/5">
                    <button type="submit" className="f1-button-red flex-1">
                      <span className="skew-x-12">{editingBook ? "Confirm Modification" : "Add to Inventory"}</span>
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setIsModalOpen(false)}
                      className="f1-button-blue flex-1"
                    >
                      <span className="skew-x-12">Cancel Mission</span>
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-f1-black text-white py-12 px-4 md:px-12 mt-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-12">
          <div className="max-w-sm">
            <span className="font-display font-black text-3xl italic uppercase leading-none mb-6 block">
              Kle <span className="text-f1-red">Library</span>
            </span>
            <p className="text-white/40 text-sm leading-relaxed">
              Powering the next generation of scholars with extreme data precision. The campus standard for high-performance knowledge inventory.
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-12 md:gap-24">
            <div>
              <h4 className="font-display font-bold uppercase text-xs tracking-widest text-f1-red mb-4">Portals</h4>
              <ul className="space-y-2 text-sm text-white/60">
                <li onClick={() => setView("GRID")} className="hover:text-white cursor-pointer transition-colors">Student Grid</li>
                <li onClick={() => setView("PORTAL")} className="hover:text-white cursor-pointer transition-colors">Paddock Access</li>
                <li onClick={() => {
                  if (role !== "ADMIN") alert("Administrative clearance required. Please re-authenticate at terminal.");
                  setView("PORTAL");
                }} className="hover:text-white cursor-pointer transition-colors">Safety Car (Admin)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-bold uppercase text-xs tracking-widest text-f1-red mb-4">Assets</h4>
              <ul className="space-y-2 text-sm text-white/60">
                <li className="hover:text-white cursor-pointer transition-colors">Technical Specs</li>
                <li className="hover:text-white cursor-pointer transition-colors">Race History</li>
                <li className="hover:text-white cursor-pointer transition-colors">Telemetry Guides</li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] text-white/30 font-mono uppercase tracking-[0.2em]">
          <span>© 2026 KLE HIGH PERFORMANCE SYSTEMS. ALL RIGHTS RESERVED.</span>
          <div className="flex gap-4">
            <span className="hover:text-white cursor-pointer">Privacy Policy</span>
            <span className="hover:text-white cursor-pointer">Terms of Service</span>
            <span className="hover:text-white cursor-pointer">Contact Pit Wall</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

const styles = `
.outline-text {
  -webkit-text-stroke: 1px rgba(255, 255, 255, 0.2);
  color: transparent;
}
.text-glow-blue:hover {
  text-shadow: 0 0 20px rgba(59, 130, 246, 0.8);
  color: rgba(59, 130, 246, 0.5);
}
.color-pulse {
  animation: color-pulse 4s infinite;
}
.pulse-slow {
  animation: pulse-slow 3s ease-in-out infinite;
}
@keyframes pulse-slow {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}
@keyframes color-pulse {
  0%, 100% { color: #fff; text-shadow: 0 0 10px rgba(59, 130, 246, 0.5); }
  50% { color: #3b82f6; text-shadow: 0 0 20px rgba(59, 130, 246, 0.8); }
}
.neon-border-red {
  box-shadow: 0 0 10px rgba(225,6,0,0.3);
}
.neon-border-blue {
  box-shadow: 0 0 10px rgba(59,130,246,0.3);
}
.neon-shadow-blue {
  box-shadow: 0 0 30px rgba(59, 130, 246, 0.2);
}
.neon-shadow-red {
  box-shadow: 0 0 30px rgba(225, 6, 0, 0.2);
}
.scanline {
  width: 100%;
  height: 2px;
  background: rgba(255, 255, 255, 0.05);
  position: absolute;
  top: 0;
  left: 0;
  animation: scanline 8s linear infinite;
  pointer-events: none;
  z-index: 100;
}
@keyframes scanline {
  0% { top: 0; }
  100% { top: 100%; }
}
`;

if (typeof document !== "undefined") {
  const styleSheet = document.createElement("style");
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}
