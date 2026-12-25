// A fight keeps its rules until the next loadout, including across a save/reload.
// The absence of a marker denotes an encounter started before V20.117.
export const currentBalance=128;
export type Balance=117|121|typeof currentBalance;
export const usesGrowthTable=(v?:Balance)=>v===121||v===currentBalance;
export const roundedArtsVersion=(v?:Balance)=>v===117||usesGrowthTable(v);
