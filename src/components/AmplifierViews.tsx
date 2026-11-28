import React, { useEffect, useMemo, useState } from 'react';
import { Lang, tr } from '../types';
import { SimParams } from '../utils/physics';
import { AmpResult, ampParamsFromSim, computeAmplifier } from '../utils/amplifier';
import { PcbShell, usePcbTilt } from './PcbShell';
import { TransistorTO92 } from './InteractiveBoard3D';

interface ViewProps {
  params: SimParams;
  lang: Lang;
}

function useAmp(params: SimParams): AmpResult {
  return useMemo(
    () => computeAmplifier(ampParamsFromSim(params)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.exampleId, params.ampIcUA, params.ampVinMV, params.ampRe, params.ampRf]
  );
}

/** Phase 0..1 qui avance en continu, figée si l'utilisateur préfère moins d'animations. */
function usePhase(periodMs = 4000): number {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      setPhase(((t - t0) % periodMs) / periodMs);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [periodMs]);
  return phase;
}

function fmtV(v: number): string {
  const a = Math.abs(v);
  return a < 1 ? `${(v * 1000).toFixed(a < 0.01 ? 1 : 0)} mV` : `${v.toFixed(2)} V`;
}

function fmtR(ohms: number): string {
  if (ohms >= 1000) return `${(ohms / 1000).toFixed(ohms % 1000 === 0 ? 0 : 1)} kΩ`;
  return `${ohms.toFixed(0)} Ω`;
}

function wavePath(samples: number[], x0: number, width: number, cy: number, scale: number, phase: number, cycles = 2): string {
  const n = samples.length;
  const pts: string[] = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * cycles + phase; // position dans le motif périodique
    const idx = Math.floor((u % 1) * n) % n;
    const x = x0 + (i / steps) * width;
    const y = cy - samples[idx] * scale;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

// ---------------------------------------------------------------------------------------------
// Oscilloscope double trace : V_in (mV) et V_out (V) sur deux échelles différentes
// ---------------------------------------------------------------------------------------------
export const AmplifierScope: React.FC<ViewProps> = ({ params, lang }) => {
  const amp = useAmp(params);
  const phase = usePhase(5000);
  const vinMax = Math.max(0.001, Math.max(...amp.vin.map(Math.abs)) * 1.25);
  const head = Math.max(amp.headroomUp, amp.headroomDown, amp.voutPeakV) * 1.15;
  const w = 560;
  const x0 = 46;
  const plotW = w - x0 - 12;
  const cy1 = 62;
  const cy2 = 190;
  const h1 = 44;
  const h2 = 74;
  const inverted = amp.avSmallSignal < 0;
  const gainTxt = `${inverted ? '−' : '+'}${Math.abs(amp.avMeasured).toFixed(1)}`;

  return (
    <div className="schematic-grid rounded-xl border border-stone-200 dark:border-stone-800 p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-stone-500 dark:text-stone-400">
        <span>{tr(lang, 'OSCILLOSCOPE · ENTRÉE ET SORTIE', 'راسم الإشارة · الدخل والخرج', 'SCOPE · INPUT AND OUTPUT')}</span>
        <span className="text-sky-600 dark:text-sky-400">
          CH1 {fmtV(vinMax / 1.25)}/{tr(lang, 'crête', 'قمة', 'peak')} · CH2 {fmtV(head / 1.15)}
        </span>
      </div>

      <svg viewBox={`0 0 ${w} 270`} className="w-full h-auto" direction="ltr" role="img"
        aria-label={tr(lang, 'Signal d’entrée et signal de sortie amplifié', 'إشارة الدخل وإشارة الخرج المكبَّرة', 'Input signal and amplified output signal')}>
        {/* Grille */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <line key={`gx${i}`} x1={x0 + (plotW / 8) * i} y1="8" x2={x0 + (plotW / 8) * i} y2="262" stroke="currentColor" opacity="0.08" />
        ))}
        {/* CH1 */}
        <line x1={x0} y1={cy1} x2={x0 + plotW} y2={cy1} stroke="currentColor" opacity="0.2" />
        <text x="4" y={cy1 - 28} fontSize="10" fill="#38bdf8">CH1 V_in (AC)</text>
        <text x="4" y={cy1 - 16} fontSize="9" fill="currentColor" opacity="0.6">{fmtV(vinMax / 1.25)}</text>
        <path d={wavePath(amp.vin, x0, plotW, cy1, h1 / vinMax, phase)} fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeLinejoin="round" />

        {/* CH2 */}
        <line x1={x0} y1={cy2} x2={x0 + plotW} y2={cy2} stroke="currentColor" opacity="0.2" />
        {/* Rails */}
        <line x1={x0} y1={cy2 - (amp.headroomUp * h2) / head} x2={x0 + plotW} y2={cy2 - (amp.headroomUp * h2) / head} stroke="#ef4444" strokeDasharray="5 4" opacity="0.65" />
        <line x1={x0} y1={cy2 + (amp.headroomDown * h2) / head} x2={x0 + plotW} y2={cy2 + (amp.headroomDown * h2) / head} stroke="#ef4444" strokeDasharray="5 4" opacity="0.65" />
        <text x={x0 + plotW - 2} y={cy2 - (amp.headroomUp * h2) / head - 3} fontSize="9" textAnchor="end" fill="#ef4444">
          {tr(lang, 'rail haut', 'حدّ التغذية العلوي', 'upper rail')}
        </text>
        <text x={x0 + plotW - 2} y={cy2 + (amp.headroomDown * h2) / head + 11} fontSize="9" textAnchor="end" fill="#ef4444">
          {tr(lang, 'rail bas / saturation', 'الحدّ السفلي / التشبّع', 'lower rail / saturation')}
        </text>
        <text x="4" y={cy2 - 28} fontSize="10" fill={amp.clipped ? '#ef4444' : '#f59e0b'}>CH2 V_out (AC)</text>
        <text x="4" y={cy2 - 16} fontSize="9" fill="currentColor" opacity="0.6">{fmtV(head / 1.15)}</text>
        <path d={wavePath(amp.vout, x0, plotW, cy2, h2 / head, phase)} fill="none" stroke={amp.clipped ? '#ef4444' : '#f59e0b'} strokeWidth="2.6" strokeLinejoin="round" />
      </svg>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg bg-stone-100 dark:bg-stone-900 p-2">
          <div className="text-stone-500">A_v</div>
          <div className="font-mono-num text-base font-semibold text-amber-700 dark:text-amber-400">{gainTxt}</div>
          <div className="text-stone-500">{amp.gainDb.toFixed(1)} dB</div>
        </div>
        <div className="rounded-lg bg-stone-100 dark:bg-stone-900 p-2">
          <div className="text-stone-500">{tr(lang, 'Sortie crête', 'قمة الخرج', 'Output peak')}</div>
          <div className="font-mono-num text-base font-semibold">{fmtV(amp.voutPeakV)}</div>
          <div className="text-stone-500">{inverted ? tr(lang, 'inversée (180°)', 'معكوسة (١٨٠°)', 'inverted (180°)') : tr(lang, 'en phase', 'بنفس الطور', 'in phase')}</div>
        </div>
        <div className="rounded-lg bg-stone-100 dark:bg-stone-900 p-2">
          <div className="text-stone-500">{tr(lang, 'Distorsion', 'التشوّه', 'Distortion')}</div>
          <div className={`font-mono-num text-base font-semibold ${amp.thdPercent > 5 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{amp.thdPercent.toFixed(1)} %</div>
          <div className="text-stone-500">{tr(lang, 'harmoniques 2 à 9', 'التوافقيات ٢ إلى ٩', 'harmonics 2 to 9')}</div>
        </div>
        <div className="rounded-lg bg-stone-100 dark:bg-stone-900 p-2">
          <div className="text-stone-500">{tr(lang, 'Entrée max avant écrêtage', 'أقصى دخل قبل القصّ', 'Max input before clipping')}</div>
          <div className="font-mono-num text-base font-semibold">{fmtV(amp.maxCleanVinV)}</div>
          <div className="text-stone-500">{amp.clipped ? tr(lang, 'écrêtage !', 'قصّ!', 'clipping!') : tr(lang, 'marge OK', 'الهامش كافٍ', 'headroom OK')}</div>
        </div>
      </div>
      <GainChain amp={amp} lang={lang} />
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// Platine : schéma posé sur un PCB, avec formes d'onde vivantes à l'entrée et à la sortie
// ---------------------------------------------------------------------------------------------
const Res: React.FC<{ x: number; y: number; label: string; value: string; horizontal?: boolean }> = ({ x, y, label, value, horizontal }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={horizontal ? -22 : -7} y={horizontal ? -7 : -22} width={horizontal ? 44 : 14} height={horizontal ? 14 : 44} rx="3" fill="#e7cfa0" stroke="#92704a" strokeWidth="1.5" />
    <text x={horizontal ? 0 : 14} y={horizontal ? -11 : -4} textAnchor={horizontal ? 'middle' : 'start'} fontSize="10" fill="#fef3c7" fontWeight="600">{label}</text>
    <text x={horizontal ? 0 : 14} y={horizontal ? 21 : 9} textAnchor={horizontal ? 'middle' : 'start'} fontSize="9.5" fill="#d1fae5">{value}</text>
  </g>
);

const TRACE = '#6fd7a6';
const OUT_TRACE = '#f59e0b';
const CURRENT = '#fde047';
const SIGNAL_IN = '#7dd3fc';
const W = { stroke: TRACE, strokeWidth: 4, opacity: 0.85, fill: 'none', strokeLinejoin: 'round' as const };
const WO = { ...W, stroke: OUT_TRACE };
const Dot: React.FC<{ x: number; y: number }> = ({ x, y }) => <circle cx={x} cy={y} r="4" fill={TRACE} stroke="#064e3b" strokeWidth="1" />;
const noop = () => undefined;

/** Pointillés animés dans le sens du courant (du + vers 0 V). Figés si l'utilisateur préfère moins d'animations. */
const FLOW_CSS = `
@keyframes ampflow { to { stroke-dashoffset: -24; } }
.ampflow { stroke-dasharray: 4 8; stroke-linecap: round; fill: none; animation: ampflow var(--d, 1.5s) linear infinite; }
.ampflow-sparse { stroke-dasharray: 2 18; }
@media (prefers-reduced-motion: reduce) { .ampflow { animation: none; } }
`;

const Flow: React.FC<{ pts: string; dur: number; color?: string; sparse?: boolean; width?: number }> = ({ pts, dur, color = CURRENT, sparse, width = 3 }) => (
  <polyline
    points={pts}
    className={`ampflow${sparse ? ' ampflow-sparse' : ''}`}
    stroke={color}
    strokeWidth={width}
    opacity="0.95"
    style={{ ['--d' as string]: `${dur}s` } as React.CSSProperties}
  />
);

/** Petit triangle indiquant le sens (visible même sans animation). */
const Arr: React.FC<{ x: number; y: number; d: 'up' | 'down' | 'left' | 'right'; color?: string }> = ({ x, y, d, color = CURRENT }) => {
  const pts = {
    down: `${x - 5},${y - 4} ${x + 5},${y - 4} ${x},${y + 5}`,
    up: `${x - 5},${y + 4} ${x + 5},${y + 4} ${x},${y - 5}`,
    right: `${x - 4},${y - 5} ${x - 4},${y + 5} ${x + 5},${y}`,
    left: `${x + 4},${y - 5} ${x + 4},${y + 5} ${x - 5},${y}`,
  }[d];
  return <polygon points={pts} fill={color} stroke="#422006" strokeWidth="0.8" />;
};

/** Flèche de tension : de 0 V (masse) vers le nœud mesuré, pointe vers le potentiel le plus haut. */
const VoltArrow: React.FC<{ x: number; y1: number; y2: number; label: string; color: string; labelAnchor?: 'start' | 'end' }> = ({ x, y1, y2, label, color, labelAnchor = 'start' }) => (
  <g>
    <line x1={x} y1={y1} x2={x} y2={y2 + 6} stroke={color} strokeWidth="2" strokeDasharray="4 3" />
    <polygon points={`${x - 5},${y2 + 8} ${x + 5},${y2 + 8} ${x},${y2 - 2}`} fill={color} />
    <text x={x + (labelAnchor === 'start' ? 8 : -8)} y={y2 + 12} textAnchor={labelAnchor} fontSize="10" fontWeight="700" fill={color}>{label}</text>
  </g>
);

// ---------------------------------------------------------------------------------------------
// Bandeau cause → effet : ce qui se passe quand V_in monte (valeurs réelles du simulateur)
// ---------------------------------------------------------------------------------------------
const GainChain: React.FC<{ amp: AmpResult; lang: Lang }> = ({ amp, lang }) => {
  const preamp = amp.mode === 'preamp';
  const idx = amp.vin.indexOf(Math.max(...amp.vin));
  const vin = amp.vin[idx];
  const vout = amp.vout[idx];
  const sg = (v: number, t: string) => `${v >= 0 ? '+' : '−'}${t}`;
  const dIc = !preamp ? -vout / amp.rcOhm : 0;
  const av = Math.abs(amp.avMeasured);
  type Step = { title: string; value: string; note: string; color: string; dir?: '↑' | '↓' };
  const steps: Step[] = preamp
    ? [
        { title: 'V_in', value: sg(vin, fmtV(Math.abs(vin))), note: tr(lang, 'le signal monte', 'الإشارة ترتفع', 'signal goes up'), color: 'text-sky-700 dark:text-sky-300', dir: '↑' },
        { title: 'Q1 + Q2', value: tr(lang, 'gain énorme', 'كسب ضخم', 'huge gain'), note: tr(lang, 'seuls, ils amplifieraient ≈ 5000 fois', 'وحدهما يكبّران ≈ ٥٠٠٠ مرة', 'alone they would amplify ≈ 5000×'), color: 'text-stone-700 dark:text-stone-200' },
        { title: 'R_F / R_E', value: `1 + ${fmtR(amp.rfOhm)} / ${fmtR(amp.reOhm)}`, note: tr(lang, 'ramène une part de la sortie sur Q1 : elle freine et fixe le gain', 'تعيد جزءاً من الخرج إلى Q1: تكبح وتثبّت الكسب', 'feeds part of the output back to Q1: it brakes and fixes the gain'), color: 'text-violet-700 dark:text-violet-300' },
        { title: 'V_out', value: sg(vout, fmtV(Math.abs(vout))), note: tr(lang, 'en phase avec l’entrée', 'بنفس طور الدخل', 'in phase with the input'), color: 'text-amber-700 dark:text-amber-300', dir: vout >= 0 ? '↑' : '↓' },
      ]
    : [
        { title: 'V_in', value: sg(vin, fmtV(Math.abs(vin))), note: tr(lang, 'le signal monte', 'الإشارة ترتفع', 'signal goes up'), color: 'text-sky-700 dark:text-sky-300', dir: '↑' },
        { title: 'I_C', value: sg(dIc, `${(Math.abs(dIc) * 1e6).toFixed(0)} µA`), note: tr(lang, 'le courant collecteur monte', 'يرتفع تيار المجمّع', 'collector current rises'), color: 'text-yellow-700 dark:text-yellow-300', dir: dIc >= 0 ? '↑' : '↓' },
        { title: tr(lang, 'Chute dans R_C', 'هبوط الجهد في R_C', 'Drop across R_C'), value: sg(-vout, fmtV(Math.abs(vout))), note: tr(lang, 'plus de tension « perdue » dans R_C', 'جهد أكبر «يضيع» في R_C', 'more voltage “lost” in R_C'), color: 'text-stone-700 dark:text-stone-200', dir: '↑' },
        { title: 'V_out', value: sg(vout, fmtV(Math.abs(vout))), note: tr(lang, 'V_CC − chute : la sortie descend', 'V_CC − الهبوط: الخرج ينخفض', 'V_CC − drop: the output goes down'), color: 'text-amber-700 dark:text-amber-300', dir: vout >= 0 ? '↑' : '↓' },
      ];
  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/60 p-3 flex flex-col gap-2" dir="ltr">
      <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
        {tr(lang, 'Que se passe-t-il quand V_in monte ?', 'ماذا يحدث عندما يرتفع V_in؟', 'What happens when V_in goes up?')}
      </div>
      <div className="flex flex-wrap items-stretch gap-1.5">
        {steps.map((st, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="self-center text-stone-400 text-lg">→</span>}
            <div className="flex-1 min-w-[96px] rounded-lg bg-stone-100 dark:bg-stone-800/70 p-2">
              <div className="text-[11px] text-stone-500">{st.title}</div>
              <div className={`font-mono-num text-sm font-semibold ${st.color}`}>
                {st.value} {st.dir ?? ''}
              </div>
              <div className="text-[11px] leading-snug text-stone-600 dark:text-stone-400">{st.note}</div>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="text-xs text-stone-700 dark:text-stone-300">
        {preamp
          ? tr(lang, `Gain ≈ 1 + R_F / R_E = ${(1 + amp.rfOhm / amp.reOhm).toFixed(0)} (simulé : ${av.toFixed(1)}). Sortie en phase.`, `الكسب ≈ 1 + R_F / R_E = ${(1 + amp.rfOhm / amp.reOhm).toFixed(0)} (المحاكاة: ${av.toFixed(1)}). الخرج بنفس الطور.`, `Gain ≈ 1 + R_F / R_E = ${(1 + amp.rfOhm / amp.reOhm).toFixed(0)} (simulated: ${av.toFixed(1)}). Output in phase.`)
          : tr(lang, `Gain = ${fmtV(Math.abs(vout))} ÷ ${fmtV(Math.abs(vin))} ≈ ${av.toFixed(1)}. Le signe − veut dire « sortie inversée » : l’entrée monte, la sortie descend.`, `الكسب = ${fmtV(Math.abs(vout))} ÷ ${fmtV(Math.abs(vin))} ≈ ${av.toFixed(1)}. إشارة − تعني «خرج معكوس»: يرتفع الدخل فينخفض الخرج.`, `Gain = ${fmtV(Math.abs(vout))} ÷ ${fmtV(Math.abs(vin))} ≈ ${av.toFixed(1)}. The minus sign means “inverted output”: input up, output down.`)}
      </div>
    </div>
  );
};

export const AmplifierBoard: React.FC<ViewProps> = ({ params, lang }) => {
  const amp = useAmp(params);
  const tilt = usePcbTilt({ rx: 10, rz: 0 }, { rxMin: 4, rxMax: 34, rzMax: 18 });
  const phase = usePhase(3500);
  const preamp = amp.mode === 'preamp';
  const inverted = amp.avSmallSignal < 0;
  const vinMax = Math.max(1e-6, Math.max(...amp.vin.map(Math.abs)));
  const voutMax = Math.max(1e-6, Math.max(...amp.vout.map(Math.abs)));
  const vinPeak = Math.max(...amp.vin);
  const hasRe = amp.reOhm > 0;
  const vrc = amp.icA * amp.rcOhm;
  // Plus le courant est fort, plus les pointillés défilent vite.
  const dur = Math.max(0.35, Math.min(2.4, 3 / (1 + amp.icA * 1000 * 4)));

  // Géométrie du boîtier TO-92 (voir TransistorTO92) : pattes E, B, C à cx−26, cx, cx+26 ; pastilles à topY+74.
  const TOP = 130;
  const PAD = TOP + 74;
  const q1x = preamp ? 150 : 290;
  const q2x = 380;
  const gnd = preamp ? 300 : 272;
  const reCy = preamp ? 272 : 250;
  const vbH = preamp ? 322 : 300;
  const eX = q1x - 26;
  const cX = q1x + 26;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
        <span className="px-2 py-1 rounded-md bg-stone-900 text-amber-300">
          A_v {inverted ? '−' : '+'}{Math.abs(amp.avMeasured).toFixed(1)} · {amp.gainDb.toFixed(1)} dB
        </span>
        <span className="px-2 py-1 rounded-md bg-stone-900 text-sky-300">V_in {fmtV(vinPeak)}</span>
        <span className={`px-2 py-1 rounded-md bg-stone-900 ${amp.clipped ? 'text-rose-300' : 'text-emerald-300'}`}>V_out {fmtV(amp.voutPeakV)}</span>
      </div>
      <div
        {...tilt.handlers}
        style={{ perspective: '900px', touchAction: 'pan-y' }}
        className="w-full flex justify-center select-none cursor-grab active:cursor-grabbing"
        title={tr(lang, 'Glisser pour incliner · double-clic pour réinitialiser', 'اسحب للإمالة · نقرتان لإعادة الضبط', 'Drag to tilt · double-click to reset')}
      >
        <PcbShell rx={tilt.rot.rx} rz={tilt.rot.rz} transitionMs={tilt.dragging ? 0 : 250} radius={14} className="w-full max-w-[600px]">
          <div className="p-3">
            <svg viewBox={`0 0 560 ${vbH}`} className="w-full h-auto" direction="ltr">
              <style>{FLOW_CSS}</style>
              {/* Rails */}
              <line x1="24" y1="34" x2="540" y2="34" stroke="#d4af37" strokeWidth="5" opacity="0.85" />
              <text x="28" y="26" fontSize="11" fill="#fde68a" fontWeight="700">+{amp.vcc} V</text>
              <line x1="24" y1={gnd} x2="540" y2={gnd} stroke={TRACE} strokeWidth="5" opacity="0.7" />
              <text x="28" y={gnd - 8} fontSize="11" fill="#d1fae5" fontWeight="700">0 V</text>

              {!preamp && (
                <g>
                  {/* Câblage */}
                  <polyline points={`${cX},${PAD} 352,${PAD} 352,112`} {...W} />
                  <line x1="352" y1="34" x2="352" y2="68" {...W} />
                  <Res x={352} y={90} label="R_C" value={fmtR(amp.rcOhm)} />
                  <polyline points="352,150 398,150" {...WO} />
                  <rect x="398" y="137" width="7" height="26" fill="#f59e0b" opacity="0.9" />
                  <rect x="410" y="137" width="7" height="26" fill="#f59e0b" opacity="0.9" />
                  <text x="408" y="132" textAnchor="middle" fontSize="9" fill="#fde68a">C</text>
                  <polyline points="417,150 462,150" {...WO} />
                  <Dot x={352} y={150} />
                  <line x1={eX} y1={PAD} x2={eX} y2={hasRe ? reCy - 22 : gnd} {...W} />
                  {hasRe && (
                    <g>
                      <Res x={eX} y={reCy} label="R_E" value={fmtR(amp.reOhm)} />
                      <line x1={eX} y1={reCy + 22} x2={eX} y2={gnd} {...W} />
                    </g>
                  )}
                  <polyline points={`${q1x},${PAD} ${q1x},222 112,222`} {...W} />
                  <rect x="150" y="209" width="7" height="26" fill="#38bdf8" opacity="0.9" />
                  <rect x="162" y="209" width="7" height="26" fill="#38bdf8" opacity="0.9" />
                  <text x="159" y="204" textAnchor="middle" fontSize="9" fill="#bae6fd">C</text>

                  {/* Sens du courant : du + vers 0 V */}
                  <Flow pts="352,36 352,66" dur={dur} />
                  <Flow pts={`352,114 352,${PAD} ${cX},${PAD}`} dur={dur} />
                  <Flow pts={`${eX},${PAD} ${eX},${hasRe ? reCy - 24 : gnd - 2}`} dur={dur} />
                  {hasRe && <Flow pts={`${eX},${reCy + 24} ${eX},${gnd - 2}`} dur={dur} />}
                  <Flow pts={`112,222 ${q1x},222 ${q1x},${PAD}`} dur={dur * 2.5} color={SIGNAL_IN} sparse />
                  <Flow pts="352,150 462,150" dur={dur * 1.4} color="#fb923c" />
                  <Arr x={352} y={52} d="down" />
                  <Arr x={352} y={182} d="down" />
                  <Arr x={eX} y={PAD + 28} d="down" />
                  <Arr x={128} y={222} d="right" color={SIGNAL_IN} />
                  <Arr x={436} y={150} d="right" color="#fb923c" />
                  <text x="360" y="56" fontSize="10" fill={CURRENT} fontWeight="700">I_C = {(amp.icA * 1e6).toFixed(0)} µA</text>
                  {/* Chute de tension dans R_C : + côté alimentation, − côté collecteur */}
                  <text x="338" y="76" textAnchor="end" fontSize="11" fill="#fde68a" fontWeight="700">+</text>
                  <text x="338" y="116" textAnchor="end" fontSize="13" fill="#fde68a" fontWeight="700">−</text>
                  <text x="338" y="96" textAnchor="end" fontSize="9.5" fill="#fef3c7">V_RC = {vrc.toFixed(2)} V</text>
                  <text x="360" y="176" fontSize="10" fill="#fde68a">V_C = {amp.vc0.toFixed(2)} V</text>

                  <TransistorTO92 cx={q1x} topY={TOP} label="Q1" sub="BC547" compId="Q1" active onSelect={noop} />
                  {/* Entrée / sortie */}
                  <circle cx="112" cy="222" r="5" fill="#38bdf8" />
                  <path d={wavePath(amp.vin, 14, 56, 222, 18 / vinMax, phase, 1.5)} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinejoin="round" />
                  <VoltArrow x={112} y1={gnd - 8} y2={232} label="V_in" color="#38bdf8" />
                  <circle cx="462" cy="150" r="5" fill="#f59e0b" />
                  <path d={wavePath(amp.vout, 472, 60, 150, 24 / voutMax, phase, 1.5)} fill="none" stroke={amp.clipped ? '#ef4444' : '#f59e0b'} strokeWidth="2.6" strokeLinejoin="round" />
                  <VoltArrow x={462} y1={gnd - 8} y2={160} label="V_out" color="#f59e0b" labelAnchor="end" />
                  <text x="548" y="64" textAnchor="end" fontSize="9.5" fill="#fef3c7">{tr(lang, 'amplitude réelle : ', 'السعة الفعلية: ', 'real amplitude: ')}{fmtV(amp.voutPeakV)}</text>
                </g>
              )}

              {preamp && (
                <g>
                  {/* Câblage */}
                  <line x1={eX} y1={PAD} x2={eX} y2={reCy - 22} {...W} />
                  <Res x={eX} y={reCy} label="R_E" value={fmtR(amp.reOhm)} />
                  <line x1={eX} y1={reCy + 22} x2={eX} y2={gnd} {...W} />
                  <polyline points={`${q1x},${PAD} ${q1x},222 90,222`} {...W} />
                  <polyline points={`${cX},${PAD} ${cX},232 ${q2x},232 ${q2x},${PAD}`} {...W} />
                  <line x1="240" y1="34" x2="240" y2="68" {...W} />
                  <Res x={240} y={90} label="12k" value="" />
                  <line x1="240" y1="112" x2="240" y2="232" {...W} />
                  <Dot x={240} y={232} />
                  <polyline points={`${q2x - 26},${PAD} ${q2x - 26},216 328,216 328,34`} {...W} />
                  <Dot x={328} y={34} />
                  <polyline points={`${q2x + 26},${PAD} ${q2x + 26},${gnd - 44}`} {...WO} />
                  <Res x={q2x + 26} y={gnd - 22} label="10k" value="" />
                  <polyline points={`${q2x + 26},226 430,226`} {...WO} />
                  <rect x="430" y="213" width="7" height="26" fill="#f59e0b" opacity="0.9" />
                  <rect x="442" y="213" width="7" height="26" fill="#f59e0b" opacity="0.9" />
                  <text x="439" y="208" textAnchor="middle" fontSize="9" fill="#fde68a">100n</text>
                  <polyline points="449,226 470,226" {...WO} />
                  <Dot x={q2x + 26} y={226} />
                  <polyline points={`${q2x + 26},244 ${eX},244`} stroke="#a78bfa" strokeWidth="3.5" opacity="0.6" fill="none" />
                  <Dot x={q2x + 26} y={244} />
                  <Dot x={eX} y={244} />
                  <Res x={265} y={244} label="R_F" value={fmtR(amp.rfOhm)} horizontal />
                  <text x="265" y="284" textAnchor="middle" fontSize="9" fill="#ddd6fe">{tr(lang, 'contre-réaction', 'تغذية عكسية', 'feedback')}</text>

                  {/* Sens du courant */}
                  <Flow pts="240,36 240,66" dur={dur} />
                  <Flow pts={`240,114 240,232 ${cX},232 ${cX},${PAD}`} dur={dur} />
                  <Flow pts={`${eX},${PAD} ${eX},${reCy - 24}`} dur={dur} />
                  <Flow pts={`${eX},${reCy + 24} ${eX},${gnd - 2}`} dur={dur} />
                  <Flow pts={`328,36 328,216 ${q2x - 26},216 ${q2x - 26},${PAD}`} dur={dur} />
                  <Flow pts={`${q2x + 26},${PAD} ${q2x + 26},${gnd - 46}`} dur={dur} />
                  <Flow pts={`${q2x + 26},244 ${eX},244`} dur={dur * 1.2} color="#c4b5fd" />
                  <Flow pts={`90,222 ${q1x},222 ${q1x},${PAD}`} dur={dur * 2.5} color={SIGNAL_IN} sparse />
                  <Flow pts={`${q2x + 26},226 470,226`} dur={dur * 1.4} color="#fb923c" />
                  <Arr x={240} y={52} d="down" />
                  <Arr x={240} y={180} d="down" />
                  <Arr x={eX} y={PAD + 22} d="down" />
                  <Arr x={328} y={110} d="down" />
                  <Arr x={q2x + 26} y={PAD + 18} d="down" />
                  <Arr x={200} y={244} d="left" color="#c4b5fd" />
                  <Arr x={112} y={222} d="right" color={SIGNAL_IN} />
                  <Arr x={458} y={226} d="right" color="#fb923c" />

                  <TransistorTO92 cx={q1x} topY={TOP} label="Q1" sub="BC547" compId="Q1" active onSelect={noop} />
                  <TransistorTO92 cx={q2x} topY={TOP} label="Q2" sub="BC557" compId="Q2" active isPnp onSelect={noop} />
                  {/* Entrée / sortie */}
                  <circle cx="90" cy="222" r="5" fill="#38bdf8" />
                  <path d={wavePath(amp.vin, 12, 56, 190, 16 / vinMax, phase, 1.5)} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinejoin="round" />
                  <VoltArrow x={90} y1={gnd - 8} y2={232} label="V_in" color="#38bdf8" labelAnchor="end" />
                  <circle cx="470" cy="226" r="5" fill="#f59e0b" />
                  <path d={wavePath(amp.vout, 478, 60, 262, 22 / voutMax, phase, 1.5)} fill="none" stroke={amp.clipped ? '#ef4444' : '#f59e0b'} strokeWidth="2.6" strokeLinejoin="round" />
                  <VoltArrow x={470} y1={gnd - 8} y2={236} label="V_out" color="#f59e0b" labelAnchor="end" />
                  <text x="548" y="64" textAnchor="end" fontSize="9.5" fill="#fef3c7">{tr(lang, 'amplitude réelle : ', 'السعة الفعلية: ', 'real amplitude: ')}{fmtV(amp.voutPeakV)}</text>
                  <text x="28" y="60" fontSize="9" fill="#d1fae5">{tr(lang, 'polarisation simplifiée', 'تحيّز مبسّط', 'simplified bias')}</text>
                </g>
              )}
            </svg>
          </div>
        </PcbShell>
      </div>
      {/* Légende : comment lire la platine */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-600 dark:text-stone-400" dir="ltr">
        <span><b className="text-yellow-600">▸ ▸ ▸</b> {tr(lang, 'courant, du + vers 0 V (plus vite = plus fort)', 'التيار من + نحو 0V (الأسرع = الأقوى)', 'current, from + to 0 V (faster = stronger)')}</span>
        <span><b className="text-sky-500">▲</b> {tr(lang, 'tension mesurée par rapport à 0 V', 'جهد مقيس بالنسبة إلى 0V', 'voltage measured against 0 V')}</span>
        <span><b className="text-sky-500">━</b> V_in · <b className="text-amber-500">━</b> V_out</span>
      </div>
      <GainChain amp={amp} lang={lang} />
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// Analogie du levier : le rapport des bras est le gain (échelle logarithmique)
// ---------------------------------------------------------------------------------------------
export const AmplifierAnalogy: React.FC<ViewProps & { analogyTitle: string; analogyText: string }> = ({
  params,
  lang,
  analogyTitle,
  analogyText,
}) => {
  const amp = useAmp(params);
  const phase = usePhase(3000);
  const gain = Math.max(1.01, Math.abs(amp.avMeasured));
  const inverted = amp.avSmallSignal < 0;
  // Longueur du bras de sortie en échelle logarithmique : le gain réel est donné en chiffres.
  const arm = 36 + (190 * Math.log10(gain)) / Math.log10(500);
  const inArm = 36;
  const pivotX = inverted ? 150 : 60;
  const theta = 0.18 * Math.sin(2 * Math.PI * phase) * (amp.clipped ? 0.8 : 1);
  const deg = (theta * 180) / Math.PI;
  const left = inverted ? -inArm : 0;
  const right = inverted ? arm : inArm + arm;
  const inPt = inverted ? -inArm : inArm;
  const outPt = right;

  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-4 flex flex-col gap-3 bg-white dark:bg-stone-900/60">
      <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">{analogyTitle}</div>
      <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{analogyText}</p>
      <svg viewBox="0 0 420 190" className="w-full h-auto" direction="ltr" role="img"
        aria-label={tr(lang, 'Levier dont le rapport des bras représente le gain', 'رافعة نسبة ذراعيها تمثل الكسب', 'Lever whose arm ratio represents the gain')}>
        <line x1="10" y1="150" x2="410" y2="150" stroke="currentColor" opacity="0.25" strokeWidth="2" />
        <polygon points={`${pivotX - 14},150 ${pivotX + 14},150 ${pivotX},128`} fill="#78716c" />
        <g transform={`translate(${pivotX} 128) rotate(${inverted ? -deg : -deg})`}>
          <line x1={left} y1="0" x2={right} y2="0" stroke="#a16207" strokeWidth="7" strokeLinecap="round" />
          <circle cx={inPt} cy="0" r="7" fill="#38bdf8" />
          <circle cx={outPt} cy="0" r="9" fill={amp.clipped ? '#ef4444' : '#f59e0b'} />
        </g>
        <text x={pivotX + inPt - 6} y="176" fontSize="11" fill="#0284c7" textAnchor="middle">{tr(lang, 'entrée', 'الدخل', 'input')}</text>
        <text x={pivotX + outPt} y="176" fontSize="11" fill="#b45309" textAnchor="middle">{tr(lang, 'sortie', 'الخرج', 'output')}</text>
        <text x="410" y="20" fontSize="12" textAnchor="end" fill="currentColor" fontWeight="700">
          A_v = {inverted ? '−' : '+'}{Math.abs(amp.avMeasured).toFixed(1)}
        </text>
        <text x="410" y="36" fontSize="9.5" textAnchor="end" fill="currentColor" opacity="0.6">
          {tr(lang, 'longueur des bras en échelle logarithmique', 'طول الذراعين بمقياس لوغاريتمي', 'arm lengths on a logarithmic scale')}
        </text>
        <text x="410" y="52" fontSize="9.5" textAnchor="end" fill="currentColor" opacity="0.6">
          {inverted
            ? tr(lang, 'bascule : l’entrée monte, la sortie descend', 'أرجوحة: يرتفع الدخل فينخفض الخرج', 'see-saw: input up, output down')
            : tr(lang, 'même sens : entrée et sortie montent ensemble', 'بنفس الاتجاه: يرتفعان معاً', 'same direction: both rise together')}
        </text>
      </svg>
    </div>
  );
};
