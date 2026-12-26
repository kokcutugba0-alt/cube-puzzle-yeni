export type PraiseType = "COOL" | "GREAT" | "PERFECT" | "LEGENDARY" | "COMBO";

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private isVoiceEnabled: boolean = true;
  private speechVoices: SpeechSynthesisVoice[] = [];
  private selectedVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    // Clear any stale robotic voice locks
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("cube_puzzle_speaker_voice_locked");
      } catch {
        // ignore
      }

      if ("speechSynthesis" in window) {
        const loadVoices = () => {
          this.speechVoices = window.speechSynthesis.getVoices();
          this.selectedVoice = this.pickBestVoice(this.speechVoices);
        };

        loadVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
          window.speechSynthesis.onvoiceschanged = loadVoices;
        }
      }
    }
  }

  /**
   * Spiker Ses Seçimi:
   * Kullanıcının beğendiği Erkek İngiliz (British Male / en-GB) spiker sesini kesin olarak seçer:
   * Chrome "Google UK English Male", Apple "Daniel" / "Oliver" / "George", Edge "Ryan (Natural) en-GB" vb.
   */
  private pickBestVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
    if (!voices || voices.length === 0) return null;

    const femaleKeywords = [
      "female", "woman", "girl", "zira", "susan", "hazel", "victoria", 
      "libby", "sonia", "mia", "stephanie", "catherine", "serena", 
      "alice", "fiona", "karen", "samantha"
    ];

    const isFemale = (v: SpeechSynthesisVoice) => {
      const n = (v.name || "").toLowerCase();
      return femaleKeywords.some(kw => n.includes(kw));
    };

    const isBritish = (v: SpeechSynthesisVoice) => {
      const l = (v.lang || "").toLowerCase();
      const n = (v.name || "").toLowerCase();
      return (
        l.includes("en-gb") || 
        l.includes("en_gb") || 
        n.includes("uk english") || 
        n.includes("united kingdom") || 
        n.includes("great britain") ||
        n.includes("british")
      );
    };

    const britishVoices = voices.filter(isBritish);

    // 1. Chrome: "Google UK English Male" (Doğrudan berrak İngiliz erkek spiker)
    const googleUkMale = britishVoices.find(v => {
      const n = v.name.toLowerCase();
      return n.includes("google") && n.includes("male");
    });
    if (googleUkMale) return googleUkMale;

    // 2. Apple / Safari / macOS / iOS ikonik İngiliz erkek spikeri: Daniel
    const danielVoice = britishVoices.find(v => v.name.toLowerCase().includes("daniel"));
    if (danielVoice) return danielVoice;

    // 3. Diğer popüler İngiliz erkek isimleri (Oliver, George, Ryan, Arthur, Malcolm, Jamie, Alfie)
    const maleNames = ["oliver", "george", "ryan", "arthur", "malcolm", "jamie", "alfie", "guy"];
    for (const name of maleNames) {
      const match = britishVoices.find(v => v.name.toLowerCase().includes(name));
      if (match) return match;
    }

    // 4. İsmi içinde açıkça "male" geçen herhangi bir İngiliz (en-GB) ses
    const anyBritishMale = britishVoices.find(v => {
      const n = v.name.toLowerCase();
      return n.includes("male") && !isFemale(v);
    });
    if (anyBritishMale) return anyBritishMale;

    // 5. Kadın olmayan (female filtrelenmiş) herhangi bir İngiliz (en-GB) ses
    const nonFemaleBritish = britishVoices.find(v => !isFemale(v));
    if (nonFemaleBritish) return nonFemaleBritish;

    // 6. Eğer cihazda en-GB ses yoksa, diğer İngilizce erkek sesleri (Daniel, Guy, David, Ryan, George, Oliver)
    const anyEnglishVoices = voices.filter(v => (v.lang || "").toLowerCase().startsWith("en"));
    for (const name of ["daniel", "guy", "david", "ryan", "george", "oliver", "male"]) {
      const match = anyEnglishVoices.find(v => v.name.toLowerCase().includes(name) && !isFemale(v));
      if (match) return match;
    }

    // 7. Kadın olmayan herhangi bir İngilizce ses
    const nonFemaleEn = anyEnglishVoices.find(v => !isFemale(v));
    if (nonFemaleEn) return nonFemaleEn;

    // 8. Son çare olarak ilk İngiliz sesi veya ilk ses
    if (britishVoices.length > 0) return britishVoices[0];
    return anyEnglishVoices[0] || voices[0] || null;
  }

  private initContext() {
    if (!this.ctx) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch (e) {
        console.warn("Web Audio not supported", e);
        return;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (!muted) {
      this.initContext();
    }
    if (muted && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (!this.isMuted) {
      this.initContext();
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    return this.isMuted;
  }

  public setVoiceEnabled(enabled: boolean) {
    this.isVoiceEnabled = enabled;
    if (!enabled && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  public getVoiceEnabled(): boolean {
    return this.isVoiceEnabled;
  }

  /**
   * Speak vocal praise dynamically with an energetic, clear arcade announcer voice!
   */
  public speakWord(text: string, pitch = 1.05, rate = 1.0) {
    if (this.isMuted || !this.isVoiceEnabled) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    try {
      window.speechSynthesis.cancel(); // cancel previous speech to ensure crisp instant feedback

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate; // natural, punchy, energetic tempo
      utterance.pitch = pitch; // natural, clear arcade announcer pitch
      utterance.volume = 1.0;

      const latestVoices = window.speechSynthesis.getVoices();
      if (latestVoices && latestVoices.length > 0) {
        this.speechVoices = latestVoices;
        this.selectedVoice = this.pickBestVoice(latestVoices);
      }

      if (this.selectedVoice) {
        utterance.voice = this.selectedVoice;
        utterance.lang = this.selectedVoice.lang || "en-GB";
      } else {
        utterance.lang = "en-GB";
      }

      utterance.onerror = (e) => {
        console.warn("Speech synthesis notice:", e);
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  }

  /**
   * Synthesize real-time stadium crowd roar & cheer using filtered noise buffers
   */
  private playCrowdCheer(intensity = 0.15, duration = 0.8) {
    if (!this.ctx) return;
    try {
      const time = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Generate pink/white noise with random stadium crowd fluctuation
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2 + white * 0.1) * 0.25;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(800, time);
      filter.frequency.exponentialRampToValueAtTime(1400, time + duration * 0.4);
      filter.frequency.exponentialRampToValueAtTime(600, time + duration);
      filter.Q.setValueAtTime(1.8, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(intensity, time + duration * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + duration);
    } catch (e) {
      console.warn("Crowd sound failed", e);
    }
  }

  /**
   * Spoken voice and multi-layer synthesizer for praise events:
   * Cool < Unbelievable (Great) < Perfect < Combo < Legendary
   * Delivered with an iconic, energetic British commentator delivery!
   */
  public playPraise(type: PraiseType) {
    if (this.isMuted) return;
    this.initContext();

    switch (type) {
      case "COOL":
        this.playCoolSound();
        this.speakWord("Cool!", 1.05, 1.02);
        break;
      case "GREAT":
        this.playGreatSound();
        this.speakWord("Unbelievable!", 1.05, 1.0);
        break;
      case "PERFECT":
        this.playPerfectSound();
        this.speakWord("Perfect!", 1.08, 1.0);
        break;
      case "COMBO":
        this.playComboSound();
        this.speakWord("Combo!", 1.08, 1.02);
        break;
      case "LEGENDARY":
        this.playLegendarySound();
        this.speakWord("Legendary!", 1.06, 0.98);
        break;
    }
  }

  private playCoolSound() {
    if (!this.ctx) return;
    try {
      const time = this.ctx.currentTime;
      this.playCrowdCheer(0.08, 0.5);

      // Uplifting 4-note major chord chime with warm sparkle
      const freqs = [392.00, 523.25, 659.25, 783.99]; // G4, C5, E5, G5
      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time + idx * 0.04);
        
        gain.gain.setValueAtTime(0, time + idx * 0.04);
        gain.gain.linearRampToValueAtTime(0.22, time + idx * 0.04 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.04 + 0.40);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(time + idx * 0.04);
        osc.stop(time + idx * 0.04 + 0.45);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  private playGreatSound() {
    if (!this.ctx) return;
    try {
      const time = this.ctx.currentTime;
      this.playCrowdCheer(0.14, 0.7);

      // Football stadium goal horn & sparkling pentatonic fanfare
      const freqs = [329.63, 440.00, 554.37, 659.25, 880.00]; // E4, A4, C#5, E5, A5
      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq * 0.95, time + idx * 0.035);
        osc.frequency.exponentialRampToValueAtTime(freq, time + idx * 0.035 + 0.02);

        gain.gain.setValueAtTime(0, time + idx * 0.035);
        gain.gain.linearRampToValueAtTime(0.25, time + idx * 0.035 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.035 + 0.50);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(time + idx * 0.035);
        osc.stop(time + idx * 0.035 + 0.55);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  private playPerfectSound() {
    if (!this.ctx) return;
    try {
      const time = this.ctx.currentTime;
      this.playCrowdCheer(0.20, 0.9);

      // Triumphant orchestral major brass triad fanfare + sparkling chime
      const freqs = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5, E5, G5, C6, E6
      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq, time + idx * 0.03);
        osc2.frequency.setValueAtTime(freq * 1.004, time + idx * 0.03);

        gain.gain.setValueAtTime(0, time + idx * 0.03);
        gain.gain.linearRampToValueAtTime(0.24, time + idx * 0.03 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.03 + 0.60);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(time + idx * 0.03);
        osc2.start(time + idx * 0.03);
        osc1.stop(time + idx * 0.03 + 0.65);
        osc2.stop(time + idx * 0.03 + 0.65);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playComboSound() {
    if (!this.ctx) return;
    try {
      const time = this.ctx.currentTime;
      this.playCrowdCheer(0.24, 1.1);

      // Hyper-energy rising turbo laser sweep with resonant distortion & delay
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, time);
      osc.frequency.exponentialRampToValueAtTime(1150, time + 0.35);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(500, time);
      filter.frequency.exponentialRampToValueAtTime(3600, time + 0.32);

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.22, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.48);

      // Harmonized power chord burst
      [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
        if (!this.ctx) return;
        const cOsc = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        cOsc.type = "triangle";
        cOsc.frequency.setValueAtTime(f, time + 0.1 + i * 0.02);
        cGain.gain.setValueAtTime(0, time + 0.1 + i * 0.02);
        cGain.gain.linearRampToValueAtTime(0.18, time + 0.1 + i * 0.02 + 0.01);
        cGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1 + i * 0.02 + 0.5);
        cOsc.connect(cGain);
        cGain.connect(this.ctx.destination);
        cOsc.start(time + 0.1 + i * 0.02);
        cOsc.stop(time + 0.1 + i * 0.02 + 0.55);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  private playLegendarySound() {
    if (!this.ctx) return;
    try {
      const time = this.ctx.currentTime;
      // Massive 50,000-person stadium crowd roar & ecstatic cheer!
      this.playCrowdCheer(0.35, 1.6);

      // 1. Earth-shaking sub-bass seismic impact boom (35Hz)
      const oscBass = this.ctx.createOscillator();
      const gainBass = this.ctx.createGain();
      oscBass.type = "sine";
      oscBass.frequency.setValueAtTime(140, time);
      oscBass.frequency.exponentialRampToValueAtTime(32, time + 0.65);

      gainBass.gain.setValueAtTime(0, time);
      gainBass.gain.linearRampToValueAtTime(0.40, time + 0.01);
      gainBass.gain.exponentialRampToValueAtTime(0.001, time + 0.70);

      oscBass.connect(gainBass);
      gainBass.connect(this.ctx.destination);
      oscBass.start(time);
      oscBass.stop(time + 0.75);

      // 2. Twin Stadium Air Horn / Brass Fanfare chords
      [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, time + 0.05);

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1200, time + 0.05);
        filter.frequency.exponentialRampToValueAtTime(3800, time + 0.25);

        gain.gain.setValueAtTime(0, time + 0.05);
        gain.gain.linearRampToValueAtTime(0.18, time + 0.05 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05 + 0.85);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(time + 0.05);
        osc.stop(time + 0.05 + 0.90);
      });

      // 3. Fast sparkling cosmic golden run
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.00];
      notes.forEach((f, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, time + 0.15 + i * 0.035);

        gain.gain.setValueAtTime(0, time + 0.15 + i * 0.035);
        gain.gain.linearRampToValueAtTime(0.24, time + 0.15 + i * 0.035 + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15 + i * 0.035 + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(time + 0.15 + i * 0.035);
        osc.stop(time + 0.15 + i * 0.035 + 0.55);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playClick() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;

      // Higher pitched (inceltilmiş), perfectly crisp, clean & punchy UI click sound
      // 1. High-frequency resonant click tone (980Hz -> 480Hz)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(980, time);
      osc.frequency.exponentialRampToValueAtTime(480, time + 0.045);

      gain.gain.setValueAtTime(0.58, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.055);

      // 2. Crisp crystal click snap transient (2400Hz -> 1100Hz)
      const snapOsc = this.ctx.createOscillator();
      const snapGain = this.ctx.createGain();
      snapOsc.type = "triangle";
      snapOsc.frequency.setValueAtTime(2400, time);
      snapOsc.frequency.exponentialRampToValueAtTime(1100, time + 0.012);

      snapGain.gain.setValueAtTime(0.42, time);
      snapGain.gain.exponentialRampToValueAtTime(0.001, time + 0.016);

      snapOsc.connect(snapGain);
      snapGain.connect(this.ctx.destination);

      snapOsc.start(time);
      snapOsc.stop(time + 0.018);
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playGrab() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const duration = 0.13; // ~130ms deep aerodynamic whip swish

      // Aerodynamic whip swish through empty air - Thick & Deep with matching clear volume
      // 1. High-speed airy whip noise sweep with warm resonant bandpass
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }

      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = buffer;

      const whipFilter = this.ctx.createBiquadFilter();
      whipFilter.type = "bandpass";
      whipFilter.frequency.setValueAtTime(420, time);
      whipFilter.frequency.exponentialRampToValueAtTime(1850, time + duration * 0.42);
      whipFilter.frequency.exponentialRampToValueAtTime(480, time + duration);
      whipFilter.Q.setValueAtTime(2.6, time); // thick whipping resonance

      const whipGain = this.ctx.createGain();
      whipGain.gain.setValueAtTime(0.001, time);
      whipGain.gain.linearRampToValueAtTime(0.38, time + duration * 0.38);
      whipGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      noiseSource.connect(whipFilter);
      whipFilter.connect(whipGain);
      whipGain.connect(this.ctx.destination);

      noiseSource.start(time);
      noiseSource.stop(time + duration);

      // 2. Thick low-mid aerodynamic whistling body (deep cutting air displacement)
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, time);
      osc.frequency.exponentialRampToValueAtTime(620, time + duration * 0.35);
      osc.frequency.exponentialRampToValueAtTime(140, time + duration * 0.9);

      oscGain.gain.setValueAtTime(0.001, time);
      oscGain.gain.linearRampToValueAtTime(0.28, time + duration * 0.35);
      oscGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + duration);

      // 3. Sub air-pocket weight (punchy air displacement thump)
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(120, time);
      subOsc.frequency.exponentialRampToValueAtTime(50, time + duration * 0.7);

      subGain.gain.setValueAtTime(0.22, time);
      subGain.gain.exponentialRampToValueAtTime(0.001, time + duration * 0.7);

      subOsc.connect(subGain);
      subGain.connect(this.ctx.destination);

      subOsc.start(time);
      subOsc.stop(time + duration * 0.75);
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playPlace() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;

      // Ultra-Crisp High-Pitched Mechanical Keyboard Switch Click ("Çok İnce Klavye Tuşu Sesi")
      // 1. High-frequency tactile switch transient snap (3600Hz -> 1800Hz)
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.005); // ~5ms
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
      }

      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = buffer;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(3600, time);
      noiseFilter.Q.setValueAtTime(3.5, time);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.35, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.005);

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);

      noiseSource.start(time);

      // 2. High-pitched crisp keycap resonance tone (1600Hz -> 820Hz)
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(1600, time);
      osc.frequency.exponentialRampToValueAtTime(820, time + 0.035);

      oscGain.gain.setValueAtTime(0.42, time);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.042);

      // 3. Secondary upper-harmonic click clack (2400Hz -> 1200Hz)
      const clackOsc = this.ctx.createOscillator();
      const clackGain = this.ctx.createGain();

      clackOsc.type = "sine";
      clackOsc.frequency.setValueAtTime(2400, time);
      clackOsc.frequency.exponentialRampToValueAtTime(1200, time + 0.02);

      clackGain.gain.setValueAtTime(0.22, time);
      clackGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);

      clackOsc.connect(clackGain);
      clackGain.connect(this.ctx.destination);

      clackOsc.start(time);
      clackOsc.stop(time + 0.028);
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playClear(comboCount: number) {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      
      // Light crystal "dılııın" Level-Up ascending chime arpeggio
      // Joyful, uplifting game accomplishment sound with sparkling bell overtones
      const baseNote = 523.25 * Math.pow(1.05946, (comboCount % 6) * 2); // C5 upwards scale by combo

      // 1. Gentle soft warm bass thud (very subtle, pleasant)
      const oscBass = this.ctx.createOscillator();
      const gainBass = this.ctx.createGain();
      oscBass.type = "sine";
      oscBass.frequency.setValueAtTime(130, time);
      oscBass.frequency.exponentialRampToValueAtTime(65, time + 0.18);

      gainBass.gain.setValueAtTime(0, time);
      gainBass.gain.linearRampToValueAtTime(0.12, time + 0.005);
      gainBass.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

      oscBass.connect(gainBass);
      gainBass.connect(this.ctx.destination);
      oscBass.start(time);
      oscBass.stop(time + 0.24);

      // 2. Ascending Level-Up "Dı-lıı-ıın" Chime Arpeggio Notes
      // Intervals: [C5 (1.0), E5 (1.25), G5 (1.5), C6 (2.0), E6 (2.5)]
      const arpeggioRatios = [1.0, 1.25, 1.5, 2.0, 2.5];
      const noteDelay = 0.045; // ~45ms between notes for that classic brisk "dılıın" roll

      arpeggioRatios.forEach((ratio, idx) => {
        if (!this.ctx) return;
        const noteTime = time + idx * noteDelay;
        const freq = baseNote * ratio;

        // Primary pure crystal bell oscillator
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, noteTime);

        // Gentle sparkle shimmer
        gain.gain.setValueAtTime(0, noteTime);
        gain.gain.linearRampToValueAtTime(0.14 - idx * 0.015, noteTime + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.38 + idx * 0.05);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.45 + idx * 0.05);

        // High crystal glass harmonic (2x octave shimmer)
        const harmOsc = this.ctx.createOscillator();
        const harmGain = this.ctx.createGain();
        harmOsc.type = "sine";
        harmOsc.frequency.setValueAtTime(freq * 2, noteTime);

        harmGain.gain.setValueAtTime(0, noteTime);
        harmGain.gain.linearRampToValueAtTime(0.04, noteTime + 0.003);
        harmGain.gain.exponentialRampToValueAtTime(0.0005, noteTime + 0.22);

        harmOsc.connect(harmGain);
        harmGain.connect(this.ctx.destination);

        harmOsc.start(noteTime);
        harmOsc.stop(noteTime + 0.25);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playCombo() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      // Synthesize a retro arcade sweep
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(200, time);
      osc.frequency.linearRampToValueAtTime(800, time + 0.3);

      gain.gain.setValueAtTime(0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

      // Lowpass filter to make it sound premium and soft, not harsh
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, time);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(time + 0.3);
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  public playVictory() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      // Beautiful major arpeggio
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];

      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time + idx * 0.1);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.12, time + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.1 + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(time + idx * 0.1);
        osc.stop(time + idx * 0.1 + 0.6);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  /**
   * Triumphant Royal Record Fanfare for New High Scores!
   * Uplifting brass arpeggio, sparkling bell cascade & warm harmonic richness
   * Inspires joy, triumph and an immediate desire to play again!
   */
  public playNewRecordFanfare() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;

      // 1. Triumphant Warm Brass/Harmonic Fanfare Chords (C Major -> F Major -> G Major -> High C Major)
      const chordEvents = [
        { timeOffset: 0.0, freqs: [261.63, 329.63, 392.00], duration: 0.18, vol: 0.15 }, // C4 Major
        { timeOffset: 0.18, freqs: [293.66, 369.99, 440.00], duration: 0.18, vol: 0.16 }, // D4/F#
        { timeOffset: 0.36, freqs: [329.63, 392.00, 493.88], duration: 0.20, vol: 0.18 }, // E4/G/B
        { timeOffset: 0.56, freqs: [392.00, 523.25, 659.25, 783.99], duration: 0.22, vol: 0.22 }, // G4/C5/E5/G5
        { timeOffset: 0.78, freqs: [523.25, 659.25, 783.99, 1046.50], duration: 0.85, vol: 0.26 }, // Grand Final C5-C6 Chord
      ];

      chordEvents.forEach(chord => {
        chord.freqs.forEach(freq => {
          if (!this.ctx) return;
          const noteStart = time + chord.timeOffset;
          
          // Primary rich horn/lead wave
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();

          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, noteStart);

          filter.type = "lowpass";
          filter.frequency.setValueAtTime(1800, noteStart);
          filter.frequency.exponentialRampToValueAtTime(3200, noteStart + chord.duration * 0.5);

          gain.gain.setValueAtTime(0.001, noteStart);
          gain.gain.linearRampToValueAtTime(chord.vol / chord.freqs.length, noteStart + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, noteStart + chord.duration);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(noteStart);
          osc.stop(noteStart + chord.duration + 0.05);

          // Sub-harmonic warmth
          const sineOsc = this.ctx.createOscillator();
          const sineGain = this.ctx.createGain();
          sineOsc.type = "sine";
          sineOsc.frequency.setValueAtTime(freq, noteStart);

          sineGain.gain.setValueAtTime(0.001, noteStart);
          sineGain.gain.linearRampToValueAtTime(0.08 / chord.freqs.length, noteStart + 0.015);
          sineGain.gain.exponentialRampToValueAtTime(0.001, noteStart + chord.duration);

          sineOsc.connect(sineGain);
          sineGain.connect(this.ctx.destination);

          sineOsc.start(noteStart);
          sineOsc.stop(noteStart + chord.duration + 0.05);
        });
      });

      // 2. Sparkling Golden Victory Bells Arpeggio
      const bellPitches = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.00];
      bellPitches.forEach((pitch, i) => {
        if (!this.ctx) return;
        const bellStart = time + 0.8 + i * 0.07;
        const bellOsc = this.ctx.createOscillator();
        const bellGain = this.ctx.createGain();

        bellOsc.type = "sine";
        bellOsc.frequency.setValueAtTime(pitch, bellStart);

        bellGain.gain.setValueAtTime(0.001, bellStart);
        bellGain.gain.linearRampToValueAtTime(0.12 - i * 0.01, bellStart + 0.005);
        bellGain.gain.exponentialRampToValueAtTime(0.0005, bellStart + 0.55);

        bellOsc.connect(bellGain);
        bellGain.connect(this.ctx.destination);

        bellOsc.start(bellStart);
        bellOsc.stop(bellStart + 0.6);
      });

      // 3. Spoken Announcement: "New High Score!" or "Victory!"
      setTimeout(() => {
        this.speakWord("New High Score!", 0.82, 1.05);
      }, 750);

    } catch (e) {
      console.warn("Audio failed", e);
    }
  }

  /**
   * Oyun bitti ekranı gelmeden önce alttan yukarıya doğru satırlar dolarken çalan kademeli melodi
   * step: 0 (en alt satır 7) ile 7 (en üst satır 0) arası kademeli yükselen ton
   */
  public playGameOverRowFill(step: number) {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      // C4'ten C5'e kadar kademeli yükselen armonik skala
      const baseFreq = 261.63;
      const semitones = [0, 2, 4, 5, 7, 9, 11, 12];
      const semitone = semitones[Math.min(Math.max(step, 0), 7)];
      const freq = baseFreq * Math.pow(2, semitone / 12);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, time + 0.08);

      gain.gain.setValueAtTime(0.18, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

      // İnce net tık efekti
      const click = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(freq * 2.2, time);
      clickGain.gain.setValueAtTime(0.12, time);
      clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      click.connect(clickGain);
      clickGain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.1);
      click.start(time);
      click.stop(time + 0.04);
    } catch (e) {
      console.warn("Row fill audio failed", e);
    }
  }

  public playGameOver() {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const notes = [300, 240, 180, 120];

      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, time + idx * 0.15);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.15, time + idx * 0.15 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.15 + 0.4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(time + idx * 0.15);
        osc.stop(time + idx * 0.15 + 0.45);
      });
    } catch (e) {
      console.warn("Audio failed", e);
    }
  }
}

export const audio = new SoundManager();
