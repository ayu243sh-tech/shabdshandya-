import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const PRESET_SCENERY_URLS: Record<string, string> = {
  twilight: '/src/assets/images/scenery_twilight_ghat_1796484369291.jpg',
  monsoon: '/src/assets/images/scenery_monsoon_courtyard_1796484368416.jpg',
  candlelight: '/src/assets/images/scenery_candlelit_mushaira_1796484369254.jpg',
  autumn: '/src/assets/images/scenery_autumn_chinar_1796484368517.jpg',
  moonlight: '/src/assets/images/scenery_moonlit_mustard_1796484369039.jpg',
  dawn: '/src/assets/images/scenery_himalayan_dawn_1796484369454.jpg',
};

function sanitizeHex(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const cleaned = hex.trim();
  return /^#[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : fallback;
}

interface SceneSpec {
  sceneryCaption: string;
  matchedPresetKey: 'twilight' | 'monsoon' | 'candlelight' | 'autumn' | 'moonlight' | 'dawn';
  skyTop: string;
  skyHorizon: string;
  distantHill: string;
  foregroundTone: string;
  accentGlow: string;
  celestial: 'moon' | 'dusk_sun' | 'mist_clouds' | 'stars';
  landscape: 'river_ghat' | 'hills' | 'arches' | 'meadow' | 'trees';
  motif: 'diyas' | 'rain' | 'petals' | 'leaves' | 'birds';
}

function buildInkWashSvg(spec: SceneSpec): string {
  const skyTop = sanitizeHex(spec.skyTop, '#2D3142');
  const skyHorizon = sanitizeHex(spec.skyHorizon, '#E8C59E');
  const distantHill = sanitizeHex(spec.distantHill, '#5C5470');
  const fgTone = sanitizeHex(spec.foregroundTone, '#2A211C');
  const glow = sanitizeHex(spec.accentGlow, '#E07A38');

  let celestialSvg = '';
  if (spec.celestial === 'moon') {
    celestialSvg = `
      <circle cx="910" cy="145" r="46" fill="${glow}" opacity="0.22"/>
      <path d="M920 112 A36 36 0 1 0 948 168 A28 28 0 1 1 920 112 Z" fill="#FBF7F0" opacity="0.92"/>
      <circle cx="740" cy="98" r="2" fill="#FBF7F0" opacity="0.7"/>
      <circle cx="810" cy="72" r="1.5" fill="#FBF7F0" opacity="0.6"/>
      <circle cx="995" cy="110" r="2" fill="#FBF7F0" opacity="0.75"/>
    `;
  } else if (spec.celestial === 'dusk_sun') {
    celestialSvg = `
      <circle cx="620" cy="285" r="110" fill="${glow}" opacity="0.28"/>
      <circle cx="620" cy="285" r="54" fill="${glow}" opacity="0.78"/>
    `;
  } else if (spec.celestial === 'mist_clouds') {
    celestialSvg = `
      <ellipse cx="320" cy="140" rx="180" ry="34" fill="#FBF7F0" opacity="0.32"/>
      <ellipse cx="440" cy="155" rx="140" ry="26" fill="#FBF7F0" opacity="0.24"/>
      <ellipse cx="860" cy="125" rx="210" ry="38" fill="#FBF7F0" opacity="0.28"/>
    `;
  } else {
    celestialSvg = `
      <circle cx="240" cy="95" r="2.2" fill="#FBF7F0" opacity="0.8"/>
      <circle cx="420" cy="70" r="1.8" fill="#FBF7F0" opacity="0.65"/>
      <circle cx="680" cy="110" r="2.4" fill="#FBF7F0" opacity="0.85"/>
      <circle cx="880" cy="84" r="1.8" fill="#FBF7F0" opacity="0.7"/>
      <circle cx="1010" cy="135" r="2" fill="#FBF7F0" opacity="0.75"/>
    `;
  }

  let landscapeSvg = '';
  if (spec.landscape === 'river_ghat') {
    landscapeSvg = `
      <path d="M0 370 Q280 315 580 365 T1200 350 L1200 675 L0 675 Z" fill="${distantHill}" opacity="0.55"/>
      <rect x="0" y="420" width="1200" height="255" fill="${distantHill}" opacity="0.38"/>
      <path d="M0 440 L310 440 L345 480 L0 480 Z" fill="${fgTone}" opacity="0.78"/>
      <path d="M0 480 L380 480 L420 530 L0 530 Z" fill="${fgTone}" opacity="0.88"/>
      <path d="M80 340 L80 440 L175 440 L175 340 L128 285 Z" fill="${fgTone}" opacity="0.86"/>
      <ellipse cx="760" cy="540" rx="260" ry="18" fill="${glow}" opacity="0.22"/>
      <path d="M670 505 Q760 528 855 505 L830 520 Q760 535 692 520 Z" fill="${fgTone}" opacity="0.9"/>
    `;
  } else if (spec.landscape === 'arches') {
    landscapeSvg = `
      <path d="M0 390 Q320 335 640 385 T1200 370 L1200 675 L0 675 Z" fill="${distantHill}" opacity="0.45"/>
      <path d="M0 0 L1200 0 L1200 675 L1030 675 L1030 290 Q1030 160 880 160 Q730 160 730 290 L730 675 L470 675 L470 290 Q470 160 320 160 Q170 160 170 290 L170 675 L0 675 Z" fill="${fgTone}" opacity="0.86"/>
      <rect x="0" y="560" width="1200" height="115" fill="${fgTone}" opacity="0.92"/>
      <circle cx="600" cy="255" r="22" fill="${glow}" opacity="0.85"/>
      <circle cx="600" cy="255" r="68" fill="${glow}" opacity="0.22"/>
    `;
  } else if (spec.landscape === 'trees') {
    landscapeSvg = `
      <path d="M0 385 Q340 310 680 375 T1200 355 L1200 675 L0 675 Z" fill="${distantHill}" opacity="0.52"/>
      <path d="M0 470 Q420 430 820 465 T1200 450 L1200 675 L0 675 Z" fill="${fgTone}" opacity="0.72"/>
      <path d="M180 675 L195 210 L212 675 Z" fill="${fgTone}" opacity="0.92"/>
      <circle cx="204" cy="200" r="95" fill="${glow}" opacity="0.42"/>
      <circle cx="155" cy="240" r="70" fill="${distantHill}" opacity="0.55"/>
      <path d="M975 675 L990 250 L1006 675 Z" fill="${fgTone}" opacity="0.9"/>
      <circle cx="998" cy="245" r="85" fill="${glow}" opacity="0.38"/>
    `;
  } else if (spec.landscape === 'meadow') {
    landscapeSvg = `
      <path d="M0 375 Q300 345 600 375 T1200 365 L1200 675 L0 675 Z" fill="${distantHill}" opacity="0.48"/>
      <path d="M0 435 Q360 395 760 445 T1200 425 L1200 675 L0 675 Z" fill="${fgTone}" opacity="0.78"/>
      <path d="M0 515 Q420 480 860 530 T1200 500 L1200 675 L0 675 Z" fill="${fgTone}" opacity="0.92"/>
      <circle cx="290" cy="340" r="64" fill="${fgTone}" opacity="0.88"/>
      <rect x="282" y="370" width="16" height="65" fill="${fgTone}" opacity="0.9"/>
    `;
  } else {
    landscapeSvg = `
      <path d="M0 410 L210 265 L410 380 L650 225 L890 365 L1090 250 L1200 340 L1200 675 L0 675 Z" fill="${distantHill}" opacity="0.55"/>
      <path d="M0 470 L280 360 L540 455 L810 335 L1040 440 L1200 390 L1200 675 L0 675 Z" fill="${fgTone}" opacity="0.82"/>
      <rect x="0" y="545" width="1200" height="130" fill="${distantHill}" opacity="0.35"/>
    `;
  }

  let motifSvg = '';
  if (spec.motif === 'diyas') {
    motifSvg = `
      <circle cx="520" cy="540" r="5" fill="${glow}" opacity="0.9"/>
      <circle cx="640" cy="565" r="4" fill="${glow}" opacity="0.85"/>
      <circle cx="790" cy="585" r="5" fill="${glow}" opacity="0.9"/>
      <circle cx="920" cy="552" r="4" fill="${glow}" opacity="0.8"/>
      <circle cx="1010" cy="605" r="6" fill="${glow}" opacity="0.92"/>
    `;
  } else if (spec.motif === 'rain') {
    motifSvg = `
      <g stroke="#FBF7F0" stroke-width="1.4" opacity="0.38">
        <line x1="180" y1="90" x2="150" y2="210"/>
        <line x1="340" y1="140" x2="310" y2="260"/>
        <line x1="560" y1="60" x2="530" y2="180"/>
        <line x1="780" y1="120" x2="750" y2="240"/>
        <line x1="980" y1="80" x2="950" y2="200"/>
      </g>
    `;
  } else if (spec.motif === 'petals' || spec.motif === 'leaves') {
    const fill = spec.motif === 'petals' ? '#FBF7F0' : glow;
    motifSvg = `
      <ellipse cx="380" cy="240" rx="6" ry="3" transform="rotate(-25 380 240)" fill="${fill}" opacity="0.75"/>
      <ellipse cx="520" cy="295" rx="7" ry="3.5" transform="rotate(18 520 295)" fill="${fill}" opacity="0.7"/>
      <ellipse cx="670" cy="220" rx="6" ry="3" transform="rotate(-40 670 220)" fill="${fill}" opacity="0.8"/>
      <ellipse cx="830" cy="310" rx="7" ry="3.5" transform="rotate(32 830 310)" fill="${fill}" opacity="0.65"/>
    `;
  } else {
    motifSvg = `
      <path d="M460 190 Q470 182 478 190 Q486 182 496 190" fill="none" stroke="${fgTone}" stroke-width="2" opacity="0.65"/>
      <path d="M510 170 Q518 164 524 170 Q530 164 538 170" fill="none" stroke="${fgTone}" stroke-width="1.8" opacity="0.55"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="65%" stop-color="${skyHorizon}"/>
        <stop offset="100%" stop-color="${distantHill}"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="675" fill="url(#sky)"/>
    ${celestialSvg}
    ${landscapeSvg}
    ${motifSvg}
    <rect width="1200" height="675" fill="#FBF7F0" opacity="0.06"/>
  </svg>`.replace(/\s+/g, ' ').trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // --- API: Poetic Analysis & Farhang (Hindi/Urdu Lexicon) ---
  app.post('/api/poems/analyze', async (req, res) => {
    try {
      const { title, poetName, form, language, lines } = req.body ?? {};
      if (!title || !Array.isArray(lines) || lines.length === 0) {
        res.status(400).json({ error: 'कविता का शीर्षक और पंक्तियाँ आवश्यक हैं।' });
        return;
      }

      const poemText = lines.slice(0, 60).join('\n');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `निम्नलिखित ${language || 'हिंदी/उर्दू'} ${form || 'कविता'} का गहन साहित्यिक विश्लेषण शुद्ध और सुरुचिपूर्ण हिंदी (देवनागरी) में प्रस्तुत करें:\n\nशीर्षक: ${title}\nकवि: ${poetName || 'अज्ञात'}\n\n${poemText}`,
        config: {
          systemInstruction:
            'आप एक प्रबुद्ध हिंदी एवं उर्दू साहित्य के मर्मज्ञ आलोचक हैं। सभी उत्तर केवल शुद्ध, सरल और संवेदनशील हिंदी (देवनागरी) में दें। कठिन उर्दू या तत्सम शब्दों का स्पष्ट अर्थ फ़रहंग में शामिल करें।',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bhavarth: {
                type: Type.STRING,
                description: 'कविता का मूल भावार्थ और केंद्रीय संवेदना (3 से 5 वाक्य, हिंदी में)',
              },
              ras: {
                type: Type.STRING,
                description: 'प्रमुख रस एवं मनोभाव (जैसे: शृंगार, करुण, शांत, विप्रलंभ)',
              },
              chhandCraft: {
                type: Type.STRING,
                description: 'छंद, बहर, तुक, रदीफ़-क़ाफ़िया और शिल्प की संक्षिप्त व्याख्या',
              },
              alankar: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                },
                description: 'कविता में प्रयुक्त प्रमुख अलंकार व बिंब (2 से 4)',
              },
              farhang: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                  },
                },
                description: 'कविता के 3 से 6 कठिन उर्दू/हिंदी शब्दों के अर्थ',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      console.error('Error analyzing poem:', err);
      res.status(500).json({ error: 'काव्य विश्लेषण तैयार करने में त्रुटि हुई। कृपया पुनः प्रयास करें।' });
    }
  });

  // --- API: AI-Composed Verse-Matched Scenery ---
  app.post('/api/scenery/compose', async (req, res) => {
    try {
      const { title, form, moods, lines, customDirection } = req.body ?? {};
      if (!Array.isArray(lines) || lines.length === 0) {
        res.status(400).json({ error: 'दृश्य रचने के लिए कविता की पंक्तियाँ आवश्यक हैं।' });
        return;
      }

      const poemText = lines.slice(0, 40).join('\n');
      const moodList = Array.isArray(moods) ? moods.join(', ') : '';
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `इस कविता के वातावरण, समय, ऋतु और बिंबों के अनुरूप एक कलात्मक पृष्ठभूमि दृश्य की परिकल्पना करें:\n\nशीर्षक: ${title || 'अनाम'}\nविधा: ${form || 'कविता'}\nमूड: ${moodList}\nअतिरिक्त कल्पना: ${customDirection || 'कविता के भाव के अनुसार'}\n\nपंक्तियाँ:\n${poemText}`,
        config: {
          systemInstruction:
            'आप एक काव्यात्मक दृश्य-परिकल्पक हैं। कविता की पंक्तियों के अनुसार रंग-संयोजन (6-अंकीय हेक्स कोड जो गर्म हस्तनिर्मित कागज़ और चारकोल सौंदर्य के अनुकूल हों), भूदृश्य, आकाशीय तत्व और एक सुंदर संक्षिप्त हिंदी दृश्य-विवरण (sceneryCaption) चुनें।',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sceneryCaption: {
                type: Type.STRING,
                description: 'कविता से मेल खाते दृश्य का काव्यात्मक हिंदी विवरण (1 से 2 छोटे वाक्य)',
              },
              matchedPresetKey: {
                type: Type.STRING,
                enum: ['twilight', 'monsoon', 'candlelight', 'autumn', 'moonlight', 'dawn'],
              },
              skyTop: { type: Type.STRING, description: 'Hex color e.g. #2B3345' },
              skyHorizon: { type: Type.STRING, description: 'Hex color e.g. #E2B887' },
              distantHill: { type: Type.STRING, description: 'Hex color e.g. #5D536B' },
              foregroundTone: { type: Type.STRING, description: 'Hex color e.g. #29221E' },
              accentGlow: { type: Type.STRING, description: 'Hex color e.g. #D97736' },
              celestial: {
                type: Type.STRING,
                enum: ['moon', 'dusk_sun', 'mist_clouds', 'stars'],
              },
              landscape: {
                type: Type.STRING,
                enum: ['river_ghat', 'hills', 'arches', 'meadow', 'trees'],
              },
              motif: {
                type: Type.STRING,
                enum: ['diyas', 'rain', 'petals', 'leaves', 'birds'],
              },
            },
          },
        },
      });

      const spec = JSON.parse((response.text ?? '{}').trim()) as SceneSpec;
      const presetKey = spec.matchedPresetKey in PRESET_SCENERY_URLS ? spec.matchedPresetKey : 'twilight';
      const scenerySvg = buildInkWashSvg(spec);

      res.json({
        sceneryCaption: spec.sceneryCaption || 'कविता के भावों में रची एक शांत संध्या।',
        sceneryMood: presetKey,
        sceneryUrl: PRESET_SCENERY_URLS[presetKey],
        scenerySvg,
      });
    } catch (err) {
      console.error('Error composing scenery:', err);
      res.status(500).json({ error: 'दृश्य परिकल्पना तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।' });
    }
  });

  // --- API: Personalized Reading List Curator ---
  app.post('/api/poems/match', async (req, res) => {
    try {
      const { preferredMoods, preferredForms, poems } = req.body ?? {};
      if (!Array.isArray(poems) || poems.length === 0) {
        res.json({ recommendations: [] });
        return;
      }

      const compactCatalog = poems.slice(0, 20).map((p: { id: string; title: string; poetName: string; form: string; moods: string[] }) => ({
        id: p.id,
        title: p.title,
        poetName: p.poetName,
        form: p.form,
        moods: p.moods,
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `पाठक की रुचियाँ:\nपसंदीदा मूड/रस: ${(preferredMoods || []).join(', ') || 'शांत, विरह'}\nपसंदीदा शैलियाँ: ${(preferredForms || []).join(', ') || 'ग़ज़ल, मुक्तछंद'}\n\nउपलब्ध कविताएँ:\n${JSON.stringify(compactCatalog)}\n\nपाठक की रुचि के अनुसार शीर्ष 4 कविताओं को क्रमबद्ध करें और प्रत्येक के लिए 1 संक्षिप्त, आत्मीय हिंदी कारण लिखें।`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    poemId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"recommendations":[]}').trim());
      res.json(parsed);
    } catch (err) {
      console.error('Error matching reading list:', err);
      res.status(500).json({ error: 'व्यक्तिगत पठन सूची सँवारने में त्रुटि हुई।' });
    }
  });

  const server = http.createServer(app);

  // --- Real-Time WebSocket Room Presence & Focus Sync ---
  interface ReaderPresence {
    clientId: string;
    userId: string;
    displayName: string;
    poemId: string;
    lineIndex: number;
    isTyping: boolean;
  }

  const wss = new WebSocketServer({ noServer: true });
  const clientsMap = new Map<WebSocket, ReaderPresence>();

  function broadcastRoomState(poemId: string) {
    const readers: Array<{
      clientId: string;
      userId: string;
      displayName: string;
      lineIndex: number;
      isTyping: boolean;
    }> = [];

    for (const [, info] of clientsMap.entries()) {
      if (info.poemId === poemId) {
        readers.push({
          clientId: info.clientId,
          userId: info.userId,
          displayName: info.displayName,
          lineIndex: info.lineIndex,
          isTyping: info.isTyping,
        });
      }
    }

    const payload = JSON.stringify({
      type: 'room:presence',
      poemId,
      readers,
    });

    for (const [ws, info] of clientsMap.entries()) {
      if (info.poemId === poemId && ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  server.on('upgrade', (req, socket, head) => {
    if (req.url === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws) => {
    const clientId = Math.random().toString(36).slice(2, 10);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'room:join' && typeof msg.poemId === 'string') {
          const prev = clientsMap.get(ws);
          const prevPoemId = prev?.poemId;
          clientsMap.set(ws, {
            clientId,
            userId: String(msg.userId || clientId),
            displayName: String(msg.displayName || 'अतिथि पाठक').slice(0, 60),
            poemId: msg.poemId,
            lineIndex: typeof msg.lineIndex === 'number' ? msg.lineIndex : -1,
            isTyping: false,
          });
          if (prevPoemId && prevPoemId !== msg.poemId) {
            broadcastRoomState(prevPoemId);
          }
          broadcastRoomState(msg.poemId);
        } else if (msg.type === 'room:focus') {
          const info = clientsMap.get(ws);
          if (info) {
            info.lineIndex = typeof msg.lineIndex === 'number' ? msg.lineIndex : -1;
            broadcastRoomState(info.poemId);
          }
        } else if (msg.type === 'room:typing') {
          const info = clientsMap.get(ws);
          if (info) {
            info.isTyping = Boolean(msg.isTyping);
            if (typeof msg.lineIndex === 'number') {
              info.lineIndex = msg.lineIndex;
            }
            broadcastRoomState(info.poemId);
          }
        } else if (msg.type === 'room:leave') {
          const info = clientsMap.get(ws);
          if (info) {
            const leftPoemId = info.poemId;
            clientsMap.delete(ws);
            broadcastRoomState(leftPoemId);
          }
        }
      } catch {
        // Ignore malformed WS payloads
      }
    });

    ws.on('close', () => {
      const info = clientsMap.get(ws);
      if (info) {
        const leftPoemId = info.poemId;
        clientsMap.delete(ws);
        broadcastRoomState(leftPoemId);
      }
    });
  });

  // --- Vite / Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ShabdSandhya server running on http://localhost:${PORT}`);
  });
}

startServer();
