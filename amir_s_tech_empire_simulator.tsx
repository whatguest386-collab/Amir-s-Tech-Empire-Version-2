import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, Cpu, Users, Zap, Award, Sparkles, 
  Coffee, Globe, Database, Radio, Play, RotateCcw,
  Volume2, VolumeX, Rocket, Flame, Code, Save, Cloud, CloudOff,
  Copy, Download, Upload, X, Check
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';

// --- SOUND ENGINE (Web Audio API) ---
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playClick() {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  playBuy() {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.setValueAtTime(600, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  playPowerup() {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(1200, this.ctx.currentTime + 0.4);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.4);
  }

  playPrestige() {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + 0.8);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.0);

    osc.start();
    osc.stop(this.ctx.currentTime + 1.0);
  }

  playCosmic() {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1500, this.ctx.currentTime + 1.2);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.2);

    osc.start();
    osc.stop(this.ctx.currentTime + 1.2);
  }
}

const sounds = new SoundEngine();

// --- FIREBASE INITIALIZATION CONFIGS ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

let app, auth, db;
if (firebaseConfig) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) {
    console.warn("Firebase config block detected but failed to initialize. Falling back to LocalStorage.");
  }
}

// --- MASTER BASE UPGRADES DATA ---
const BASE_UPGRADES = [
  { 
    id: 'click_opt', 
    name: 'Mechanical Keyboard Upgrade', 
    description: 'Increases Amir’s clicking power significantly.', 
    cost: 15, 
    count: 0, 
    effect: (c) => c + 1, 
    type: 'click', 
    icon: Code 
  },
  { 
    id: 'auto_copilot', 
    name: 'AI Co-Pilot Plugin', 
    description: 'Generates passive codes in the background.', 
    cost: 50, 
    count: 0, 
    bps: 1, 
    type: 'passive', 
    icon: Cpu 
  },
  { 
    id: 'caffeine_drip', 
    name: 'Energy Drink Subscription', 
    description: 'Enhances cognitive capabilities and click multiplier.', 
    cost: 250, 
    count: 0, 
    effect: (c) => c * 1.4, 
    type: 'click', 
    icon: Coffee 
  },
  { 
    id: 'junior_dev', 
    name: 'Hire Junior Developer', 
    description: 'Amir delegates basic coding tasks to energetic juniors.', 
    cost: 600, 
    count: 0, 
    bps: 8, 
    type: 'passive', 
    icon: Users 
  },
  { 
    id: 'office_hq', 
    name: 'Silicon Valley R&D Lab', 
    description: 'Establish a premium hub for Amir’s collaborative coding team.', 
    cost: 2000, 
    count: 0, 
    bps: 25, 
    type: 'passive', 
    icon: Globe 
  },
  { 
    id: 'server_rack', 
    name: 'Garage Server Rack', 
    description: 'Hosts high-intensity automated scripts and models.', 
    cost: 6500, 
    count: 0, 
    bps: 75, 
    type: 'passive', 
    icon: Database 
  },
  { 
    id: 'micro_fusion', 
    name: 'Micro-Fusion Core', 
    description: 'Powers server clusters directly with zero grid-line latency.', 
    cost: 15000, 
    count: 0, 
    bps: 200, 
    type: 'passive', 
    icon: Flame 
  },
  { 
    id: 'neural_link', 
    name: 'Neural Keyboard Interface', 
    description: 'Direct brain-to-code feedback loop to massively expand clicking power.', 
    cost: 22000, 
    count: 0, 
    effect: (c) => c * 1.8, 
    type: 'click', 
    icon: Zap 
  },
  { 
    id: 'quantum_sim', 
    name: 'Quantum Compiler Node', 
    description: 'Bends localized spacetime to compile code instantaneously.', 
    cost: 45000, 
    count: 0, 
    bps: 550, 
    type: 'passive', 
    icon: Radio 
  },
  { 
    id: 'holographic_deck', 
    name: 'Holographic UI Matrix', 
    description: 'Enables Amir to compile nested scripts in 3D using fluid air gestures.', 
    cost: 100000, 
    count: 0, 
    effect: (c) => c * 2.0, 
    type: 'click', 
    icon: Globe 
  },
  { 
    id: 'orbital_dc', 
    name: 'Sub-Orbital Satellite Link', 
    description: 'A dedicated orbital data array to bypass land-line latency barriers.', 
    cost: 180000, 
    count: 0, 
    bps: 2400, 
    type: 'passive', 
    icon: Rocket 
  },
  { 
    id: 'planetary_grid', 
    name: 'Planetary Mesh Network', 
    description: 'Harnesses planetary excess computing power for automated builds.', 
    cost: 750000, 
    count: 0, 
    bps: 12000, 
    type: 'passive', 
    icon: Globe 
  },
  { 
    id: 'dark_matter', 
    name: 'Dark Matter Mainframe', 
    description: 'Utilizes non-baryonic particle cycles to trigger automated system builds.', 
    cost: 2200000, 
    count: 0, 
    bps: 40000, 
    type: 'passive', 
    icon: Database 
  },
  { 
    id: 'dyson_swarm', 
    name: 'Dyson Swarm Sphere', 
    description: 'Wraps the local star in logic engines running pure state simulators.', 
    cost: 7500000, 
    count: 0, 
    bps: 140000, 
    type: 'passive', 
    icon: RotateCcw 
  },
  { 
    id: 'multiverse_cluster', 
    name: 'Interdimensional Data Cluster', 
    description: 'Bridges physical realities to siphon logic cycles from empty universes.', 
    cost: 35000000, 
    count: 0, 
    bps: 850000, 
    type: 'passive', 
    icon: Sparkles 
  },
  { 
    id: 'time_dilation', 
    name: 'Time-Dilation Simulation Loop', 
    description: 'Manipulates localized relativity to run years of simulations in a microsecond.', 
    cost: 180000000, 
    count: 0, 
    bps: 6000000, 
    type: 'passive', 
    icon: Award 
  },
  { 
    id: 'subspace_thoughts', 
    name: 'Subspace Synaptic Link', 
    description: 'Folded synaptic dimensions deliver click inputs faster than the speed of light.', 
    cost: 500000000, 
    count: 0, 
    effect: (c) => c * 2.5, 
    type: 'click', 
    icon: Zap 
  },
  { 
    id: 'galactic_core', 
    name: 'Galactic Core Super-Processor', 
    description: 'An automated planetary-scale computer wrapping around the galactic center.', 
    cost: 1500000000, 
    count: 0, 
    bps: 55000000, 
    type: 'passive', 
    icon: Cpu 
  },
  { 
    id: 'simulation_singularity', 
    name: 'Reality Forge Singularity', 
    description: 'Amir compiles entire virtual pocket universes that return data cycles.', 
    cost: 10000000000, 
    count: 0, 
    bps: 500000000, 
    type: 'passive', 
    icon: Sparkles 
  },
  { 
    id: 'cosmic_string', 
    name: 'Cosmic String Logic Harness', 
    description: 'Harnesses fundamental cosmic strings to process multi-dimensional variables instantly.', 
    cost: 200000000000, 
    count: 0, 
    bps: 12000000000, 
    type: 'passive', 
    icon: RotateCcw 
  },
  { 
    id: 'chronal_repository', 
    name: 'Chronal Repository Array', 
    description: 'Siphons idle computing power from past timeline branches to run automation.', 
    cost: 1000000000000, 
    count: 0, 
    bps: 80000000000, 
    type: 'passive', 
    icon: Award 
  },
  { 
    id: 'superstring_key', 
    name: 'Superstring Keyboard Plucker', 
    description: 'Plucks the strings of reality directly to write libraries of code with one click.', 
    cost: 5000000000000, 
    count: 0, 
    effect: (c) => c * 3.0, 
    type: 'click', 
    icon: Zap 
  },
  { 
    id: 'entropy_inverter', 
    name: 'Entropy Inversion Grid', 
    description: 'Reverses server heat dissipation entropy into pure, free computational energy loops.', 
    cost: 25000000000000, 
    count: 0, 
    bps: 2200000000000, 
    type: 'passive', 
    icon: Flame 
  },
  { 
    id: 'multiverse_hub', 
    name: 'Omniversal Gateway Hub', 
    description: 'Coordinates computing grids across thousands of alternative parallel tech empires.', 
    cost: 150000000000000, 
    count: 0, 
    bps: 18000000000000, 
    type: 'passive', 
    icon: Sparkles 
  },
  { 
    id: 'dimensional_fold', 
    name: 'Dimensional Fold Processor', 
    description: 'Folds localized space coordinates to bypass processing distances entirely.', 
    cost: 1000000000000000, 
    count: 0, 
    bps: 150000000000000, 
    type: 'passive', 
    icon: Rocket 
  }
];

const LOCAL_STORAGE_KEY = "amirs_tech_empire_v2_local_save";
const COSMIC_COOLDOWN_DEFAULT = 1200; // 20 minutes in seconds

export default function App() {
  // --- Game Currencies & Basic Stats ---
  const [bytes, setBytes] = useState(0);
  const [totalBytesEarned, setTotalBytesEarned] = useState(0);
  const [prestigeCount, setPrestigeCount] = useState(0);
  const [quantumShards, setQuantumShards] = useState(0); 

  // --- Sound configuration ---
  const [muted, setMuted] = useState(false);

  // --- Firebase Auth & Save State indicators ---
  const [user, setUser] = useState(null);
  const [saveStatus, setSaveStatus] = useState('Idle'); // 'Idle', 'Saving', 'Saved', 'Error'
  
  // --- CRITICAL SAFETY MECHANISM: Only auto-save once loading has completed ---
  const [hasLoaded, setHasLoaded] = useState(false);

  // --- Import / Export Save Modal State ---
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveCodeField, setSaveCodeField] = useState('');
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [importStatus, setImportStatus] = useState(''); // '', 'success', 'error'

  // --- Active Ability States ---
  const [caffeineActive, setCaffeineActive] = useState(false);
  const [caffeineTimer, setCaffeineTimer] = useState(0);
  
  const [overdriveActive, setOverdriveActive] = useState(false);
  const [overdriveTimer, setOverdriveTimer] = useState(0);

  const [aiPartnerActive, setAiPartnerActive] = useState(false);
  const [aiPartnerTimer, setAiPartnerTimer] = useState(0);

  const [betaHypeActive, setBetaHypeActive] = useState(false);
  const [betaHypeTimer, setBetaHypeTimer] = useState(0);

  const [hackathonActive, setHackathonActive] = useState(false);
  const [hackathonTimer, setHackathonTimer] = useState(0);

  const [quantumTunnelActive, setQuantumTunnelActive] = useState(false);
  const [quantumTunnelTimer, setQuantumTunnelTimer] = useState(0);

  // --- Cosmic Alignment Event States ---
  const [cosmicCountdown, setCosmicCountdown] = useState(COSMIC_COOLDOWN_DEFAULT);
  const [cosmicEventActive, setCosmicEventActive] = useState(false);
  const [cosmicEventTimer, setCosmicEventTimer] = useState(0);

  // --- Click & Particle/Ripple Effects ---
  const [particles, setParticles] = useState([]);
  const [ripples, setRipples] = useState([]);
  const [isClicking, setIsClicking] = useState(false);
  const mainButtonRef = useRef(null);

  // --- Terminal Log Queue ---
  const [logs, setLogs] = useState([
    "System initialized. Welcome, Amir.",
    "Goal: Build a tech empire capable of running simulated universes.",
    "Click 'Write Code' to compile your first Bytes..."
  ]);

  // --- Upgrade Market Data ---
  const [upgrades, setUpgrades] = useState(() => BASE_UPGRADES.map(item => ({ ...item })));

  // --- Track Latest State to prevent Stale Closures on Save (Rule 2 & 3) ---
  const stateRef = useRef({});
  useEffect(() => {
    stateRef.current = { bytes, totalBytesEarned, prestigeCount, quantumShards, upgrades, cosmicCountdown };
  }, [bytes, totalBytesEarned, prestigeCount, quantumShards, upgrades, cosmicCountdown]);

  // --- Dynamic Cost Dilation Factor: Every prestige reduces all upgrade costs by 50% ---
  const getDiscountedCost = (item) => {
    const scaleFactor = Math.max(0.001, Math.pow(0.5, prestigeCount));
    return Math.max(1, Math.floor(item.cost * scaleFactor));
  };

  // --- Dynamic Scaling Prestige Target Requirement (Scales 5x per prestige tier) ---
  const getPrestigeRequirement = () => {
    return 100000 * Math.pow(5, prestigeCount);
  };

  // --- Active Multipliers & calculations ---
  const bytesPerClick = upgrades
    .filter(u => u.type === 'click')
    .reduce((acc, curr) => {
      let temp = acc;
      for (let i = 0; i < curr.count; i++) {
        temp = curr.effect(temp);
      }
      return temp;
    }, 1) 
    * (caffeineActive ? 3 : 1) 
    * (betaHypeActive ? 10 : 1)
    * (hackathonActive ? 5 : 1)
    * (cosmicEventActive ? 15 : 1) 
    * (1 + quantumShards * 0.15);

  const bytesPerSecond = upgrades
    .filter(u => u.type === 'passive')
    .reduce((acc, curr) => acc + (curr.bps * curr.count), 0) 
    * (overdriveActive ? 2 : 1) 
    * (aiPartnerActive ? 4 : 1)
    * (hackathonActive ? 2 : 1)
    * (quantumTunnelActive ? 8 : 1)
    * (cosmicEventActive ? 15 : 1) 
    * (1 + quantumShards * 0.15);

  // --- Dynamic Avatar/Rank State based on total earnings ---
  const getAmirRank = () => {
    if (totalBytesEarned < 500) return { title: "Bedroom Hobbyist", desc: "Sipping generic instant coffee, hunting typos.", color: "text-purple-300" };
    if (totalBytesEarned < 10000) return { title: "Freelance Warrior", desc: "Fixing client websites at 3 AM. Thinks in async.", color: "text-fuchsia-300" };
    if (totalBytesEarned < 100000) return { title: "SaaS Visionary", desc: "Secured seed round. Talking about scaling vectors.", color: "text-pink-300" };
    if (totalBytesEarned < 10000000) return { title: "AI Cyber-Architect", desc: "Neural networks integrated directly. Flesh is secondary.", color: "text-indigo-300" };
    if (totalBytesEarned < 1000000000) return { title: "Multiversal Architect", desc: "Runs entire simulated star clusters for fun.", color: "text-fuchsia-400" };
    if (totalBytesEarned < 500000000000) return { title: "Omnipresent Simulation Overlord", desc: "Amir has transcended hardware, running entire realities.", color: "text-amber-300 animate-pulse" };
    return { title: "The Cosmic Source Code", desc: "Amir's consciousness is literally the simulation everything exists inside.", color: "text-red-400 animate-pulse font-extrabold" };
  };

  const amirRank = getAmirRank();

  // --- Custom Log Handler ---
  const addLog = (message) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 18)]);
  };

  // --- Helper to apply loaded save data cleanly to React States ---
  const applyLoadedState = (data, sourceName) => {
    if (data.bytes !== undefined) setBytes(data.bytes);
    if (data.totalBytesEarned !== undefined) setTotalBytesEarned(data.totalBytesEarned);
    if (data.prestigeCount !== undefined) setPrestigeCount(data.prestigeCount);
    if (data.quantumShards !== undefined) setQuantumShards(data.quantumShards);
    if (data.cosmicCountdown !== undefined) setCosmicCountdown(data.cosmicCountdown);
    if (data.upgrades !== undefined) {
      setUpgrades(prev => prev.map(item => {
        const saved = data.upgrades.find(u => u.id === item.id);
        if (saved) {
          return {
            ...item,
            count: saved.count,
            cost: saved.cost
          };
        }
        return item; 
      }));
    }
    addLog(`💾 Progress loaded from ${sourceName}.`);
  };

  // --- Phase 1: Try Instant LocalStorage load first for seamless, unblocked boot (School Accounts) ---
  useEffect(() => {
    try {
      const localDataStr = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (localDataStr) {
        const localData = JSON.parse(localDataStr);
        applyLoadedState(localData, "local school workspace storage");
      }
    } catch (err) {
      console.warn("Failed to check or load localStorage data:", err);
    } finally {
      // If Firebase configuration is not present, we are fully loaded locally and ready to save!
      if (!firebaseConfig) {
        setHasLoaded(true);
      }
    }
  }, []);

  // --- Firebase Setup & Auth Flow (Rule 3) ---
  useEffect(() => {
    if (!firebaseConfig || !auth) {
      addLog("School Network/Local Storage fallback enabled.");
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.warn("Firebase Auth blocked/failed. Running securely in local storage fallback mode.", err);
        addLog("🔒 Cloud sync offline. Secure Local Save active.");
        setHasLoaded(true); // Unlock saving locally if auth blocks
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // --- Progress Loading Effect from Firebase (Rule 1 & Rule 3) ---
  useEffect(() => {
    if (!user || !db) return;

    const loadProgress = async () => {
      try {
        const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'progress', 'state');
        const docSnap = await getDoc(docRef);
        
        // Fetch current Local Storage snapshot to compare progress
        const localDataStr = localStorage.getItem(LOCAL_STORAGE_KEY);
        let localDataObj = null;
        if (localDataStr) {
          try {
            localDataObj = JSON.parse(localDataStr);
          } catch (e) {}
        }

        if (docSnap.exists()) {
          const cloudData = docSnap.data();
          
          // COMPENSATOR: Merge the save that is actually further ahead!
          const cloudTotal = cloudData.totalBytesEarned || 0;
          const localTotal = localDataObj ? (localDataObj.totalBytesEarned || 0) : 0;

          if (localTotal > cloudTotal) {
            addLog("⚡ Local build is further ahead. Syncing local progress to cloud.");
            // Apply loaded local state
            applyLoadedState(localDataObj, "local storage");
          } else {
            applyLoadedState(cloudData, "cloud backup network");
          }
        } else if (localDataObj) {
          addLog("☁️ Uploading existing local save to fresh cloud profile.");
          applyLoadedState(localDataObj, "local storage");
        } else {
          addLog("🆕 Fresh profile linked. Starting your new journey!");
        }
      } catch (err) {
        console.warn("Firebase database access blocked/failed. Running safely offline.", err);
        addLog("⚠️ Cloud database offline. Progress is safely saved locally.");
      } finally {
        // Safe to save now! Startup loads are guaranteed complete!
        setHasLoaded(true);
      }
    };

    loadProgress();
  }, [user]);

  // --- Manual/Auto Progress Saving Handler (Dual local + cloud backups) ---
  const saveProgress = async (isManual = false) => {
    // CRITICAL SECURITY GUARD: Do not save if we haven't successfully loaded previous data yet!
    if (!hasLoaded) return;

    const currentSnapshot = stateRef.current;
    if (!currentSnapshot.upgrades) return;

    setSaveStatus('Saving');

    const saveData = {
      bytes: currentSnapshot.bytes,
      totalBytesEarned: currentSnapshot.totalBytesEarned,
      prestigeCount: currentSnapshot.prestigeCount,
      quantumShards: currentSnapshot.quantumShards,
      cosmicCountdown: currentSnapshot.cosmicCountdown,
      upgrades: currentSnapshot.upgrades.map(u => ({ id: u.id, count: u.count, cost: u.cost })),
      updatedAt: new Date().toISOString()
    };

    // 1. Always back up locally first (works 100% of the time, even on restrictive school networks!)
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(saveData));
    } catch (e) {
      console.warn("Failed to write progress to LocalStorage:", e);
    }

    // 2. Safely attempt cloud backup if authenticated and network allows
    if (user && db) {
      try {
        const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'progress', 'state');
        await setDoc(docRef, saveData);
        setSaveStatus('Saved');
        if (isManual) {
          addLog("💾 Progress backed up to school and cloud storage.");
        }
      } catch (err) {
        console.warn("Cloud save failed (potentially restricted connection). Kept local save safely.", err);
        setSaveStatus('Error');
      }
    } else {
      // Offline mode successfully saved locally
      setSaveStatus('Saved');
      if (isManual) {
        addLog("💾 Local Progress Saved (Cloud Offline).");
      }
    }

    setTimeout(() => setSaveStatus('Idle'), 2000);
  };

  // --- Autosave timer trigger (runs every 10 seconds silently) ---
  useEffect(() => {
    if (!hasLoaded) return;
    const interval = setInterval(() => {
      saveProgress(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [user, hasLoaded]);

  // --- Debounced Quick Saver: Saves 1.5 seconds after any purchase or prestige event ---
  useEffect(() => {
    if (!hasLoaded) return;
    const timer = setTimeout(() => {
      saveProgress(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [prestigeCount, upgrades, hasLoaded]);

  // --- Emergency Exit Saver (Attempts to save before tab closure) ---
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveProgress(false);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasLoaded]);

  // --- Sound Toggle ---
  const toggleMute = () => {
    sounds.muted = !sounds.muted;
    setMuted(sounds.muted);
  };

  // --- Export / Import Manual Code Actions ---
  const handleExportSave = () => {
    const currentSnapshot = stateRef.current;
    const saveData = {
      bytes: currentSnapshot.bytes,
      totalBytesEarned: currentSnapshot.totalBytesEarned,
      prestigeCount: currentSnapshot.prestigeCount,
      quantumShards: currentSnapshot.quantumShards,
      cosmicCountdown: currentSnapshot.cosmicCountdown,
      upgrades: currentSnapshot.upgrades.map(u => ({ id: u.id, count: u.count, cost: u.cost })),
      key: "amirs_tech_save_code"
    };
    const b64Save = btoa(JSON.stringify(saveData));
    setSaveCodeField(b64Save);

    // Copy to clipboard fallback rule-compliant
    const tempTextArea = document.createElement("textarea");
    tempTextArea.value = b64Save;
    document.body.appendChild(tempTextArea);
    tempTextArea.select();
    try {
      document.execCommand('copy');
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch (e) {
      console.warn("Clipboard copy blocked");
    }
    document.body.removeChild(tempTextArea);
  };

  const handleImportSave = () => {
    try {
      const decodedData = JSON.parse(atob(saveCodeField.trim()));
      if (decodedData.key === "amirs_tech_save_code") {
        applyLoadedState(decodedData, "Manual Import Code");
        setImportStatus('success');
        setHasLoaded(true);
        setTimeout(() => {
          setImportStatus('');
          setShowSaveModal(false);
        }, 1500);
      } else {
        setImportStatus('error');
      }
    } catch (e) {
      setImportStatus('error');
    }
  };

  // --- Main Click Action ---
  const handleMainClick = (e) => {
    e.preventDefault();
    sounds.playClick();
    
    // Trigger button scale feedback state
    setIsClicking(true);
    setTimeout(() => setIsClicking(false), 120);

    // Earn bytes
    const gain = bytesPerClick;
    setBytes(prev => prev + gain);
    setTotalBytesEarned(prev => prev + gain);

    if (mainButtonRef.current) {
      const rect = mainButtonRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left || rect.width / 2;
      const y = e.clientY - rect.top || rect.height / 2;
      
      // Spontaneous Click Ripple Element
      const rippleId = Date.now() + Math.random();
      const newRipple = { id: rippleId, x, y };
      setRipples(prev => [...prev, newRipple]);
      setTimeout(() => {
        setRipples(prev => prev.filter(r => r.id !== rippleId));
      }, 600);

      // Spontaneous floating particle numbers
      const particleId = Date.now() + Math.random();
      const newParticle = {
        id: particleId,
        text: `+${formatNumber(gain)}`,
        x,
        y,
      };

      setParticles(prev => [...prev, newParticle]);

      // Remove the exact particle from state after the animation completes (800ms)
      setTimeout(() => {
        setParticles(prev => prev.filter(p => p.id !== particleId));
      }, 800);
    }

    // Interactive custom terminal easter egg logs
    if (Math.random() < 0.1) {
      const simpleMessages = [
        "Amir resolved a merge conflict like a champ.",
        "Amir refactored the auth route. No dependencies broken!",
        "Amir integrated a lightning-fast key-value store.",
        "Amir drank another espresso.",
        "Amir pushed directly to production. Users gasped.",
        "Amir optimization increased framework performance by 400%."
      ];
      addLog(simpleMessages[Math.floor(Math.random() * simpleMessages.length)]);
    }
  };

  // --- Game Loop: Tick Passive BPS (10 times a second for smoothness) ---
  useEffect(() => {
    const interval = setInterval(() => {
      if (bytesPerSecond > 0) {
        const increment = bytesPerSecond / 10;
        setBytes(prev => prev + increment);
        setTotalBytesEarned(prev => prev + increment);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [bytesPerSecond]);

  // --- Buff/Timer/Cosmic Event management ticks ---
  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Manage Cosmic Cooldown Countdown (Every 20 minutes)
      if (!cosmicEventActive && cosmicCountdown > 0) {
        setCosmicCountdown(prev => {
          if (prev <= 1) {
            addLog("🌀 WARNING: A Cosmic Code Alignment is ready! Tap 'Harness Cosmic Energy' to activate a 15x boost!");
            return 0;
          }
          return prev - 1;
        });
      }

      // 2. Manage Active Cosmic Event Duration
      if (cosmicEventActive) {
        setCosmicEventTimer(prev => {
          if (prev <= 1) {
            setCosmicEventActive(false);
            setCosmicCountdown(COSMIC_COOLDOWN_DEFAULT); // Reset back to 20 mins
            addLog("🌀 Cosmic alignment collapsed. Multiversal multipliers returned to normal.");
            return 0;
          }
          return prev - 1;
        });
      }

      // 3. Manage active normal capabilities countdowns
      if (caffeineActive) {
        setCaffeineTimer(prev => {
          if (prev <= 1) {
            setCaffeineActive(false);
            addLog("Caffeine crash incoming! Multiplier back to normal.");
            return 0;
          }
          return prev - 1;
        });
      }

      if (overdriveActive) {
        setOverdriveTimer(prev => {
          if (prev <= 1) {
            setOverdriveActive(false);
            addLog("CPU Overdrive cooling down. Core cycles normalized.");
            return 0;
          }
          return prev - 1;
        });
      }

      if (aiPartnerActive) {
        setAiPartnerTimer(prev => {
          if (prev <= 1) {
            setAiPartnerActive(false);
            addLog("AI Pair Programmer completed the automation optimization cycle.");
            return 0;
          }
          return prev - 1;
        });
      }

      if (betaHypeActive) {
        setBetaHypeTimer(prev => {
          if (prev <= 1) {
            setBetaHypeActive(false);
            addLog("Beta release hype cycle cooled down. Click modifier returned to normal.");
            return 0;
          }
          return prev - 1;
        });
      }

      if (hackathonActive) {
        setHackathonTimer(prev => {
          if (prev <= 1) {
            setHackathonActive(false);
            addLog("Hackathon Sprint finished! Energy levels stabilizing.");
            return 0;
          }
          return prev - 1;
        });
      }

      if (quantumTunnelActive) {
        setQuantumTunnelTimer(prev => {
          if (prev <= 1) {
            setQuantumTunnelActive(false);
            addLog("Quantum Tunneling collapsed. Spacetime processing loops normalized.");
            return 0;
          }
          return prev - 1;
        });
      }

    }, 1000);
    return () => clearInterval(interval);
  }, [caffeineActive, overdriveActive, aiPartnerActive, betaHypeActive, hackathonActive, quantumTunnelActive, cosmicEventActive, cosmicCountdown]);

  // --- Buy Upgrade Handler ---
  const buyUpgrade = (id) => {
    const upgIndex = upgrades.findIndex(u => u.id === id);
    if (upgIndex === -1) return;
    const item = upgrades[upgIndex];
    const discountedCost = getDiscountedCost(item);

    if (bytes >= discountedCost) {
      sounds.playBuy();
      setBytes(prev => prev - discountedCost);
      
      const newUpgrades = [...upgrades];
      newUpgrades[upgIndex] = {
        ...item,
        count: item.count + 1,
        cost: Math.floor(item.cost * 1.35)
      };
      setUpgrades(newUpgrades);
      addLog(`Upgraded: ${item.name} is now level ${newUpgrades[upgIndex].count}!`);
    }
  };

  // --- Active Skill Trigger handlers ---
  const triggerCaffeineRush = () => {
    if (bytes >= 150 && !caffeineActive) {
      sounds.playPowerup();
      setBytes(prev => prev - 150);
      setCaffeineActive(true);
      setCaffeineTimer(15);
      addLog("⚡ Amir consumed pure caffeine! Base click power tripled!");
    }
  };

  const triggerOverdrive = () => {
    if (bytes >= 800 && !overdriveActive) {
      sounds.playPowerup();
      setBytes(prev => prev - 800);
      setOverdriveActive(true);
      setOverdriveTimer(15);
      addLog("🚀 Auto-Copilot core clocks boosted! Passive code production doubled!");
    }
  };

  const triggerAiPartner = () => {
    if (bytes >= 6000 && !aiPartnerActive) {
      sounds.playPowerup();
      setBytes(prev => prev - 6000);
      setAiPartnerActive(true);
      setAiPartnerTimer(15);
      addLog("🤖 Amir initiated an AI Pair Programming session! Passive code generation quadrupled (4x)!");
    }
  };

  const triggerBetaHype = () => {
    if (bytes >= 40000 && !betaHypeActive) {
      sounds.playPowerup();
      setBytes(prev => prev - 40000);
      setBetaHypeActive(true);
      setBetaHypeTimer(12);
      addLog("📣 Amir launched a hot Beta test release! Community hype multiplies clicking power by 10x!");
    }
  };

  const triggerHackathon = () => {
    if (bytes >= 250000 && !hackathonActive) {
      sounds.playPowerup();
      setBytes(prev => prev - 250000);
      setHackathonActive(true);
      setHackathonTimer(15);
      addLog("🏆 Amir entered a 24-Hour Hackathon Sprint! Clicks boosted 5x and Automated passive BPS boosted 2x!");
    }
  };

  const triggerQuantumTunneling = () => {
    if (bytes >= 5000000 && !quantumTunnelActive) {
      sounds.playPowerup();
      setBytes(prev => prev - 5000000);
      setQuantumTunnelActive(true);
      setQuantumTunnelTimer(10);
      addLog("🌌 Amir initiated Quantum Logic Tunneling! Automated passive code processing multiplied by 8x!");
    }
  };

  // --- Trigger Cosmic Code Alignment Event ---
  const triggerCosmicAlignment = () => {
    if (cosmicCountdown === 0 && !cosmicEventActive) {
      sounds.playCosmic();
      setCosmicEventActive(true);
      setCosmicEventTimer(45); 
      addLog("🌌 COSMIC CODE ALIGNMENT DETECTED! Spacetime logical variables shifted! Clicks and passive generation multiplied by 15x!");
      saveProgress(false); 
    }
  };

  // --- Prestige System (Prestige Level Up) ---
  const calculatePrestigeGains = () => {
    const requirement = getPrestigeRequirement();
    if (totalBytesEarned < requirement) return 0;
    return Math.floor(Math.sqrt(totalBytesEarned / requirement));
  };

  const prestigeGains = calculatePrestigeGains();

  const handlePrestige = () => {
    if (prestigeGains <= 0) return;
    sounds.playPrestige();

    // Grant prestige currency
    setQuantumShards(prev => prev + prestigeGains);
    setPrestigeCount(prev => prev + 1);

    // Reset base stats
    setBytes(0);
    setTotalBytesEarned(0);

    // Reset all upgrades dynamically to baseline costs & counts
    setUpgrades(BASE_UPGRADES.map(item => ({ ...item })));

    // Reset buffs
    setCaffeineActive(false);
    setCaffeineTimer(0);
    setOverdriveActive(false);
    setOverdriveTimer(0);
    setAiPartnerActive(false);
    setAiPartnerTimer(0);
    setBetaHypeActive(false);
    setBetaHypeTimer(0);
    setHackathonActive(false);
    setHackathonTimer(0);
    setQuantumTunnelActive(false);
    setQuantumTunnelTimer(0);
    setCosmicEventActive(false);
    setCosmicEventTimer(0);
    setCosmicCountdown(COSMIC_COOLDOWN_DEFAULT);

    addLog(`🌀 Dimension Shifted! Amir enters quantum tier with ${prestigeGains} new Quantum Shards.`);
    addLog(`⏳ Cost Dilation active: All upgrade costs have been cut in half! Upgrade 2x faster!`);
  };

  // Helper to format remaining timer beautifully
  const formatTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}m ${remainingSecs < 10 ? '0' : ''}${remainingSecs}s`;
  };

  // Helper to neatly format numbers (e.g. 1.2K, 3.5M, 24.3T, 1.0Qa, 1.0Qi)
  const formatNumber = (num) => {
    if (num === null || num === undefined) return "0";
    const fixedNum = Math.floor(num);
    if (fixedNum < 1000) return fixedNum.toString();
    if (fixedNum < 1000000) return (fixedNum / 1000).toFixed(1) + "K";
    if (fixedNum < 1000000000) return (fixedNum / 1000000).toFixed(1) + "M";
    if (fixedNum < 1000000000000) return (fixedNum / 1000000000).toFixed(1) + "B";
    if (fixedNum < 1000000000000000) return (fixedNum / 1000000000000).toFixed(1) + "T";
    if (fixedNum < 1000000000000000000) return (fixedNum / 1000000000000000).toFixed(1) + "Qa";
    return (fixedNum / 1000000000000000000).toFixed(1) + "Qi";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b0314] via-[#100721] to-[#06020c] text-zinc-100 flex flex-col font-sans selection:bg-purple-500/30 overflow-x-hidden animate-fade-in relative">
      
      {/* GLOWING AMBIENT BACKGROUND ACCENTS */}
      <div className="absolute top-10 left-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[140px] pointer-events-none z-0"></div>
      <div className="absolute bottom-20 right-1/4 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-fuchsia-500/5 rounded-full blur-[100px] pointer-events-none z-0"></div>

      {/* INJECT ANIMATION STYLES TO ENSURE THEY WORK SMOOTHLY IN ANY RENDER SYSTEM */}
      <style>{`
        @keyframes floatUpFade {
          0% {
            transform: translate(-50%, -50%) translateY(0) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) translateY(-100px) scale(0.85);
            opacity: 0;
          }
        }
        @keyframes customRipple {
          0% {
            width: 0px;
            height: 0px;
            opacity: 0.6;
          }
          100% {
            width: 320px;
            height: 320px;
            opacity: 0;
          }
        }
        .animate-float-up {
          animation: floatUpFade 0.8s cubic-bezier(0.25, 1, 0.50, 1) forwards;
        }
        .animate-ripple {
          animation: customRipple 0.6s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
        }
      `}</style>

      {/* HEADER BAR */}
      <header className="border-b border-purple-950/40 bg-[#0f071f]/85 backdrop-blur sticky top-0 z-50 px-4 py-3 flex justify-between items-center shadow-lg shadow-purple-950/5">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-purple-600 to-indigo-500 p-2 rounded-xl text-white shadow-md shadow-purple-500/20">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-wide bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              Amir's Tech Empire Version 2
            </h1>
            <p className="text-xs text-purple-300/60 font-medium">Multiversal Coding Simulator</p>
          </div>
        </div>

        {/* Global Stats / Settings / Cloud Controls */}
        <div className="flex items-center gap-3 md:gap-4">
          {quantumShards > 0 && (
            <div className="hidden lg:flex items-center gap-2 bg-indigo-950/40 border border-indigo-500/30 px-3 py-1.5 rounded-lg text-xs">
              <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
              <span className="text-indigo-300 font-semibold">{quantumShards} Quantum Shards (+{formatNumber(quantumShards * 15)}% boost)</span>
            </div>
          )}

          {/* Cloud Sync & Manual Code Backup State Display */}
          <div className="flex items-center gap-2 bg-[#170e2f] border border-purple-900/30 px-3 py-1.5 rounded-lg">
            {!hasLoaded ? (
              <div className="flex items-center gap-1.5 text-xs text-purple-300/50 font-mono animate-pulse">
                <Cloud className="w-3.5 h-3.5 text-purple-400/50" />
                <span>Loading...</span>
              </div>
            ) : user ? (
              <div className="flex items-center gap-1.5 text-xs text-purple-300 font-mono">
                <Cloud className="w-3.5 h-3.5 text-green-400 animate-bounce" />
                <span className="hidden sm:inline">
                  {saveStatus === 'Saving' ? 'Saving...' : saveStatus === 'Saved' ? 'Saved' : 'Synced'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs text-purple-300/80 font-mono">
                <Save className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />
                <span className="hidden sm:inline">Local Play</span>
              </div>
            )}
            
            {hasLoaded && (
              <div className="flex items-center gap-1 border-l border-purple-900/40 ml-2 pl-2">
                <button
                  onClick={() => saveProgress(true)}
                  disabled={saveStatus === 'Saving'}
                  className="p-1 bg-purple-950/50 hover:bg-purple-900/50 text-purple-400 rounded transition"
                  title="Save progress manually"
                >
                  <Save className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setSaveCodeField('');
                    setShowSaveModal(true);
                  }}
                  className="p-1 bg-purple-950/50 hover:bg-purple-900/50 text-yellow-400 rounded transition font-mono font-bold text-xs"
                  title="Export / Import Save Codes"
                >
                  Codes
                </button>
              </div>
            )}
          </div>

          <button 
            onClick={toggleMute}
            className="p-2 bg-purple-955 hover:bg-purple-900/40 transition rounded-lg text-purple-300 border border-purple-900/30"
            title={muted ? "Unmute sounds" : "Mute sounds"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* MAIN GAME CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10">
        
        {/* LEFT COLUMN: AMIR AVATAR & STATS HERO & THE BUTTON (4 COLS) */}
        <section className="lg:col-span-4 flex flex-col gap-6 h-full">
          
          {/* AMIR STATUS AVATAR CARD */}
          <div className="bg-gradient-to-b from-[#180e2b] to-[#120a22] border border-purple-900/30 rounded-2xl p-5 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/15 transition-all duration-500"></div>
            
            <div className="flex items-center gap-4">
              <div className="relative">
                {/* Visual state avatar changes based on levels */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-550 via-purple-600 to-pink-600 flex items-center justify-center font-bold text-white text-2xl shadow-lg border border-purple-400/20">
                  {totalBytesEarned < 500 ? "👨‍💻" : totalBytesEarned < 10000 ? "💻" : totalBytesEarned < 100000 ? "🚀" : totalBytesEarned < 10000000 ? "🤖" : "🌌"}
                </div>
                <div className="absolute -bottom-1 -right-1 bg-green-500 w-4 h-4 rounded-full border-2 border-purple-950 animate-pulse"></div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-purple-400 font-bold">Player Character</div>
                <h2 className="text-xl font-black text-white">Amir</h2>
                <span className={`text-xs font-bold ${amirRank.color}`}>{amirRank.title}</span>
              </div>
            </div>

            <p className="mt-3 text-xs text-purple-200/70 italic">
              "{amirRank.desc}"
            </p>

            <div className="mt-4 pt-4 border-t border-purple-950/50 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-purple-400 block">Total Compiled</span>
                <span className="font-mono font-bold text-purple-200">{formatNumber(totalBytesEarned)} Bytes</span>
              </div>
              <div>
                <span className="text-purple-400 block">Multiverse Shifts</span>
                <span className="font-mono font-bold text-purple-200">{prestigeCount} Dimensions</span>
              </div>
            </div>
          </div>

          {/* MAIN SIMULATOR CLICK WORKSPACE */}
          <div className="flex-1 bg-gradient-to-b from-[#1b1031]/80 to-[#10091f]/90 border border-purple-500/15 rounded-2xl p-6 flex flex-col items-center justify-center relative min-h-[340px] shadow-2xl overflow-hidden backdrop-blur-md">
            <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none"></div>

            {/* CURRENCY DISPLAY */}
            <div className="text-center z-10 mb-6">
              <div className="text-xs uppercase tracking-widest text-purple-400 font-bold mb-1">Amir's Current Memory Storage</div>
              <div className="text-5xl font-black font-mono tracking-tight text-white flex items-center justify-center gap-2 drop-shadow-md">
                <span>{formatNumber(bytes)}</span>
                <span className="text-purple-400 text-2xl">B</span>
              </div>
              <div className="text-xs text-purple-300 mt-2 flex justify-center items-center gap-3">
                <span className="bg-[#241744]/60 px-2.5 py-1 rounded border border-purple-500/20 backdrop-blur">
                  +{formatNumber(bytesPerClick)}/Click
                </span>
                <span className="bg-[#241744]/60 px-2.5 py-1 rounded border border-purple-500/20 backdrop-blur">
                  +{formatNumber(bytesPerSecond)}/Sec
                </span>
              </div>
            </div>

            {/* MAIN CLIKER BUTTON */}
            <div className="relative z-10 w-full flex justify-center py-4">
              <button
                ref={mainButtonRef}
                onClick={handleMainClick}
                className={`w-44 h-44 rounded-full bg-gradient-to-tr from-purple-600 via-purple-500 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition-all duration-100 shadow-[0_0_40px_rgba(168,85,247,0.3)] hover:shadow-[0_0_50px_rgba(168,85,247,0.5)] border-4 border-purple-400/25 active:scale-95 flex flex-col items-center justify-center group relative cursor-pointer overflow-hidden ${
                  isClicking ? 'scale-[0.93] border-purple-300/40' : ''
                }`}
              >
                {/* Clicking Pulse Wave */}
                <div className="absolute inset-0 rounded-full bg-white/10 opacity-0 group-hover:scale-105 group-hover:opacity-100 transition duration-300"></div>
                
                {/* Render Expandable Ripples inside the Button coordinates */}
                {ripples.map(r => (
                  <span
                    key={r.id}
                    className="absolute rounded-full bg-white/25 pointer-events-none animate-ripple"
                    style={{
                      left: r.x,
                      top: r.y,
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                ))}
                
                <Code className={`w-14 h-14 text-white transition-all duration-150 ${
                  isClicking ? 'scale-115 rotate-12 text-yellow-300' : 'group-hover:rotate-12'
                }`} />
                <span className="text-sm font-black text-white mt-2 uppercase tracking-widest">Write Code</span>
                <span className="text-[10px] text-purple-200 mt-1 font-mono">{formatNumber(bytesPerClick)} B</span>

                {/* Render floaties/particles inside the button boundaries relative container */}
                {particles.map(p => (
                  <span
                    key={p.id}
                    className="absolute font-mono font-bold text-lg text-yellow-300 pointer-events-none animate-float-up drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)] z-40 animate-duration-[800ms]"
                    style={{
                      left: p.x,
                      top: p.y,
                    }}
                  >
                    {p.text}
                  </span>
                ))}
              </button>
            </div>

            {/* DYNAMIC BUFF VISUALIZERS */}
            {(caffeineActive || overdriveActive || aiPartnerActive || betaHypeActive || hackathonActive || quantumTunnelActive || cosmicEventActive) && (
              <div className="mt-4 flex flex-wrap gap-2 w-full justify-center z-10 text-center">
                {cosmicEventActive && (
                  <div className="flex items-center gap-1.5 bg-yellow-500/25 border border-yellow-400/50 px-3 py-1 rounded-full text-xs text-yellow-300 font-extrabold animate-pulse shadow-md shadow-yellow-500/10">
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    COSMIC ALIGNMENT (15x EVERYTHING) {cosmicEventTimer}s
                  </div>
                )}
                {caffeineActive && (
                  <div className="flex items-center gap-1.5 bg-yellow-500/10 border border-yellow-500/40 px-2.5 py-1 rounded-full text-[10px] text-yellow-400 font-bold animate-pulse">
                    <Coffee className="w-3 h-3" />
                    CAFFEINE (3x) {caffeineTimer}s
                  </div>
                )}
                {overdriveActive && (
                  <div className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/40 px-2.5 py-1 rounded-full text-[10px] text-cyan-400 font-bold animate-pulse">
                    <Flame className="w-3 h-3 animate-bounce" />
                    OVERDRIVE (2x) {overdriveTimer}s
                  </div>
                )}
                {aiPartnerActive && (
                  <div className="flex items-center gap-1.5 bg-purple-500/10 border border-purple-500/40 px-2.5 py-1 rounded-full text-[10px] text-purple-400 font-bold animate-pulse">
                    <Cpu className="w-3 h-3" />
                    AI PAIR (4x) {aiPartnerTimer}s
                  </div>
                )}
                {betaHypeActive && (
                  <div className="flex items-center gap-1.5 bg-pink-500/10 border border-pink-500/40 px-2.5 py-1 rounded-full text-[10px] text-pink-400 font-bold animate-pulse">
                    <Sparkles className="w-3 h-3" />
                    BETA HYPE (10x) {betaHypeTimer}s
                  </div>
                )}
                {hackathonActive && (
                  <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/40 px-2.5 py-1 rounded-full text-[10px] text-emerald-400 font-bold animate-pulse">
                    <Zap className="w-3 h-3" />
                    HACKATHON (5x Click / 2x BPS) {hackathonTimer}s
                  </div>
                )}
                {quantumTunnelActive && (
                  <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/40 px-2.5 py-1 rounded-full text-[10px] text-indigo-400 font-bold animate-pulse">
                    <Sparkles className="w-3 h-3 animate-spin" />
                    QUANTUM TUNNEL (8x BPS) {quantumTunnelTimer}s
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* MIDDLE COLUMN: POWERUPS, TERMINAL LOGS & PRESTIGE (4 COLS) */}
        <section className="lg:col-span-4 flex flex-col gap-6">

          {/* COSMIC TIMER & INTERACTIVE ALERT COMPONENT (Every 20 mins) */}
          <div className="bg-gradient-to-r from-[#210940]/90 to-[#100424]/90 border border-purple-500/40 rounded-2xl p-5 shadow-2xl relative overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/20 rounded-full blur-2xl"></div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className={`w-5 h-5 text-purple-300 ${cosmicCountdown === 0 ? 'animate-spin' : ''}`} />
                <h3 className="text-sm font-black uppercase tracking-wider text-purple-200">Cosmic Code Alignment</h3>
              </div>
              <span className="text-[10px] text-purple-400 font-mono">20m Event Cooldown</span>
            </div>

            {cosmicCountdown > 0 ? (
              <div className="mt-3 flex items-center justify-between bg-[#14082c]/80 border border-purple-900/30 px-4 py-3 rounded-xl">
                <span className="text-xs text-purple-300">Next Stellar Alignment in:</span>
                <span className="text-base font-black font-mono text-purple-400 animate-pulse">{formatTimer(cosmicCountdown)}</span>
              </div>
            ) : (
              <div className="mt-4 animate-bounce">
                <button
                  onClick={triggerCosmicAlignment}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-yellow-500 via-purple-500 to-pink-500 hover:from-yellow-400 hover:via-purple-400 hover:to-pink-400 text-white font-extrabold text-sm rounded-xl shadow-[0_0_25px_rgba(168,85,247,0.5)] active:scale-95 transition tracking-wider uppercase flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5 animate-spin" />
                  Harness Cosmic Energy (15x Boost!)
                </button>
              </div>
            )}
            <p className="text-[10px] text-purple-300/50 mt-2 italic text-center">
              "Your 20m timer is safely cached and saved. Closing the tab won't reset your timer!"
            </p>
          </div>

          {/* ACTIVE POWERS SHOP (BUY BUFFS WITH BYTES) */}
          <div className="bg-[#120822]/90 border border-purple-900/40 rounded-2xl p-5 shadow-xl backdrop-blur-md">
            <h3 className="text-sm font-bold uppercase tracking-wider text-purple-300 mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-400" />
              Active Energy Modifiers
            </h3>
            <div className="grid grid-cols-1 gap-3 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-purple-900">
              
              {/* Coffee Active skill */}
              <button
                disabled={bytes < 150 || caffeineActive}
                onClick={triggerCaffeineRush}
                className="group relative flex items-center justify-between p-3.5 rounded-xl border text-left transition duration-200 disabled:opacity-40 disabled:pointer-events-none bg-[#190e2d]/65 border-purple-900/30 hover:border-yellow-500/50 shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${caffeineActive ? 'bg-yellow-500 text-black' : 'bg-purple-950/80 text-yellow-400 group-hover:bg-yellow-500/20'}`}>
                    <Coffee className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Espresso Overdrive</h4>
                    <p className="text-[10px] text-purple-300/70">Triple your clicks for 15s</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-yellow-400">150 B</span>
                </div>
              </button>

              {/* Overdrive passive skill */}
              <button
                disabled={bytes < 800 || overdriveActive}
                onClick={triggerOverdrive}
                className="group relative flex items-center justify-between p-3.5 rounded-xl border text-left transition duration-200 disabled:opacity-40 disabled:pointer-events-none bg-[#190e2d]/65 border-purple-900/30 hover:border-cyan-500/50 shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${overdriveActive ? 'bg-cyan-500 text-black' : 'bg-purple-950/80 text-cyan-400 group-hover:bg-cyan-500/20'}`}>
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">CPU Core Overclock</h4>
                    <p className="text-[10px] text-purple-300/70">Double passive BPS for 15s</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-cyan-400">800 B</span>
                </div>
              </button>

              {/* AI Pair Programmer active skill */}
              <button
                disabled={bytes < 6000 || aiPartnerActive}
                onClick={triggerAiPartner}
                className="group relative flex items-center justify-between p-3.5 rounded-xl border text-left transition duration-200 disabled:opacity-40 disabled:pointer-events-none bg-[#190e2d]/65 border-purple-900/30 hover:border-purple-500/50 shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${aiPartnerActive ? 'bg-purple-500 text-white' : 'bg-[#22173f] text-purple-400 group-hover:bg-purple-500/20'}`}>
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">AI Pair Programmer</h4>
                    <p className="text-[10px] text-purple-300/70">Quadruple (4x) passive BPS for 15s</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-purple-400">6.0K B</span>
                </div>
              </button>

              {/* Beta Hype click skill */}
              <button
                disabled={bytes < 40000 || betaHypeActive}
                onClick={triggerBetaHype}
                className="group relative flex items-center justify-between p-3.5 rounded-xl border text-left transition duration-200 disabled:opacity-40 disabled:pointer-events-none bg-[#190e2d]/65 border-purple-900/30 hover:border-pink-500/50 shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${betaHypeActive ? 'bg-pink-550 text-white' : 'bg-purple-950/80 text-pink-400 group-hover:bg-pink-500/20'}`}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Beta Release Hype</h4>
                    <p className="text-[10px] text-purple-300/70">Click multiplier to 10x for 12s</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-pink-400">40K B</span>
                </div>
              </button>

              {/* Hackathon Sprint dual modifier */}
              <button
                disabled={bytes < 250000 || hackathonActive}
                onClick={triggerHackathon}
                className="group relative flex items-center justify-between p-3.5 rounded-xl border text-left transition duration-200 disabled:opacity-40 disabled:pointer-events-none bg-[#190e2d]/65 border-purple-900/30 hover:border-emerald-500/50 shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${hackathonActive ? 'bg-emerald-500 text-white' : 'bg-[#1a3a2e] text-emerald-400 group-hover:bg-emerald-500/20'}`}>
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">24H Hackathon Sprint</h4>
                    <p className="text-[10px] text-purple-300/70">5x Click Power & 2x Passive BPS for 15s</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-emerald-400">250K B</span>
                </div>
              </button>

              {/* Quantum Logic Tunneling passive multiplier */}
              <button
                disabled={bytes < 5000000 || quantumTunnelActive}
                onClick={triggerQuantumTunneling}
                className="group relative flex items-center justify-between p-3.5 rounded-xl border text-left transition duration-200 disabled:opacity-40 disabled:pointer-events-none bg-[#190e2d]/65 border-purple-900/30 hover:border-indigo-500/50 shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${quantumTunnelActive ? 'bg-indigo-500 text-white' : 'bg-[#1b1c3c] text-indigo-400 group-hover:bg-indigo-500/20'}`}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Quantum Core Tunneling</h4>
                    <p className="text-[10px] text-purple-300/70">Passive automation cycles 8x faster for 10s</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-indigo-400">5.0M B</span>
                </div>
              </button>

            </div>
          </div>

          {/* THE RETRO TERMINAL (Live compilation logs) */}
          <div className="bg-[#05020c]/95 border border-purple-950/70 rounded-2xl p-4 flex flex-col h-[280px] shadow-2xl relative overflow-hidden backdrop-blur">
            <div className="flex items-center justify-between border-b border-purple-950/50 pb-2 mb-3">
              <span className="text-[10px] font-mono uppercase text-purple-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                amir_terminal_logs.sh
              </span>
              <div className="flex gap-1">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/60"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/60"></div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto font-mono text-[11px] text-purple-300 space-y-2 select-text scrollbar-thin scrollbar-thumb-purple-950">
              {logs.map((log, index) => (
                <div key={index} className="leading-relaxed whitespace-pre-wrap">
                  <span className="text-purple-600">Amir@Host:~$</span> {log}
                </div>
              ))}
            </div>
          </div>

          {/* PRESTIGE PORTAL */}
          <div className="bg-gradient-to-b from-[#1c123d]/60 to-[#0b051a]/95 border border-purple-500/25 rounded-2xl p-5 shadow-xl relative overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl"></div>
            <h3 className="text-sm font-black uppercase tracking-wider text-purple-300 mb-2 flex items-center gap-2">
              <RotateCcw className="w-4 h-4 animate-spin-slow" />
              Multiversal Simulation Reset
            </h3>
            <p className="text-xs text-purple-200/60 mb-4 leading-relaxed">
              Ascend to a brand new reality layer. Reset your current software upgrades for permanent <strong className="text-purple-300 font-semibold">Quantum Shards</strong> which offer a <strong className="text-purple-300 font-semibold">+15% efficiency multiplier</strong> each.
            </p>

            <button
              disabled={prestigeGains <= 0}
              onClick={handlePrestige}
              className="w-full flex items-center justify-center gap-2 py-3 bg-purple-900/40 hover:bg-purple-600 text-white hover:text-white border border-purple-500/30 hover:border-purple-400 rounded-xl transition font-extrabold text-xs tracking-wider uppercase disabled:opacity-40 disabled:pointer-events-none disabled:bg-[#0f091f]/50"
            >
              <Sparkles className="w-4 h-4" />
              Rewrite Simulation (+{formatNumber(prestigeGains)} Shards)
            </button>
            <div className="text-[10px] text-purple-400/50 text-center mt-2 font-mono">
              Requires {formatNumber(getPrestigeRequirement())} total lifetime compiled bytes (Currently: {formatNumber(totalBytesEarned)})
            </div>
          </div>

        </section>

        {/* RIGHT COLUMN: UPGRADES MARKET (4 COLS) */}
        <section className="lg:col-span-4 bg-[#120822]/90 border border-purple-900/40 rounded-2xl p-5 shadow-xl flex flex-col gap-4 backdrop-blur-md">
          <div className="flex justify-between items-center border-b border-purple-950/60 pb-3 flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <span>Upgrade Market</span>
                {prestigeCount > 0 && (
                  <span className="text-[10px] text-yellow-300 font-bold font-mono px-2 py-0.5 bg-yellow-500/10 border border-yellow-500/25 rounded-md animate-pulse">
                    -{Math.round((1 - Math.pow(0.5, prestigeCount)) * 100)}% Cost
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-purple-300/60 mt-0.5">Automate and supercharge production</p>
            </div>
            <span className="bg-purple-950/60 text-purple-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full border border-purple-500/20 uppercase tracking-widest">
              Amir Inc.
            </span>
          </div>

          {/* UPGRADES SCROLL AREA */}
          <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-purple-900">
            {upgrades.map((item) => {
              const IconComponent = item.icon;
              const discountedCost = getDiscountedCost(item);
              const isAffordable = bytes >= discountedCost;
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border transition-all duration-300 flex items-center justify-between gap-3 ${
                    isAffordable 
                      ? 'bg-[#1a0f35]/70 border-purple-900/40 hover:border-purple-500/40 hover:bg-[#1f1240]/80' 
                      : 'bg-[#150d29]/40 border-purple-950/20 opacity-55'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${isAffordable ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-950/50 text-purple-300/40'}`}>
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                        <span>{item.name}</span>
                        {item.count > 0 && (
                          <span className="bg-purple-900/50 text-purple-300 text-[9px] px-1.5 py-0.5 rounded-md border border-purple-500/20">
                            Lv. {item.count}
                          </span>
                        )}
                      </h4>
                      <p className="text-[10px] text-purple-200/60 mt-0.5 leading-tight">{item.description}</p>
                      
                      {/* Stat summary based on type */}
                      <span className="text-[9px] font-mono text-purple-400/50 block mt-1">
                        {item.type === 'click' 
                          ? 'Increases click multiplier significantly' 
                          : `Generates +${formatNumber(item.bps)} B/s passively`}
                      </span>
                    </div>
                  </div>

                  <button
                    disabled={!isAffordable}
                    onClick={() => buyUpgrade(item.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition flex flex-col items-center justify-center min-w-[75px] shrink-0 ${
                      isAffordable 
                        ? 'bg-gradient-to-tr from-purple-600 to-indigo-650 hover:from-purple-500 hover:to-indigo-550 text-white shadow-lg shadow-purple-950/20 active:scale-95' 
                        : 'bg-[#150d29]/40 text-purple-300/30 cursor-not-allowed border border-purple-950/10'
                    }`}
                  >
                    <span>Buy</span>
                    <span className={`text-[9px] mt-0.5 ${isAffordable ? 'text-purple-200' : 'text-purple-300/30'}`}>
                      {formatNumber(discountedCost)} B
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

      </main>

      {/* FOOTER BAR */}
      <footer className="border-t border-purple-950/50 bg-[#0c0517]/90 py-4 text-center mt-auto px-4 relative z-10">
        <p className="text-xs text-purple-400/40">
          Amir's Tech Empire Simulator • Built with pure passion and modern performance architecture • Code, Scale, Ascend.
        </p>
      </footer>

      {/* CODES MODAL (EXPORT / IMPORT MODAL) */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-[#05020c]/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-fade-in">
          <div className="bg-[#120822] border border-purple-500/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button 
              onClick={() => setShowSaveModal(false)}
              className="absolute top-4 right-4 text-purple-400 hover:text-white p-1 hover:bg-purple-950/60 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-white flex items-center gap-2 mb-2">
              <Save className="w-5 h-5 text-purple-400" />
              Backup Progress Code
            </h3>
            <p className="text-xs text-purple-200/60 mb-5 leading-relaxed">
              Use these tools to manually export or restore your game file. Copy your code and paste it here later or in a newly updated version of the game to keep playing with all your current progress!
            </p>

            <div className="space-y-4">
              {/* EXPORT SECTION */}
              <div className="bg-[#1a0f35]/50 border border-purple-900/30 p-4 rounded-xl flex flex-col gap-2">
                <span className="text-xs font-bold text-purple-300">Export Save Code</span>
                <p className="text-[10px] text-purple-400/80">Click the button below to generate and copy your unique game progress token.</p>
                <button
                  onClick={handleExportSave}
                  className="w-full py-2.5 px-4 bg-gradient-to-tr from-purple-600 to-indigo-650 hover:from-purple-500 hover:to-indigo-550 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                >
                  {copyFeedback ? (
                    <>
                      <Check className="w-4 h-4 text-yellow-300 animate-bounce" />
                      Copied Save Code to Clipboard!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Save Code
                    </>
                  )}
                </button>
              </div>

              {/* IMPORT SECTION */}
              <div className="bg-[#1a0f35]/50 border border-purple-900/30 p-4 rounded-xl flex flex-col gap-2">
                <span className="text-xs font-bold text-purple-300">Import Save Code</span>
                <p className="text-[10px] text-purple-400/80">Paste your previously copied backup token here to restore your profile.</p>
                <textarea
                  value={saveCodeField}
                  onChange={(e) => {
                    setSaveCodeField(e.target.value);
                    setImportStatus('');
                  }}
                  placeholder="Paste backup token code here..."
                  className="w-full h-20 bg-[#05020c] border border-purple-950/60 rounded-lg p-2 font-mono text-[10px] text-purple-300 focus:outline-none focus:border-purple-500/60 resize-none"
                />
                
                {importStatus === 'success' && (
                  <div className="text-[11px] font-bold text-green-400 text-center animate-pulse">
                    🚀 Save Applied Successfully! Loading your Tech Empire...
                  </div>
                )}
                {importStatus === 'error' && (
                  <div className="text-[11px] font-bold text-red-400 text-center animate-shake">
                    ❌ Invalid Save Code! Please check your pasted text.
                  </div>
                )}

                <button
                  onClick={handleImportSave}
                  disabled={!saveCodeField}
                  className="w-full py-2.5 px-4 bg-yellow-600 hover:bg-yellow-500 disabled:opacity-30 disabled:pointer-events-none text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                >
                  <Upload className="w-4 h-4" />
                  Restore Save Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}