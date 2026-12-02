import React, { useRef, useState } from 'react';
import { Activity, Battery, CircuitBoard, RotateCcw, Zap } from 'lucide-react';
import { Lang, tr } from '../types';

type Part = 'Q1' | 'Q2' | 'R1' | 'LED' | 'VIN';

const partInfo: Record<Part, { title: string; fr: string; value: string }> = {
  Q1: { title: 'Q1 · Driver', fr: 'Premier transistor : son courant collecteur commande la base de Q2.', value: 'NPN · BC547' },
  Q2: { title: 'Q2 · Output', fr: 'Second transistor : il fournit le courant amplifié à la charge.', value: 'NPN · BC547' },
  R1: { title: 'R1 · Limitation', fr: 'La résistance fixe le courant maximal disponible dans la charge.', value: '330 Ω' },
  LED: { title: 'D1 · Charge', fr: 'La LED visualise le courant de sortie. Sa luminosité suit le courant.', value: 'LED rouge · Vf ≈ 2 V' },
  VIN: { title: 'VCC · Alimentation', fr: 'Alimentation continue du montage.', value: '9 V DC' },
};

export const DarlingtonBlenderScene: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [beta1, setBeta1] = useState(120);
  const [beta2, setBeta2] = useState(120);
  const [inputUa, setInputUa] = useState(0.12);
  const [selected, setSelected] = useState<Part>('Q1');
  const [rotation, setRotation] = useState({ x: 0, y: -12 });
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

  const betaTotal = beta1 * beta2 + beta1 + beta2;
  const theoreticalMa = betaTotal * inputUa / 1000;
  const loadLimitMa = (9 - 1.35 - 2) / 330 * 1000;
  const outputMa = Math.min(theoreticalMa, loadLimitMa);
  const saturated = theoreticalMa >= loadLimitMa;
  const ledPower = Math.max(0.12, Math.min(1, outputMa / loadLimitMa));
  const baseVoltage = 0.68;
  const emitter1 = 0.68;
  const emitter2 = 1.36;

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, y: event.clientY, rx: rotation.x, ry: rotation.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    setRotation({
      x: Math.max(-18, Math.min(18, drag.current.rx + (event.clientY - drag.current.y) * 0.22)),
      y: Math.max(-32, Math.min(32, drag.current.ry + (event.clientX - drag.current.x) * 0.28)),
    });
  };
  const endDrag = () => { drag.current = null; };

  const reset = () => {
    setBeta1(120);
    setBeta2(120);
    setInputUa(0.12);
    setRotation({ x: 0, y: -12 });
    setSelected('Q1');
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-700 bg-[#101820] text-slate-100 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#17232d] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-300"><CircuitBoard size={18} /></div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[.22em] text-cyan-300">3D COMPONENT LAB · BJT 04</div>
            <h3 className="text-sm font-bold text-white">{tr(lang, 'Cascade Darlington · Vue assemblage', 'زوج دارلنغتون · عرض التجميع', 'Darlington Pair · Assembly view')}</h3>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          {tr(lang, 'Simulation active', 'المحاكاة نشطة', 'Simulation active')}
          <button onClick={reset} className="ml-2 inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"><RotateCcw size={12} /> Reset</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div className="relative min-h-[420px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#314654_0%,#182630_46%,#0c141b_100%)]"
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
          style={{ touchAction: 'pan-y', cursor: 'grab' }}>
          <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(148,190,210,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(148,190,210,.22) 1px,transparent 1px)', backgroundSize: '34px 34px', transform: 'perspective(600px) rotateX(58deg) scale(1.6)', transformOrigin: 'center 70%' }} />
          <div className="absolute left-4 top-4 z-10 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-[10px] font-mono tracking-widest text-slate-400 backdrop-blur">
            CAMERA / ORBITAL<br /><span className="text-cyan-300">DRAG TO ROTATE</span>
          </div>
          <div className="absolute right-4 top-4 z-10 flex gap-2">
            <span className="rounded-md border border-white/10 bg-black/25 px-2 py-1 text-[10px] font-mono text-slate-400">ORTHO · 50 mm</span>
            <span className="rounded-md border border-white/10 bg-black/25 px-2 py-1 text-[10px] font-mono text-slate-400">CYCLES LOOK</span>
          </div>

          <div className="relative mx-auto flex min-h-[420px] w-full items-center justify-center overflow-hidden p-4 sm:p-8">
            <div className="w-full max-w-[760px] transition-transform duration-75 ease-out"
              style={{ transform: `perspective(1100px) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`, transformStyle: 'preserve-3d' }}>
              <svg viewBox="0 0 760 430" className="w-full select-none drop-shadow-[0_35px_28px_rgba(0,0,0,.6)]" role="img" aria-label="Darlington pair 3D electronics assembly">
                <defs>
                  <linearGradient id="db-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#256b62"/><stop offset=".52" stopColor="#164b48"/><stop offset="1" stopColor="#0b302f"/></linearGradient>
                  <linearGradient id="db-black" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#343b43"/><stop offset=".45" stopColor="#090d12"/><stop offset="1" stopColor="#252b32"/></linearGradient>
                  <linearGradient id="db-metal" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#64717d"/><stop offset=".22" stopColor="#f1f5f9"/><stop offset=".5" stopColor="#8997a3"/><stop offset=".8" stopColor="#e2e8f0"/><stop offset="1" stopColor="#596773"/></linearGradient>
                  <linearGradient id="db-copper" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f8d58b"/><stop offset=".5" stopColor="#b97832"/><stop offset="1" stopColor="#70431e"/></linearGradient>
                  <linearGradient id="db-res" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8d5729"/><stop offset=".25" stopColor="#e9c58c"/><stop offset=".72" stopColor="#c58c4c"/><stop offset="1" stopColor="#6d411f"/></linearGradient>
                  <radialGradient id="db-led"><stop stopColor="#fff1c2"/><stop offset=".35" stopColor="#fb7185"/><stop offset="1" stopColor="#9f1239"/></radialGradient>
                  <filter id="db-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
                </defs>

                {/* PCB board, bevel and mounting holes */}
                <path d="M88 116 L634 72 L704 305 L151 365 Z" fill="#05090d" opacity=".55" transform="translate(0 15)"/>
                <path d="M88 102 L634 58 L704 291 L151 351 Z" fill="#071c1b" stroke="#7c9b92" strokeWidth="3"/>
                <path d="M88 102 L634 58 L704 291 L151 351 Z" fill="url(#db-board)" stroke="#4f8278" strokeWidth="2"/>
                <path d="M104 113 L625 72 L686 282 L160 338 Z" fill="none" stroke="#8bb9a6" strokeOpacity=".28" strokeWidth="1.5" strokeDasharray="4 7"/>
                {[ [117,128],[626,87],[683,279],[164,326] ].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="10" fill="#081014" stroke="#c4a46c" strokeWidth="2"/><circle cx={x} cy={y} r="4" fill="#27333b"/></g>)}
                <text x="120" y="305" fill="#b7d5c7" opacity=".55" fontSize="11" fontFamily="monospace" letterSpacing="3">DARLINGTON / LAB-04</text>

                {/* Copper traces and pads */}
                <g fill="none" stroke="#c58a43" strokeWidth="7" strokeLinecap="round" opacity=".9">
                  <path d="M170 160 L235 145 L282 166 L355 151 L424 170 L500 151 L584 137"/>
                  <path d="M192 270 L264 251 L324 269 L390 249 L468 264 L553 242 L635 253"/>
                  <path d="M285 168 L300 222 L336 247"/><path d="M424 170 L428 222 L468 264"/>
                  <path d="M500 151 L520 210 L553 242"/>
                </g>
                <g fill="url(#db-copper)" stroke="#583918" strokeWidth="1.5">
                  {[[170,160],[282,166],[355,151],[424,170],[500,151],[584,137],[192,270],[264,251],[390,249],[468,264],[553,242],[635,253]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="7"/>)}
                </g>

                {/* Power rails */}
                <path d="M175 132 L575 100" stroke="#eab45c" strokeWidth="5" strokeLinecap="round"/>
                <path d="M194 292 L604 270" stroke="#5db9ad" strokeWidth="5" strokeLinecap="round"/>
                <text x="185" y="119" fill="#ffe0a3" fontSize="12" fontWeight="bold" fontFamily="monospace">+9V</text>
                <text x="598" y="288" fill="#8ee0d2" fontSize="12" fontWeight="bold" fontFamily="monospace">0V / GND</text>

                {/* Current path */}
                <path d="M200 136 L278 130 L355 145 L423 160 L495 145 L570 129" fill="none" stroke="#facc15" strokeWidth="3" strokeDasharray="8 9" className="animate-[dash_1s_linear_infinite]" opacity=".95"/>
                <path d="M202 276 L260 258 L324 270 L390 250 L468 264 L553 242" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 8" opacity=".8"/>

                {/* Q1 transistor pins */}
                <g onClick={() => setSelected('Q1')} style={{ cursor: 'pointer' }}>
                  <path d="M300 172 L290 213 L275 230 M300 172 L318 209 L340 225 M300 172 L300 232" stroke="url(#db-metal)" strokeWidth="6" fill="none" strokeLinecap="round"/>
                  <path d="M275 230 L260 249 M340 225 L355 244 M300 232 L300 250" stroke="#d5dce2" strokeWidth="4" fill="none"/>
                  <ellipse cx="300" cy="153" rx="45" ry="13" fill="#000" opacity=".45" filter="url(#db-shadow)"/>
                  <rect x="266" y="91" width="68" height="78" rx="22" fill="url(#db-black)" stroke={selected === 'Q1' ? '#fbbf24' : '#87939e'} strokeWidth={selected === 'Q1' ? 3 : 1.5}/>
                  <ellipse cx="300" cy="94" rx="34" ry="10" fill="#49525d" opacity=".7"/>
                  <path d="M276 105 Q300 96 324 105" stroke="#8d9aa5" strokeOpacity=".5" fill="none"/>
                  <text x="300" y="128" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="bold" fontFamily="monospace">BC547</text>
                  <text x="300" y="145" textAnchor="middle" fill="#a5b4c1" fontSize="10" fontFamily="monospace">Q1</text>
                  <rect x="252" y="76" width="96" height="111" rx="13" fill="transparent" stroke={selected === 'Q1' ? '#fbbf24' : 'transparent'} strokeDasharray="5 4"/>
                </g>

                {/* Q2 transistor pins */}
                <g onClick={() => setSelected('Q2')} style={{ cursor: 'pointer' }}>
                  <path d="M470 157 L455 203 L443 223 M470 157 L488 198 L508 220 M470 157 L470 225" stroke="url(#db-metal)" strokeWidth="6" fill="none" strokeLinecap="round"/>
                  <path d="M443 223 L429 245 M508 220 L523 240 M470 225 L470 249" stroke="#d5dce2" strokeWidth="4" fill="none"/>
                  <ellipse cx="470" cy="138" rx="45" ry="13" fill="#000" opacity=".45" filter="url(#db-shadow)"/>
                  <rect x="436" y="76" width="68" height="78" rx="22" fill="url(#db-black)" stroke={selected === 'Q2' ? '#fbbf24' : '#87939e'} strokeWidth={selected === 'Q2' ? 3 : 1.5}/>
                  <ellipse cx="470" cy="79" rx="34" ry="10" fill="#49525d" opacity=".7"/>
                  <path d="M446 90 Q470 81 494 90" stroke="#8d9aa5" strokeOpacity=".5" fill="none"/>
                  <text x="470" y="113" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="bold" fontFamily="monospace">BC547</text>
                  <text x="470" y="130" textAnchor="middle" fill="#a5b4c1" fontSize="10" fontFamily="monospace">Q2</text>
                  <rect x="422" y="61" width="96" height="111" rx="13" fill="transparent" stroke={selected === 'Q2' ? '#fbbf24' : 'transparent'} strokeDasharray="5 4"/>
                </g>

                {/* Common collector bridge */}
                <path d="M300 100 L300 55 L470 55 L470 85" stroke="#d8b36c" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M300 55 L470 55" stroke="#f7d88d" strokeWidth="2" fill="none"/>
                <rect x="348" y="39" width="72" height="22" rx="6" fill="#17212a" stroke="#9b845c"/>
                <text x="384" y="54" textAnchor="middle" fill="#f5d79b" fontSize="10" fontFamily="monospace">C1 = C2</text>

                {/* Interstage emitter-to-base link */}
                <path d="M340 225 L380 225 L380 190 L435 190" stroke="#44c6f2" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M340 225 L380 225 L380 190 L435 190" stroke="#c9f6ff" strokeWidth="1.5" fill="none" strokeDasharray="5 5" className="animate-[dash_1.1s_linear_infinite]"/>
                <rect x="352" y="195" width="55" height="20" rx="5" fill="#09202b" stroke="#2d9fbe"/>
                <text x="379" y="209" textAnchor="middle" fill="#9cecff" fontSize="9" fontFamily="monospace">E1 → B2</text>

                {/* Input base resistor */}
                <g onClick={() => setSelected('VIN')} style={{ cursor: 'pointer' }}>
                  <path d="M170 160 L208 160 L222 147" stroke="#e9c27d" strokeWidth="5" fill="none"/>
                  <rect x="204" y="132" width="55" height="20" rx="9" fill="url(#db-res)" stroke="#f4d7a7" strokeWidth="1.2" transform="rotate(-15 231 142)"/>
                  <path d="M217 136 L220 151 M228 133 L231 148 M239 130 L242 145" stroke="#713c22" strokeWidth="3"/>
                  <text x="214" y="119" fill="#f8ddb1" fontSize="10" fontFamily="monospace">RB 100k</text>
                </g>

                {/* Load resistor */}
                <g onClick={() => setSelected('R1')} style={{ cursor: 'pointer' }}>
                  <path d="M470 249 L470 275 L470 291" stroke="#e9c27d" strokeWidth="5" fill="none"/>
                  <rect x="451" y="280" width="38" height="66" rx="12" fill="url(#db-res)" stroke="#f4d7a7" strokeWidth="1.5"/>
                  <path d="M453 294 L487 294 M453 306 L487 306 M453 318 L487 318 M453 330 L487 330" stroke="#71411f" strokeWidth="4"/>
                  <text x="495" y="315" fill="#ffe0ad" fontSize="11" fontFamily="monospace">330Ω</text>
                </g>

                {/* LED */}
                <g onClick={() => setSelected('LED')} style={{ cursor: 'pointer' }}>
                  <path d="M470 346 L470 360 L470 371" stroke="#e5e7eb" strokeWidth="4"/>
                  <circle cx="470" cy="375" r="13" fill={saturated || outputMa > .02 ? 'url(#db-led)' : '#4b2632'} stroke={selected === 'LED' ? '#fbbf24' : '#fda4af'} strokeWidth="2"/>
                  <path d="M488 364 L501 352 M495 372 L508 360" stroke="#fda4af" strokeWidth="2.5" strokeLinecap="round" opacity={ledPower}/>
                  <path d="M458 387 L482 387" stroke="#cbd5e1" strokeWidth="3"/>
                  <text x="496" y="392" fill="#fda4af" fontSize="11" fontFamily="monospace">LED</text>
                  {outputMa > .02 && <circle cx="470" cy="375" r={20 + ledPower * 15} fill="#fb7185" opacity={ledPower * .22} filter="url(#db-shadow)"/>}
                </g>

                {/* Terminal labels */}
                <g fontFamily="monospace" fontSize="11" fontWeight="bold">
                  <text x="260" y="260" fill="#86efac">E1</text><text x="289" y="265" fill="#93c5fd">B1</text><text x="356" y="255" fill="#fca5a5">C1</text>
                  <text x="426" y="258" fill="#86efac">E2</text><text x="461" y="264" fill="#93c5fd">B2</text><text x="520" y="252" fill="#fca5a5">C2</text>
                </g>
                <g transform="translate(560 180)">
                  <rect width="104" height="50" rx="8" fill="#0c1720" stroke="#55707d"/>
                  <text x="52" y="18" textAnchor="middle" fill="#8ea6b5" fontSize="9" fontFamily="monospace">OUTPUT</text>
                  <text x="52" y="37" textAnchor="middle" fill="#67e8f9" fontSize="15" fontWeight="bold" fontFamily="monospace">{outputMa.toFixed(2)} mA</text>
                </g>
              </svg>
            </div>
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
            <span>PCB / FR-4 · COPPER 35 µm · TO-92</span><span className="text-slate-500">X {rotation.x.toFixed(0)}° · Y {rotation.y.toFixed(0)}°</span>
          </div>
        </div>

        <aside className="flex flex-col gap-4 border-t border-white/10 bg-[#141f28] p-4 xl:border-l xl:border-t-0">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">LIVE TELEMETRY</div>
            <Activity size={15} className="text-cyan-300" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-[#0c151c] p-3"><div className="text-[9px] text-slate-500">I IN</div><div className="mt-1 font-mono text-xl text-sky-300">{inputUa.toFixed(2)}<small className="ml-1 text-xs">µA</small></div></div>
            <div className="rounded-xl border border-white/10 bg-[#0c151c] p-3"><div className="text-[9px] text-slate-500">I OUT</div><div className="mt-1 font-mono text-xl text-emerald-300">{outputMa.toFixed(2)}<small className="ml-1 text-xs">mA</small></div></div>
            <div className="rounded-xl border border-white/10 bg-[#0c151c] p-3"><div className="text-[9px] text-slate-500">V BE TOTAL</div><div className="mt-1 font-mono text-lg text-amber-300">{emitter2.toFixed(2)}<small className="ml-1 text-xs">V</small></div></div>
            <div className="rounded-xl border border-white/10 bg-[#0c151c] p-3"><div className="text-[9px] text-slate-500">V LED</div><div className="mt-1 font-mono text-lg text-rose-300">2.00<small className="ml-1 text-xs">V</small></div></div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0c151c] p-3">
            <div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-slate-200">β Q1</span><span className="font-mono text-amber-300">{beta1}</span></div>
            <input aria-label="Gain beta Q1" type="range" min="50" max="250" step="5" value={beta1} onChange={e => setBeta1(Number(e.target.value))} className="w-full accent-amber-400"/>
            <div className="mb-2 mt-3 flex items-center justify-between text-xs"><span className="font-semibold text-slate-200">β Q2</span><span className="font-mono text-amber-300">{beta2}</span></div>
            <input aria-label="Gain beta Q2" type="range" min="50" max="250" step="5" value={beta2} onChange={e => setBeta2(Number(e.target.value))} className="w-full accent-amber-400"/>
            <div className="mt-3 flex items-center justify-between text-xs"><span className="font-semibold text-slate-200">Courant de base</span><span className="font-mono text-sky-300">{inputUa.toFixed(2)} µA</span></div>
            <input aria-label="Base input current" type="range" min="0.01" max="0.8" step="0.01" value={inputUa} onChange={e => setInputUa(Number(e.target.value))} className="mt-2 w-full accent-sky-400"/>
          </div>

          <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] p-3">
            <div className="text-[9px] font-bold uppercase tracking-[.18em] text-cyan-300">CURRENT GAIN</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">{betaTotal.toLocaleString('fr-FR')}</div>
            <div className="text-[10px] text-slate-400">β total = β₁ × β₂ + β₁ + β₂</div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300 transition-all" style={{ width: `${Math.min(100, outputMa / loadLimitMa * 100)}%` }}/></div>
            <div className={`mt-2 text-[10px] font-semibold ${saturated ? 'text-amber-300' : 'text-emerald-300'}`}>{saturated ? 'CHARGE LIMITÉE PAR R1 / SATURATION' : 'RÉGIME ACTIF · AMPLIFICATION'}</div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0c151c] p-3">
            <div className="text-[9px] font-bold uppercase tracking-[.18em] text-slate-500">INSPECTOR</div>
            <div className="mt-1 text-sm font-bold text-white">{partInfo[selected].title}</div>
            <div className="mt-1 text-[11px] leading-relaxed text-slate-400">{partInfo[selected].fr}</div>
            <div className="mt-2 inline-flex rounded-md bg-white/5 px-2 py-1 font-mono text-[10px] text-cyan-200">{partInfo[selected].value}</div>
          </div>
          <div className="mt-auto flex items-center gap-2 text-[10px] leading-relaxed text-slate-500"><Battery size={14}/> 9 V DC <span className="text-slate-700">·</span><Zap size={13}/> {tr(lang, 'Courant conventionnel', 'التيار الاصطلاحي', 'Conventional current')}</div>
        </aside>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0c151c] px-4 py-3 text-[10px] text-slate-500">
        <span>{tr(lang, 'Sélectionnez Q1, Q2, R1 ou LED dans la scène pour inspecter le composant.', 'اختر Q1 أو Q2 أو R1 أو LED لفحص المكوّن.', 'Select Q1, Q2, R1 or LED in the scene to inspect the component.')}</span>
        <span className="font-mono tracking-wider">BLENDER-INSPIRED / REAL-TIME DC MODEL</span>
      </div>
      <style>{`@keyframes dash { to { stroke-dashoffset: -34; } }`}</style>
    </section>
  );
};
