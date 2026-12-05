import React from 'react';
import { Lang, tr } from '../types';
import { KirchhoffSimParams, KirchhoffSimReadout } from '../utils/kirchhoffPhysics';

interface Props {
  params: KirchhoffSimParams;
  sim: KirchhoffSimReadout;
  lang: Lang;
}

export const KirchhoffSchematicScope: React.FC<Props> = ({ params, sim, lang }) => {
  const top = params.topology;
  const formatOhm = (val: number) => (val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}kΩ` : `${val}Ω`);

  // Build exact KVL & KCL equations text for live verification
  let kvlEqText = '';
  if (top === 'series-2r' || top === 'led-series-kvl' || top === 'internal-resistance') {
    const firstDrop = top === 'internal-resistance' ? sim.uInternal : sim.u1;
    const secondDrop = top === 'internal-resistance' ? sim.uLoad : sim.u2;
    kvlEqText = `+${params.e1.toFixed(2)}V − ${firstDrop.toFixed(2)}V − ${secondDrop.toFixed(2)}V = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else if (top === 'series-3r') {
    kvlEqText = `+${params.e1.toFixed(2)}V − ${sim.u1.toFixed(2)}V − ${sim.u2.toFixed(2)}V − ${sim.u3.toFixed(2)}V = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else if (top === 'dual-sources') {
    const signStr = params.secondSourceOpposing ? `− ${params.e2.toFixed(2)}V` : `+ ${params.e2.toFixed(2)}V`;
    kvlEqText = `+${params.e1.toFixed(2)}V ${signStr} − (${sim.u1.toFixed(2)}V + ${sim.u2.toFixed(2)}V) = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else if (top === 'two-mesh-millman') {
    kvlEqText = `M1: +${params.e1.toFixed(2)} − ${sim.u1.toFixed(2)} − ${sim.u3.toFixed(2)} = ${sim.kvlLoop1ResidualV.toFixed(2)}V  |  M2: +${params.e2.toFixed(2)} − ${sim.u2.toFixed(2)} − ${sim.u3.toFixed(2)} = ${sim.kvlLoop2ResidualV.toFixed(2)}V`;
  } else if (top === 'wheatstone-bridge') {
    kvlEqText = `M_G: +${params.e1.toFixed(2)} − ${sim.u1.toFixed(2)} − ${sim.u2.toFixed(2)} = ${sim.kvlLoop1ResidualV.toFixed(2)}V  |  ΔV_AB = ${(sim.vA - sim.vB).toFixed(2)}V`;
  } else if (top === 'thevenin-equiv') {
    kvlEqText = `E_th (${sim.eTh.toFixed(2)}V) − R_th·I_L (${sim.u3.toFixed(2)}V) − V_L (${sim.uLoad.toFixed(2)}V) = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else if (top === 'norton-equiv') {
    kvlEqText = `E_th = I_N·R_N (${sim.eTh.toFixed(2)}V) − R_N·I_L − V_L (${sim.uLoad.toFixed(2)}V) = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else if (top === 'superposition-2mesh') {
    const mode = params.superpositionMode ?? 'both';
    const e1Eff = mode === 'e2-only' ? 0 : params.e1;
    const e2Eff = mode === 'e1-only' ? 0 : params.e2;
    kvlEqText = `M1: +${e1Eff.toFixed(1)} − ${sim.u1.toFixed(2)} − ${sim.u3.toFixed(2)} = ${sim.kvlLoop1ResidualV.toFixed(2)}V  |  M2: +${e2Eff.toFixed(1)} − ${sim.u2.toFixed(2)} − ${sim.u3.toFixed(2)} = ${sim.kvlLoop2ResidualV.toFixed(2)}V`;
  } else if (top === 'mixed-series-parallel') {
    kvlEqText = `+${params.e1.toFixed(2)}V − U₁ (${sim.u1.toFixed(2)}V) − V_A (${sim.vA.toFixed(2)}V) = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else if (top === 'rc-transient') {
    const isCharge = (params.rcPhase ?? 'charge') === 'charge';
    kvlEqText = isCharge
      ? `+${params.e1.toFixed(2)}V − u_R (${sim.u1.toFixed(2)}V) − u_C (${sim.u2.toFixed(2)}V) = ${sim.kvlLoop1ResidualV.toFixed(2)}V`
      : `0V − u_R (${sim.u1.toFixed(2)}V) − u_C (${sim.u2.toFixed(2)}V) = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  } else {
    kvlEqText = `M1: +${params.e1.toFixed(2)}V − ${sim.u1.toFixed(2)}V − ${sim.vOut.toFixed(2)}V = ${sim.kvlLoop1ResidualV.toFixed(2)}V`;
  }

  let kclEqText = '';
  if (top === 'loaded-divider') {
    kclEqText = `Nœud A : I₁ (${sim.i1MA.toFixed(2)}) = I₂ (${sim.i2MA.toFixed(2)}) + I_L (${sim.iLoadMA.toFixed(2)}) mA`;
  } else if (top === 'thevenin-equiv') {
    kclEqText = `R_th = ${sim.rTh.toFixed(0)} Ω · I_N = ${sim.iNortonMA.toFixed(2)} mA · I_L = ${sim.iLoadMA.toFixed(2)} mA`;
  } else if (top === 'norton-equiv') {
    kclEqText = `Nœud A : I_N (${sim.iNortonMA.toFixed(2)}) = I_RN (${sim.i2MA.toFixed(2)}) + I_L (${sim.iLoadMA.toFixed(2)}) mA`;
  } else if (top === 'parallel-2' || top === 'led-parallel-trap') {
    kclEqText = `Nœud A : I_tot (${sim.iTotalMA.toFixed(2)}) = I₁ (${sim.i1MA.toFixed(2)}) + I₂ (${sim.i2MA.toFixed(2)}) mA`;
  } else if (top === 'parallel-3') {
    kclEqText = `Nœud A : I_tot (${sim.iTotalMA.toFixed(2)}) = ${sim.i1MA.toFixed(1)} + ${sim.i2MA.toFixed(1)} + ${sim.i3MA.toFixed(1)} mA`;
  } else if (top === 'mixed-series-parallel') {
    kclEqText = `Nœud A : I₁ (${sim.i1MA.toFixed(2)}) = I₂ (${sim.i2MA.toFixed(2)}) + I₃ (${sim.i3MA.toFixed(2)}) mA`;
  } else if (top === 'two-mesh-millman' || top === 'superposition-2mesh') {
    kclEqText = `Nœud A : I₁ (${sim.i1MA.toFixed(2)}) + I₂ (${sim.i2MA.toFixed(2)}) = I₃ (${sim.i3MA.toFixed(2)}) mA`;
  } else if (top === 'rc-transient') {
    kclEqText = `t = ${(params.timeRatioTau ?? 1).toFixed(1)}τ (${(sim.rcTimeSec ?? 0).toFixed(2)}s) · i(t) = ${sim.iTotalMA.toFixed(2)} mA`;
  } else {
    kclEqText = `Série : I = ${sim.iTotalMA.toFixed(2)} mA constant dans toute la maille`;
  }

  // Bar data for visual distribution
  const maxV = Math.max(params.e1, params.e2, 5);
  const bars =
    top === 'thevenin-equiv' || top === 'norton-equiv'
      ? [
          { label: 'E_th (vide)', val: sim.eTh, unit: 'V', color: 'bg-emerald-500', pct: Math.min(100, (sim.eTh / maxV) * 100) },
          { label: 'R_th · I_L', val: sim.u3, unit: 'V', color: 'bg-amber-500', pct: Math.min(100, (sim.u3 / maxV) * 100) },
          { label: 'V_L (A–B)', val: sim.uLoad, unit: 'V', color: 'bg-sky-500', pct: Math.min(100, (sim.uLoad / maxV) * 100) },
        ]
      : top === 'rc-transient'
      ? [
          { label: 'u_R(t)', val: Math.abs(sim.u1), unit: 'V', color: 'bg-amber-500', pct: Math.min(100, (Math.abs(sim.u1) / maxV) * 100) },
          { label: 'u_C(t)', val: Math.abs(sim.u2), unit: 'V', color: 'bg-sky-500', pct: Math.min(100, (Math.abs(sim.u2) / maxV) * 100) },
        ]
      : [
          { label: top === 'internal-resistance' ? 'U(r_i)' : 'U₁', val: top === 'internal-resistance' ? sim.uInternal : Math.abs(sim.u1), unit: 'V', color: 'bg-amber-500', pct: Math.min(100, ((top === 'internal-resistance' ? sim.uInternal : Math.abs(sim.u1)) / maxV) * 100) },
          { label: top === 'internal-resistance' ? 'V_bornes' : 'U₂ / V_A', val: top === 'internal-resistance' ? sim.uLoad : Math.abs(sim.u2), unit: 'V', color: 'bg-sky-500', pct: Math.min(100, ((top === 'internal-resistance' ? sim.uLoad : Math.abs(sim.u2)) / maxV) * 100) },
          ...(top === 'series-3r' || top === 'two-mesh-millman' || top === 'superposition-2mesh'
            ? [{ label: 'U₃', val: Math.abs(sim.u3), unit: 'V', color: 'bg-emerald-500', pct: Math.min(100, (Math.abs(sim.u3) / maxV) * 100) }]
            : []),
        ];

  return (
    <div className="flex flex-col gap-3">
      <div className="schematic-grid rounded-xl border border-stone-300 dark:border-stone-700 p-4">
        <div className="flex items-center justify-between text-xs font-mono-num text-stone-600 dark:text-stone-300 mb-2">
          <span>{tr(lang, 'Schéma IEEE & Sens Conventionnels', 'المخطط القياسي واتجاهات الجهد والتيار', 'IEEE Schematic & Loop Orientation')}</span>
          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
            {sim.rEq !== undefined
              ? `R_eq = ${formatOhm(Math.round(sim.rEq))} · V_A = ${sim.vA.toFixed(2)} V`
              : `V_A = ${sim.vA.toFixed(2)} V`}
          </span>
        </div>

        {/* Clean IEEE Schematic SVG */}
        <svg viewBox="0 0 480 215" className="w-full h-auto" direction="ltr">
          <defs>
            <marker id="arrowAmber" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#d97706" />
            </marker>
            <marker id="arrowSky" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#0284c7" />
            </marker>
            <marker id="arrowEmerald" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#059669" />
            </marker>
          </defs>

          {/* Left Source (Voltage E1, Norton I_N, or 0V during RC Discharge / Superposition E2-only) */}
          <line x1="65" y1="35" x2="65" y2="85" stroke="#475569" strokeWidth="2.2" />
          <line x1="65" y1="125" x2="65" y2="180" stroke="#475569" strokeWidth="2.2" />
          {top === 'norton-equiv' && (params.showNortonCurrentSource ?? true) ? (
            <>
              <circle cx="65" cy="105" r="20" fill="#ffffff" stroke="#0284c7" strokeWidth="2.2" />
              <line x1="65" y1="117" x2="65" y2="93" stroke="#0284c7" strokeWidth="2" markerEnd="url(#arrowSky)" />
              <text x="36" y="108" textAnchor="end" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                I_N={sim.iNortonMA.toFixed(1)}mA
              </text>
            </>
          ) : (top === 'rc-transient' && (params.rcPhase ?? 'charge') === 'discharge') ||
            (top === 'superposition-2mesh' && params.superpositionMode === 'e2-only') ? (
            <>
              <line x1="65" y1="85" x2="65" y2="125" stroke="#64748b" strokeWidth="3" strokeDasharray="4 3" />
              <text x="36" y="108" textAnchor="end" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#64748b">
                0.0 V
              </text>
            </>
          ) : (
            <>
              <circle cx="65" cy="105" r="20" fill="#ffffff" stroke="#d97706" strokeWidth="2.2" />
              <text x="65" y="99" textAnchor="middle" fontSize="11" fontWeight="800" fill="#d97706">+</text>
              <text x="65" y="117" textAnchor="middle" fontSize="12" fontWeight="800" fill="#475569">−</text>
              <text x="36" y="108" textAnchor="end" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#b45309">
                {top === 'norton-equiv' ? `E_th=${sim.eTh.toFixed(1)}V` : `E₁=${params.e1.toFixed(1)}V`}
              </text>
            </>
          )}

          {top === 'parallel-2' || top === 'parallel-3' ? (
            /* DEDICATED TRUE PARALLEL IEEE SCHEMATIC */
            <g>
              {/* Top & Bottom Parallel Rails */}
              <line
                x1="65"
                y1="35"
                x2={top === 'parallel-3' ? 405 : 315}
                y2="35"
                stroke="#475569"
                strokeWidth="2.2"
                markerEnd="url(#arrowAmber)"
              />
              <line
                x1="65"
                y1="180"
                x2={top === 'parallel-3' ? 405 : 315}
                y2="180"
                stroke="#475569"
                strokeWidth="2.2"
              />

              {/* Branch 1: R1 */}
              <circle cx="190" cy="35" r="4" fill="#0284c7" />
              <line x1="190" y1="35" x2="190" y2="76" stroke="#475569" strokeWidth="2.2" />
              <rect x="178" y="76" width="24" height="58" rx="2" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
              <text x="208" y="100" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#92400e">
                R₁ {formatOhm(params.r1)}
              </text>
              <text x="208" y="114" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0284c7">
                {sim.i1MA.toFixed(1)}mA
              </text>
              <line x1="190" y1="134" x2="190" y2="180" stroke="#475569" strokeWidth="2.2" />

              {/* Branch 2: R2 */}
              <circle cx="315" cy="35" r="4" fill="#0284c7" />
              <line x1="315" y1="35" x2="315" y2="76" stroke="#475569" strokeWidth="2.2" />
              <rect x="303" y="76" width="24" height="58" rx="2" fill="#f0f9ff" stroke="#0284c7" strokeWidth="2" />
              <text x="333" y="100" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                R₂ {formatOhm(params.r2)}
              </text>
              <text x="333" y="114" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#059669">
                {sim.i2MA.toFixed(1)}mA
              </text>
              <line x1="315" y1="134" x2="315" y2="180" stroke="#475569" strokeWidth="2.2" />

              {/* Branch 3: R3 (optional) */}
              {top === 'parallel-3' && (
                <g>
                  <circle cx="405" cy="35" r="4" fill="#0284c7" />
                  <line x1="405" y1="35" x2="405" y2="76" stroke="#475569" strokeWidth="2.2" />
                  <rect x="393" y="76" width="24" height="58" rx="2" fill="#fff7ed" stroke="#ea580c" strokeWidth="2" />
                  <text x="423" y="100" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#c2410c">
                    R₃ {formatOhm(params.r3)}
                  </text>
                  <text x="423" y="114" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#ea580c">
                    {sim.i3MA.toFixed(1)}mA
                  </text>
                  <line x1="405" y1="134" x2="405" y2="180" stroke="#475569" strokeWidth="2.2" />
                </g>
              )}

              <text x="125" y="23" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#d97706">
                I_tot = {sim.iTotalMA.toFixed(1)} mA
              </text>
              <text x="252" y="23" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#059669">
                U₁ = U₂ = {sim.vA.toFixed(2)} V
              </text>
            </g>
          ) : (
            /* SERIES, DIVIDER, 2-MESH, BRIDGE, THÉVENIN IEEE SCHEMATIC */
            <g>
              {top === 'series-3r' ? (
                <>
                  {/* Top rail with R1 and R2 in series */}
                  <line x1="65" y1="35" x2="95" y2="35" stroke="#475569" strokeWidth="2.2" />
                  <rect x="95" y="25" width="56" height="20" rx="2" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
                  <text x="123" y="38" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#92400e">
                    R₁ {formatOhm(params.r1)}
                  </text>
                  <text x="123" y="17" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="#0284c7">
                    U₁={sim.u1.toFixed(2)}V
                  </text>
                  <line x1="151" y1="35" x2="182" y2="35" stroke="#475569" strokeWidth="2.2" />
                  <rect x="182" y="25" width="56" height="20" rx="2" fill="#f0f9ff" stroke="#0284c7" strokeWidth="2" />
                  <text x="210" y="38" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                    R₂ {formatOhm(params.r2)}
                  </text>
                  <text x="210" y="17" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="#059669">
                    U₂={sim.u2.toFixed(2)}V
                  </text>
                  <line x1="238" y1="35" x2="275" y2="35" stroke="#475569" strokeWidth="2.2" markerEnd="url(#arrowAmber)" />
                </>
              ) : (
                <>
                  {/* Top rail & R1 */}
                  <line x1="65" y1="35" x2="140" y2="35" stroke="#475569" strokeWidth="2.2" />
                  {top === 'norton-equiv' && (params.showNortonCurrentSource ?? true) ? (
                    <line x1="140" y1="35" x2="200" y2="35" stroke="#475569" strokeWidth="2.2" />
                  ) : (
                    <>
                      <rect x="140" y="25" width="60" height="20" rx="2" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
                      <text x="170" y="38" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#92400e">
                        {top === 'internal-resistance'
                          ? `r_i ${params.rInternal}Ω`
                          : top === 'norton-equiv'
                          ? `R_th ${formatOhm(Math.round(sim.rTh))}`
                          : `R₁ ${formatOhm(params.r1)}`}
                      </text>
                      <text x="170" y="17" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0284c7">
                        U₁ = {(top === 'internal-resistance' ? sim.uInternal : top === 'norton-equiv' ? sim.u3 : sim.u1).toFixed(2)}V
                      </text>
                    </>
                  )}
                  {/* Wire from R1 to Junction A */}
                  <line x1="200" y1="35" x2="275" y2="35" stroke="#475569" strokeWidth="2.2" markerEnd="url(#arrowAmber)" />
                </>
              )}

              <circle cx="275" cy="35" r="4.5" fill="#0284c7" />
              <text x="275" y="21" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0284c7">
                {top === 'series-3r' ? `B (${sim.vB.toFixed(2)}V)` : `A (${sim.vA.toFixed(2)}V)`}
              </text>

              {/* Center vertical branch (R2, R3, R_N, or Capacitor C) */}
              {top === 'rc-transient' ? (
                <g>
                  <line x1="275" y1="35" x2="275" y2="96" stroke="#475569" strokeWidth="2.2" />
                  <line x1="255" y1="96" x2="295" y2="96" stroke="#0284c7" strokeWidth="3.2" />
                  <line x1="255" y1="108" x2="295" y2="108" stroke="#0284c7" strokeWidth="3.2" />
                  <line x1="275" y1="108" x2="275" y2="180" stroke="#475569" strokeWidth="2.2" />
                  <text x="247" y="99" textAnchor="end" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                    C={params.capacitanceUF ?? 470}µF
                  </text>
                  <text x="247" y="114" textAnchor="end" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#059669">
                    u_C={sim.u2.toFixed(2)}V
                  </text>

                  {/* Live RC Exponential Curve Plot on Right Half */}
                  {(() => {
                    const isCharge = (params.rcPhase ?? 'charge') === 'charge';
                    const x0 = 325;
                    const y0 = 156;
                    const wPlot = 135;
                    const hPlot = 100;
                    const pts: string[] = [];
                    for (let i = 0; i <= 30; i++) {
                      const ratio = (i / 30) * 5.5;
                      const px = x0 + (ratio / 5.5) * wPlot;
                      const valNorm = isCharge ? 1 - Math.exp(-ratio) : Math.exp(-ratio);
                      const py = y0 - valNorm * hPlot;
                      pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
                    }
                    const curRatio = Math.max(0, Math.min(5.5, params.timeRatioTau ?? 1));
                    const curNorm = isCharge ? 1 - Math.exp(-curRatio) : Math.exp(-curRatio);
                    const dotX = x0 + (curRatio / 5.5) * wPlot;
                    const dotY = y0 - curNorm * hPlot;
                    const tauX = x0 + (1 / 5.5) * wPlot;
                    return (
                      <g>
                        <rect x={x0 - 8} y={y0 - hPlot - 18} width={wPlot + 20} height={hPlot + 38} rx="6" fill="#ffffff" fillOpacity="0.82" stroke="#cbd5e1" strokeWidth="1.2" />
                        <line x1={x0} y1={y0 - hPlot} x2={x0 + wPlot} y2={y0 - hPlot} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1={tauX} y1={y0 - hPlot} x2={tauX} y2={y0} stroke="#10b981" strokeWidth="1" strokeDasharray="2 2" />
                        <line x1={x0} y1={y0} x2={x0 + wPlot} y2={y0} stroke="#475569" strokeWidth="1.5" />
                        <line x1={x0} y1={y0 - hPlot} x2={x0} y2={y0} stroke="#475569" strokeWidth="1.5" />
                        <path d={pts.join(' ')} fill="none" stroke="#0284c7" strokeWidth="2.4" />
                        <circle cx={dotX} cy={dotY} r="4.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.5" />
                        <text x={tauX} y={y0 + 11} textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="700" fill="#059669">1τ</text>
                        <text x={x0 + wPlot - 8} y={y0 + 11} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#475569">5.5τ</text>
                        <text x={x0 + wPlot / 2} y={y0 - hPlot - 5} textAnchor="middle" fontSize="8.2" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                          u_C(t) · {isCharge ? 'Charge' : 'Décharge'}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              ) : (
                <>
                  <line x1="275" y1="35" x2="275" y2="80" stroke="#475569" strokeWidth="2.2" />
                  <rect x="263" y="80" width="24" height="54" rx="2" fill="#f0f9ff" stroke="#0284c7" strokeWidth="2" />
                  <text x="295" y="102" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                    {top === 'two-mesh-millman' || top === 'series-3r' || top === 'superposition-2mesh'
                      ? `R₃ ${formatOhm(params.r3)}`
                      : top === 'norton-equiv' && (params.showNortonCurrentSource ?? true)
                      ? `R_N ${formatOhm(Math.round(sim.rTh))}`
                      : `R₂ ${formatOhm(params.r2)}`}
                  </text>
                  <text x="295" y="115" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#059669">
                    {top === 'two-mesh-millman' || top === 'superposition-2mesh'
                      ? `${sim.i3MA.toFixed(1)}mA`
                      : top === 'mixed-series-parallel'
                      ? `${sim.i2MA.toFixed(1)}mA`
                      : top === 'norton-equiv' && (params.showNortonCurrentSource ?? true)
                      ? `${sim.i2MA.toFixed(1)}mA`
                      : `${(top === 'series-3r' ? sim.u3 : sim.u2).toFixed(2)}V`}
                  </text>
                  <line x1="275" y1="134" x2="275" y2="180" stroke="#475569" strokeWidth="2.2" />
                </>
              )}

              {/* Optional Right Mesh / Load / Second Source */}
              {(top === 'loaded-divider' ||
                top === 'two-mesh-millman' ||
                top === 'superposition-2mesh' ||
                top === 'mixed-series-parallel' ||
                top === 'dual-sources' ||
                top === 'wheatstone-bridge' ||
                top === 'led-parallel-trap' ||
                top === 'thevenin-equiv' ||
                top === 'norton-equiv') && (
                <g>
                  <line x1="275" y1="35" x2="410" y2="35" stroke="#475569" strokeWidth="2.2" />
                  {(top === 'two-mesh-millman' || top === 'superposition-2mesh') && (
                    <>
                      <rect x="315" y="25" width="55" height="20" rx="2" fill="#f0f9ff" stroke="#0284c7" strokeWidth="2" />
                      <text x="342" y="38" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                        R₂ {formatOhm(params.r2)}
                      </text>
                    </>
                  )}
                  <line x1="410" y1="35" x2="410" y2="80" stroke="#475569" strokeWidth="2.2" />
                  {top === 'dual-sources' || top === 'two-mesh-millman' || top === 'superposition-2mesh' ? (
                    top === 'superposition-2mesh' && params.superpositionMode === 'e1-only' ? (
                      <>
                        <line x1="410" y1="80" x2="410" y2="130" stroke="#64748b" strokeWidth="3" strokeDasharray="4 3" />
                        <text x="435" y="108" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#64748b">
                          E₂=0V
                        </text>
                      </>
                    ) : (
                      <>
                        <circle cx="410" cy="105" r="20" fill="#ffffff" stroke="#0284c7" strokeWidth="2.2" />
                        <text x="410" y="99" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0284c7">
                          {top === 'dual-sources' && !params.secondSourceOpposing ? '−' : '+'}
                        </text>
                        <text x="410" y="117" textAnchor="middle" fontSize="12" fontWeight="800" fill="#475569">
                          {top === 'dual-sources' && !params.secondSourceOpposing ? '+' : '−'}
                        </text>
                        <text x="435" y="108" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0369a1">
                          E₂={params.e2.toFixed(1)}V
                        </text>
                      </>
                    )
                  ) : (
                    <>
                      <rect x="398" y="80" width="24" height="54" rx="2" fill="#fff7ed" stroke="#ea580c" strokeWidth="2" />
                      <text x="428" y="104" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#c2410c">
                        {top === 'loaded-divider' || top === 'thevenin-equiv' || top === 'norton-equiv'
                          ? 'R_L'
                          : top === 'mixed-series-parallel'
                          ? `R₃`
                          : top === 'wheatstone-bridge'
                          ? `B (${sim.vB.toFixed(1)}V)`
                          : `R_br`}
                      </text>
                      <text x="428" y="117" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#ea580c">
                        {top === 'loaded-divider' || top === 'thevenin-equiv' || top === 'norton-equiv'
                          ? `${sim.iLoadMA.toFixed(1)}mA`
                          : top === 'mixed-series-parallel'
                          ? `${sim.i3MA.toFixed(1)}mA`
                          : `${sim.i2MA.toFixed(1)}mA`}
                      </text>
                    </>
                  )}
                  <line x1="410" y1="125" x2="410" y2="180" stroke="#475569" strokeWidth="2.2" />
                  <line x1="275" y1="180" x2="410" y2="180" stroke="#475569" strokeWidth="2.2" />

                  {/* Mesh 2 Loop Arrow */}
                  <path
                    d="M 320 148 A 26 26 0 1 1 368 148"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.6"
                    strokeDasharray="3 3"
                    markerEnd="url(#arrowEmerald)"
                  />
                  <text x="344" y="138" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#059669">
                    M2
                  </text>
                </g>
              )}

              {/* Ground Return Rail */}
              <line x1="65" y1="180" x2="275" y2="180" stroke="#475569" strokeWidth="2.2" />

              {/* Mesh 1 Loop Arrow */}
              <path
                d="M 140 135 A 30 30 0 1 1 200 135"
                fill="none"
                stroke="#0284c7"
                strokeWidth="1.6"
                strokeDasharray="3 3"
                markerEnd="url(#arrowSky)"
              />
              <text x="170" y="122" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0284c7">
                M1 ({sim.i1MA.toFixed(1)}mA)
              </text>
            </g>
          )}

          {/* Ground Symbol */}
          <line x1="160" y1="180" x2="160" y2="195" stroke="#475569" strokeWidth="2" />
          <line x1="148" y1="195" x2="172" y2="195" stroke="#475569" strokeWidth="2" />
          <line x1="152" y1="200" x2="168" y2="200" stroke="#475569" strokeWidth="2" />
          <line x1="156" y1="205" x2="164" y2="205" stroke="#475569" strokeWidth="2" />
        </svg>

        {/* Live Equation Proof Box */}
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-mono-num">
          <div className="rounded-lg bg-white/90 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-800 p-2.5">
            <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
              {tr(lang, 'Vérification Maille (KVL)', 'تحقق قانون الحلقات (KVL)', 'KVL Loop Check')}
            </div>
            <div className="text-stone-800 dark:text-stone-200 mt-1 break-words" dir="ltr">
              {kvlEqText}
            </div>
          </div>
          <div className="rounded-lg bg-white/90 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-800 p-2.5">
            <div className="text-[11px] font-bold text-sky-700 dark:text-sky-400">
              {tr(lang, 'Vérification Nœud (KCL)', 'تحقق قانون العقد (KCL)', 'KCL Node Check')}
            </div>
            <div className="text-stone-800 dark:text-stone-200 mt-1 break-words" dir="ltr">
              {kclEqText}
            </div>
          </div>
        </div>
      </div>

      {/* Voltage Drop Distribution Meter */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/70 p-3.5">
        <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2.5">
          {tr(lang, 'Répartition des tensions dans la boucle', 'توزع هبوطات الجهد داخل الحلقة', 'Voltage Drop Distribution Across Loop')}
        </div>
        <div className="flex flex-col gap-2">
          {bars.map((b) => (
            <div key={b.label} className="flex items-center gap-3 text-xs font-mono-num">
              <span className="w-20 text-stone-600 dark:text-stone-400 shrink-0">{b.label}</span>
              <div className="flex-1 h-2.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div className={`h-full ${b.color} transition-all duration-200`} style={{ width: `${b.pct}%` }} />
              </div>
              <span className="w-16 text-end font-bold text-stone-800 dark:text-stone-200">
                {b.val.toFixed(2)} {b.unit}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
