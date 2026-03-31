/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, createContext, useContext } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Link, 
  useNavigate,
  useLocation
} from 'react-router-dom';
import { 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  setDoc,
  getDoc,
  serverTimestamp,
  where
} from 'firebase/firestore';
import { 
  auth, 
  db, 
  signInWithGoogle, 
  logout 
} from './firebase';
import { 
  LayoutGrid, 
  Lightbulb, 
  Rocket, 
  DollarSign, 
  Globe, 
  ChevronRight, 
  Star, 
  CheckCircle2, 
  Plus, 
  Search, 
  Menu, 
  X,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  TrendingUp,
  Mail,
  Instagram,
  Twitter,
  Linkedin,
  Facebook
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utilities ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface Idea {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  authorId: string;
  authorName: string;
  createdAt: any;
  status: 'active' | 'sold' | 'pending';
}

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  isPremium: boolean;
  createdAt: any;
}

// --- Translations ---
const translations = {
  en: {
    nav: {
      home: "Home",
      explore: "Explore",
      submit: "Submit Idea",
      pricing: "Pricing",
      contact: "Contact",
      login: "Sign In",
      logout: "Sign Out",
    },
    hero: {
      title: "Turn Your Ideas Into Income",
      subtitle: "The global marketplace for innovators, dreamers, and digital creators to showcase and sell their next big breakthrough.",
      cta: "Start Selling",
      explore: "Explore Ideas",
    },
    howItWorks: {
      title: "How It Works",
      steps: [
        { title: "Upload", desc: "Share your unique idea or digital product with the world." },
        { title: "Showcase", desc: "Our platform highlights your innovation to potential buyers." },
        { title: "Sell", desc: "Securely negotiate and finalize deals with interested parties." },
        { title: "Earn", desc: "Receive your payments directly and grow your legacy." },
      ]
    },
    categories: {
      title: "Browse Categories",
      tech: "Tech",
      business: "Business",
      creative: "Creative",
      innovation: "Innovation",
    },
    featured: {
      title: "Featured Innovations",
      viewAll: "View All Ideas",
    },
    pricing: {
      title: "Simple Pricing",
      free: {
        name: "Basic",
        price: "$0",
        features: ["3 Listings", "Basic Support", "Standard Commission"],
      },
      premium: {
        name: "Premium",
        price: "$19/mo",
        features: ["Unlimited Listings", "Priority Support", "Lower Commission", "Featured Placement"],
      }
    },
    submit: {
      title: "Submit Your Idea",
      form: {
        title: "Idea Title",
        desc: "Detailed Description",
        price: "Price (USD)",
        category: "Category",
        submit: "Post Idea",
      }
    },
    footer: {
      about: "Pazy Innovate is the bridge between brilliant minds and the resources they need to scale.",
      rights: "All rights reserved.",
    }
  },
  sw: {
    nav: {
      home: "Nyumbani",
      explore: "Gundua",
      submit: "Wasilisha Wazo",
      pricing: "Bei",
      contact: "Wasiliana",
      login: "Ingia",
      logout: "Toka",
    },
    hero: {
      title: "Geuza Mawazo Yako Kuwa Mapato",
      subtitle: "Soko la kimataifa kwa wavumbuzi, waotaji, na wabunifu wa kidijitali kuonyesha na kuuza mafanikio yao makubwa yajayo.",
      cta: "Anza Kuuza",
      explore: "Gundua Mawazo",
    },
    howItWorks: {
      title: "Jinsi Inavyofanya Kazi",
      steps: [
        { title: "Pakia", desc: "Shiriki wazo lako la kipekee au bidhaa ya kidijitali na ulimwengu." },
        { title: "Onyesha", desc: "Jukwaa letu linaangazia uvumbuzi wako kwa wanunuzi watarajiwa." },
        { title: "Uza", desc: "Mazungumzo salama na kukamilisha mikataba na wahusika wanaovutiwa." },
        { title: "Pata", desc: "Pokea malipo yako moja kwa moja na kukuza urithi wako." },
      ]
    },
    categories: {
      title: "Vinjari Vitengo",
      tech: "Teknolojia",
      business: "Biashara",
      creative: "Ubunifu",
      innovation: "Uvumbuzi",
    },
    featured: {
      title: "Uvumbuzi Ulioangaziwa",
      viewAll: "Tazama Mawazo Yote",
    },
    pricing: {
      title: "Bei Rahisi",
      free: {
        name: "Msingi",
        price: "$0",
        features: ["Orodha 3", "Msaada wa Msingi", "Tume ya Kawaida"],
      },
      premium: {
        name: "Premium",
        price: "$19/mwezi",
        features: ["Orodha Isiyo na Kikomo", "Msaada wa Kipaumbele", "Tume ya Chini", "Nafasi Iliyoangaziwa"],
      }
    },
    submit: {
      title: "Wasilisha Wazo Lako",
      form: {
        title: "Kichwa cha Wazo",
        desc: "Maelezo ya Kina",
        price: "Bei (USD)",
        category: "Kitengo",
        submit: "Tuma Wazo",
      }
    },
    footer: {
      about: "Pazy Innovate ni daraja kati ya akili zenye kipaji na rasilimali wanazohitaji ili kukua.",
      rights: "Haki zote zimehifadhiwa.",
    }
  }
};

// --- Context ---
const AppContext = createContext<{
  lang: 'en' | 'sw';
  setLang: (l: 'en' | 'sw') => void;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  t: typeof translations.en;
}>({
  lang: 'en',
  setLang: () => {},
  user: null,
  profile: null,
  loading: true,
  t: translations.en,
});

const useApp = () => useContext(AppContext);

// --- Components ---

const Navbar = () => {
  const { lang, setLang, user, profile, t } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: t.nav.home, path: "/" },
    { name: t.nav.explore, path: "/explore" },
    { name: t.nav.pricing, path: "/pricing" },
    { name: t.nav.contact, path: "/contact" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Rocket className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">Pazy Innovate</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              <Link 
                key={link.path} 
                to={link.path}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-blue-600",
                  location.pathname === link.path ? "text-blue-600" : "text-slate-600"
                )}
              >
                {link.name}
              </Link>
            ))}
            
            <button 
              onClick={() => setLang(lang === 'en' ? 'sw' : 'en')}
              className="flex items-center space-x-1 text-sm font-medium text-slate-600 hover:text-blue-600"
            >
              <Globe className="w-4 h-4" />
              <span>{lang === 'en' ? 'SW' : 'EN'}</span>
            </button>

            {user ? (
              <div className="flex items-center space-x-4">
                <Link to="/submit" className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition-all shadow-sm shadow-blue-200">
                  {t.nav.submit}
                </Link>
                <button onClick={logout} className="text-slate-600 hover:text-red-600 transition-colors">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={signInWithGoogle}
                className="bg-slate-900 text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-slate-800 transition-all"
              >
                {t.nav.login}
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-4">
            <button onClick={() => setLang(lang === 'en' ? 'sw' : 'en')} className="text-slate-600">
              <Globe className="w-5 h-5" />
            </button>
            <button onClick={() => setIsOpen(!isOpen)} className="text-slate-900">
              {isOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-slate-100 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              {navLinks.map((link) => (
                <Link 
                  key={link.path} 
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className="block px-3 py-2 text-base font-medium text-slate-600 hover:text-blue-600 hover:bg-slate-50 rounded-md"
                >
                  {link.name}
                </Link>
              ))}
              {user ? (
                <>
                  <Link 
                    to="/submit" 
                    onClick={() => setIsOpen(false)}
                    className="block px-3 py-2 text-base font-medium text-blue-600"
                  >
                    {t.nav.submit}
                  </Link>
                  <button 
                    onClick={() => { logout(); setIsOpen(false); }}
                    className="block w-full text-left px-3 py-2 text-base font-medium text-red-600"
                  >
                    {t.nav.logout}
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => { signInWithGoogle(); setIsOpen(false); }}
                  className="block w-full text-left px-3 py-2 text-base font-medium text-slate-900"
                >
                  {t.nav.login}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Hero = () => {
  const { t } = useApp();
  return (
    <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100/50 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-100/50 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase bg-blue-50 text-blue-600 mb-6 border border-blue-100">
            Now Live Internationally
          </span>
          <h1 className="text-5xl lg:text-7xl font-extrabold text-slate-900 tracking-tight mb-8 leading-[1.1]">
            {t.hero.title.split(' ').map((word, i) => (
              <span key={i} className={i === 3 ? "text-blue-600" : ""}>{word} </span>
            ))}
          </h1>
          <p className="max-w-2xl mx-auto text-lg lg:text-xl text-slate-600 mb-10 leading-relaxed">
            {t.hero.subtitle}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/submit" className="w-full sm:w-auto bg-blue-600 text-white px-8 py-4 rounded-full text-lg font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 flex items-center justify-center group">
              {t.hero.cta}
              <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/explore" className="w-full sm:w-auto bg-white text-slate-900 border border-slate-200 px-8 py-4 rounded-full text-lg font-semibold hover:bg-slate-50 transition-all flex items-center justify-center">
              {t.hero.explore}
            </Link>
          </div>
        </motion.div>

        {/* Stats / Trust */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="mt-20 pt-10 border-t border-slate-100 flex flex-wrap justify-center gap-12 lg:gap-24"
        >
          <div className="text-center">
            <div className="text-3xl font-bold text-slate-900">10k+</div>
            <div className="text-sm text-slate-500 uppercase tracking-wider font-medium">Innovators</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-slate-900">$2.5M+</div>
            <div className="text-sm text-slate-500 uppercase tracking-wider font-medium">Sales Volume</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-slate-900">45+</div>
            <div className="text-sm text-slate-500 uppercase tracking-wider font-medium">Countries</div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const HowItWorks = () => {
  const { t } = useApp();
  const icons = [Plus, LayoutGrid, Rocket, DollarSign];

  return (
    <section className="py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-4">{t.howItWorks.title}</h2>
          <div className="w-20 h-1.5 bg-blue-600 mx-auto rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {t.howItWorks.steps.map((step, i) => {
            const Icon = icons[i];
            return (
              <div key={i} className="relative group">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 h-full">
                  <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-blue-600 transition-colors">
                    <Icon className="w-7 h-7 text-blue-600 group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">{step.title}</h3>
                  <p className="text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
                {i < 3 && (
                  <div className="hidden lg:block absolute top-1/2 -right-4 -translate-y-1/2 z-10">
                    <ChevronRight className="w-8 h-8 text-slate-200" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const IdeaCard = ({ idea }: { idea: Idea, key?: string }) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all overflow-hidden group"
    >
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full uppercase tracking-wider">
            {idea.category}
          </span>
          <span className="text-lg font-bold text-slate-900">${idea.price}</span>
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">{idea.title}</h3>
        <p className="text-slate-600 text-sm line-clamp-3 mb-6 leading-relaxed">
          {idea.description}
        </p>
        <div className="flex items-center justify-between pt-4 border-t border-slate-50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
              <UserIcon className="w-4 h-4 text-slate-400" />
            </div>
            <span className="text-xs font-medium text-slate-500">{idea.authorName}</span>
          </div>
          <button className="text-blue-600 font-semibold text-sm flex items-center hover:translate-x-1 transition-transform">
            View Details <ChevronRight className="ml-1 w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const Home = () => {
  const { t } = useApp();
  const [featured, setFeatured] = useState<Idea[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'ideas'), orderBy('createdAt', 'desc'), where('status', '==', 'active'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        // Seed some initial data if empty
        const initialIdeas = [
          {
            title: "Solar-Powered Water Purifier",
            description: "A portable, low-cost device that uses solar energy to purify water for rural communities.",
            price: 150,
            category: "Innovation",
            authorId: "system",
            authorName: "Pazy Team",
            createdAt: serverTimestamp(),
            status: "active"
          },
          {
            title: "AI Business Strategy Generator",
            description: "A digital tool that uses advanced LLMs to generate 5-year business plans based on market trends.",
            price: 49,
            category: "Business",
            authorId: "system",
            authorName: "Pazy Team",
            createdAt: serverTimestamp(),
            status: "active"
          },
          {
            title: "Eco-Friendly Packaging Material",
            description: "A biodegradable alternative to plastic wrap made from seaweed extracts.",
            price: 25,
            category: "Creative",
            authorId: "system",
            authorName: "Pazy Team",
            createdAt: serverTimestamp(),
            status: "active"
          }
        ];
        initialIdeas.forEach(idea => addDoc(collection(db, 'ideas'), idea));
      }
      const ideas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Idea));
      setFeatured(ideas.slice(0, 6));
    });
    return unsubscribe;
  }, []);

  return (
    <main>
      <Hero />
      <HowItWorks />
      
      {/* Featured Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4">
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-4">{t.featured.title}</h2>
              <p className="text-slate-600">Discover the latest breakthroughs from our global community.</p>
            </div>
            <Link to="/explore" className="text-blue-600 font-bold flex items-center hover:underline">
              {t.featured.viewAll} <ChevronRight className="ml-1 w-5 h-5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featured.length > 0 ? (
              featured.map(idea => <IdeaCard key={idea.id} idea={idea} />)
            ) : (
              // Skeleton/Empty State
              [1, 2, 3].map(i => (
                <div key={i} className="h-64 bg-slate-50 rounded-3xl animate-pulse" />
              ))
            )}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-24 bg-slate-900 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-blue-600/10 blur-[100px] -z-0" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <h2 className="text-3xl lg:text-4xl font-bold mb-16 text-center">{t.categories.title}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { name: t.categories.tech, icon: Rocket, color: "bg-blue-500" },
              { name: t.categories.business, icon: TrendingUp, color: "bg-emerald-500" },
              { name: t.categories.creative, icon: Lightbulb, color: "bg-amber-500" },
              { name: t.categories.innovation, icon: ShieldCheck, color: "bg-purple-500" },
            ].map((cat, i) => (
              <div key={i} className="group cursor-pointer">
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-8 rounded-3xl hover:bg-white/10 transition-all text-center">
                  <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 transition-transform group-hover:scale-110", cat.color)}>
                    <cat.icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold">{cat.name}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-16 text-center">Trusted by Global Innovators</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { name: "Sarah J.", role: "Tech Founder", text: "Pazy Innovate helped me find the perfect seed idea for my next SaaS. The process was seamless and secure." },
              { name: "Michael K.", role: "Digital Artist", text: "I sold my first digital innovation within 48 hours. The global reach of this platform is incredible." },
              { name: "Elena R.", role: "Business Strategist", text: "The quality of ideas here is top-notch. It's like a goldmine for anyone looking to invest in the future." },
            ].map((t, i) => (
              <div key={i} className="bg-slate-50 p-8 rounded-3xl border border-slate-100">
                <div className="flex text-amber-400 mb-4">
                  {[1, 2, 3, 4, 5].map(s => <Star key={s} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="text-slate-600 italic mb-6">"{t.text}"</p>
                <div className="font-bold text-slate-900">{t.name}</div>
                <div className="text-sm text-slate-500">{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-blue-600 rounded-[3rem] p-12 lg:p-20 text-center text-white relative overflow-hidden shadow-2xl shadow-blue-200">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent" />
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 relative z-10">Ready to Scale Your Vision?</h2>
            <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto relative z-10">Join thousands of creators who are turning their brilliance into a global business.</p>
            <Link to="/submit" className="inline-flex items-center bg-white text-blue-600 px-10 py-5 rounded-full text-xl font-bold hover:bg-blue-50 transition-all relative z-10">
              Get Started Now <ChevronRight className="ml-2 w-6 h-6" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

const Explore = () => {
  const { t } = useApp();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'ideas'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        // Seed some initial data if empty
        const initialIdeas = [
          {
            title: "Solar-Powered Water Purifier",
            description: "A portable, low-cost device that uses solar energy to purify water for rural communities.",
            price: 150,
            category: "Innovation",
            authorId: "system",
            authorName: "Pazy Team",
            createdAt: serverTimestamp(),
            status: "active"
          },
          {
            title: "AI Business Strategy Generator",
            description: "A digital tool that uses advanced LLMs to generate 5-year business plans based on market trends.",
            price: 49,
            category: "Business",
            authorId: "system",
            authorName: "Pazy Team",
            createdAt: serverTimestamp(),
            status: "active"
          },
          {
            title: "Eco-Friendly Packaging Material",
            description: "A biodegradable alternative to plastic wrap made from seaweed extracts.",
            price: 25,
            category: "Creative",
            authorId: "system",
            authorName: "Pazy Team",
            createdAt: serverTimestamp(),
            status: "active"
          }
        ];
        initialIdeas.forEach(idea => addDoc(collection(db, 'ideas'), idea));
      }
      setIdeas(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Idea)));
    });
    return unsubscribe;
  }, []);

  const filteredIdeas = ideas.filter(idea => {
    const matchesFilter = filter === 'All' || idea.category === filter;
    const matchesSearch = idea.title.toLowerCase().includes(search.toLowerCase()) || 
                          idea.description.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="pt-32 pb-24 min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">{t.nav.explore}</h1>
          <p className="text-slate-600">Discover innovations across all categories.</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 mb-12">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search ideas..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {['All', 'Tech', 'Business', 'Creative', 'Innovation'].map(cat => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={cn(
                  "px-6 py-4 rounded-2xl text-sm font-bold transition-all",
                  filter === cat ? "bg-blue-600 text-white shadow-lg shadow-blue-200" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredIdeas.map(idea => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

const SubmitIdea = () => {
  const { t, user, profile } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: 'Tech'
  });

  if (!user) {
    return (
      <div className="pt-48 pb-24 text-center">
        <div className="max-w-md mx-auto bg-white p-12 rounded-[2.5rem] border border-slate-100 shadow-xl">
          <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <Rocket className="w-10 h-10 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Join the Community</h2>
          <p className="text-slate-600 mb-8">Please sign in to submit your brilliant ideas and start selling.</p>
          <button 
            onClick={signInWithGoogle}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'ideas'), {
        ...formData,
        price: parseFloat(formData.price),
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Anonymous',
        createdAt: serverTimestamp(),
        status: 'active'
      });
      navigate('/explore');
    } catch (err) {
      console.error(err);
      alert("Error submitting idea. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-32 pb-24 bg-slate-50 min-h-screen">
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white p-8 lg:p-12 rounded-[2.5rem] border border-slate-100 shadow-xl">
          <h1 className="text-3xl font-bold text-slate-900 mb-8">{t.submit.title}</h1>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t.submit.form.title}</label>
              <input 
                required
                type="text" 
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="e.g. AI-Powered Sustainable Farming App"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t.submit.form.desc}</label>
              <textarea 
                required
                rows={6}
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="Explain your innovation in detail..."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">{t.submit.form.price}</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input 
                    required
                    type="number" 
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: e.target.value})}
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    placeholder="299"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">{t.submit.form.category}</label>
                <select 
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none"
                >
                  <option>Tech</option>
                  <option>Business</option>
                  <option>Creative</option>
                  <option>Innovation</option>
                </select>
              </div>
            </div>
            <button 
              disabled={loading}
              type="submit" 
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50"
            >
              {loading ? "Processing..." : t.submit.form.submit}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const Pricing = () => {
  const { t } = useApp();
  return (
    <div className="pt-32 pb-24 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">{t.pricing.title}</h1>
          <p className="text-slate-600">Choose the plan that fits your ambition.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Basic */}
          <div className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-xl relative overflow-hidden">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">{t.pricing.free.name}</h3>
            <div className="text-4xl font-extrabold text-slate-900 mb-8">{t.pricing.free.price}</div>
            <ul className="space-y-4 mb-10">
              {t.pricing.free.features.map((f, i) => (
                <li key={i} className="flex items-center text-slate-600">
                  <CheckCircle2 className="w-5 h-5 text-blue-600 mr-3" />
                  {f}
                </li>
              ))}
            </ul>
            <button className="w-full py-4 rounded-2xl border-2 border-slate-200 text-slate-900 font-bold hover:bg-slate-50 transition-all">
              Current Plan
            </button>
          </div>

          {/* Premium */}
          <div className="bg-slate-900 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl relative overflow-hidden text-white">
            <div className="absolute top-0 right-0 px-6 py-2 bg-blue-600 text-xs font-bold uppercase tracking-widest rounded-bl-2xl">
              Most Popular
            </div>
            <h3 className="text-2xl font-bold mb-2">{t.pricing.premium.name}</h3>
            <div className="text-4xl font-extrabold mb-8">{t.pricing.premium.price}</div>
            <ul className="space-y-4 mb-10">
              {t.pricing.premium.features.map((f, i) => (
                <li key={i} className="flex items-center text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-blue-500 mr-3" />
                  {f}
                </li>
              ))}
            </ul>
            <button className="w-full py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20">
              Upgrade Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const Contact = () => {
  const { t } = useApp();
  return (
    <div className="pt-32 pb-24 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-6">{t.nav.contact}</h1>
            <p className="text-lg text-slate-600 mb-12 leading-relaxed">
              Have questions about selling your idea or need technical support? Our global team is here to help you 24/7.
            </p>
            
            <div className="space-y-8">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center flex-shrink-0">
                  <Mail className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Email Us</h4>
                  <p className="text-slate-600">support@pazyinnovate.com</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center flex-shrink-0">
                  <Globe className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Global HQ</h4>
                  <p className="text-slate-600">Innovation Hub, Silicon Valley & Nairobi</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-8 lg:p-12 rounded-[2.5rem] border border-slate-100 shadow-xl">
            <form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Name</label>
                  <input type="text" className="w-full px-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Email</label>
                  <input type="email" className="w-full px-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Message</label>
                <textarea rows={5} className="w-full px-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <button className="w-full bg-slate-900 text-white py-5 rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all">
                Send Message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

const Footer = () => {
  const { t } = useApp();
  return (
    <footer className="bg-slate-50 pt-20 pb-10 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 lg:col-span-1">
            <Link to="/" className="flex items-center space-x-2 mb-6">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Rocket className="text-white w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-slate-900 tracking-tight">Pazy Innovate</span>
            </Link>
            <p className="text-slate-500 leading-relaxed">
              {t.footer.about}
            </p>
          </div>
          
          <div>
            <h4 className="font-bold text-slate-900 mb-6">Platform</h4>
            <ul className="space-y-4 text-slate-500">
              <li><Link to="/explore" className="hover:text-blue-600 transition-colors">Explore Ideas</Link></li>
              <li><Link to="/submit" className="hover:text-blue-600 transition-colors">Submit Innovation</Link></li>
              <li><Link to="/pricing" className="hover:text-blue-600 transition-colors">Pricing Plans</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-6">Company</h4>
            <ul className="space-y-4 text-slate-500">
              <li><Link to="/contact" className="hover:text-blue-600 transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-blue-600 transition-colors">Careers</Link></li>
              <li><Link to="/contact" className="hover:text-blue-600 transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-6">Connect</h4>
            <div className="flex space-x-4">
              {[Instagram, Twitter, Linkedin, Facebook].map((Icon, i) => (
                <a key={i} href="#" className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-600 transition-all">
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
        
        <div className="pt-8 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-400 text-sm">
            © 2026 Pazy Innovate. {t.footer.rights}
          </p>
          <div className="flex space-x-6 text-sm text-slate-400">
            <a href="#" className="hover:text-slate-600">Privacy Policy</a>
            <a href="#" className="hover:text-slate-600">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

// --- Main App ---

export default function App() {
  const [lang, setLang] = useState<'en' | 'sw'>('en');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Sync profile
        const userDoc = doc(db, 'users', u.uid);
        const snap = await getDoc(userDoc);
        if (!snap.exists()) {
          const newProfile = {
            uid: u.uid,
            displayName: u.displayName || 'User',
            email: u.email || '',
            photoURL: u.photoURL || '',
            isPremium: false,
            createdAt: serverTimestamp(),
          };
          await setDoc(userDoc, newProfile);
          setProfile(newProfile as any);
        } else {
          setProfile(snap.data() as UserProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = {
    lang,
    setLang,
    user,
    profile,
    loading,
    t: translations[lang],
  };

  return (
    <AppContext.Provider value={value}>
      <Router>
        <div className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-900">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/submit" element={<SubmitIdea />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
          <Footer />
        </div>
      </Router>
    </AppContext.Provider>
  );
}
