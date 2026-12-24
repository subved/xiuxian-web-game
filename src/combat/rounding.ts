// Combat multipliers are fractions of the named stat. Offset only the
// floating-point noise at exact midpoints. Never round a reward threshold.
export const wholeRate=(value:number)=>Math.round(value*100+1e-8)/100;
export const halfRate=(value:number)=>Math.round(value*200+1e-8)/200;
