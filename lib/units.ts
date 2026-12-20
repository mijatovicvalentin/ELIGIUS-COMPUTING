import type { Preferences } from "./types";
export function unitTex(s: string) {
  return (
    "\\mathrm{" +
    s
      .replaceAll("*", "\\,")
      .replaceAll(" ", "\\,")
      .replace(/\^(-?\d+)/g, "^{$1}")
      .replaceAll("ohm", "\\Omega")
      .replaceAll("degC", "{}^\\circ C")
      .replaceAll("degF", "{}^\\circ F") +
    "}"
  );
}
export const choices: Record<string, string[]> = {
  m: ["m", "cm", "ft", "mm", "km", "in", "mile"],
  kg: ["kg", "g", "lb", "mg"],
  s: ["s", "ms", "min", "h"],
  "m/s": ["m/s", "cm/s", "ft/s", "km/h", "mile/hour"],
  "m/s^2": ["m/s^2", "cm/s^2", "ft/s^2"],
  N: ["N", "dyn", "lbf", "kN"],
  J: ["J", "erg", "ft*lbf", "kJ", "eV", "cal"],
  W: ["W", "erg/s", "ft*lbf/s", "kW"],
  "kg*m/s": ["kg*m/s", "g*cm/s", "lb*ft/s"],
  Pa: ["Pa", "dyn/cm^2", "psi", "kPa", "atm", "bar"],
  "m^3": ["m^3", "cm^3", "ft^3", "L", "mL"],
  K: ["K", "degC", "degF"],
  V: ["V", "mV", "kV"],
  A: ["A", "mA", "kA"],
  ohm: ["ohm", "kohm"],
  Hz: ["Hz", "kHz", "MHz", "GHz"],
  C: ["C", "mC", "uC"],
  rad: ["rad", "deg"],
};
export function preferred(unit: string, prefs: Preferences) {
  const list = choices[unit] ?? [unit];
  if (unit === "rad") return prefs.angles;
  if (["m", "kg", "m/s", "m/s^2", "N", "J", "W", "kg*m/s", "Pa", "m^3"].includes(unit))
    return list[["SI", "CGS", "Imperial"].indexOf(prefs.units)];
  return unit;
}
