import { fast, unitTex } from "../solver/numeric";
import { vars, type Key } from "../physics/model";
import type { Issue, Preferences } from "../types";

export class NeedInput extends Error {
  constructor(public issue: Issue) {
    super(issue.message);
  }
}
const aliases: [RegExp, Key][] = [
  [/horizontal (?:range|distance)|\brange\b|how far|distance traveled/i, "R"],
  [/max(?:imum)? height|highest point|how high|peak height/i, "H"],
  [/flight time|time of flight|time in (?:the )?air|how long/i, "T"],
  [/kinetic energy/i, "K"],
  [/potential energy/i, "U"],
  [/rest energy|energy/i, "E"],
  [/image distance/i, "img"],
  [/object distance/i, "obj"],
  [/focal length/i, "focal"],
  [/initial (?:speed|velocity)/i, "u"],
  [/spring constant/i, "k"],
  [/wavelength/i, "wave"],
  [/mass/i, "m"],
  [/accelerat/i, "a"],
  [/force|weight/i, "F"],
  [/momentum/i, "p"],
  [/speed|velocity|how fast/i, "v"],
  [/distance|displacement|how far/i, "d"],
  [/time|how long/i, "t"],
  [/height/i, "h"],
  [/power/i, "P"],
  [/work/i, "W"],
  [/voltage|potential difference/i, "V"],
  [/current/i, "I"],
  [/resistance/i, "res"],
  [/charge/i, "q"],
  [/period/i, "period"],
  [/frequency/i, "f"],
  [/angle/i, "angle"],
  [/pressure/i, "pressure"],
  [/volume/i, "volume"],
  [/density/i, "rho"],
  [/temperature/i, "temp"],
  [/amount|moles/i, "n"],
  [/area/i, "area"],
  [/radius/i, "r"],
  [/gravity/i, "g"],
];
const unitPattern =
  /([-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(°C|°F|°|degrees?|radians?|rad\/s|rad|deg|(?:kilograms?|grams?|pounds?|met(?:er|re)s?|seconds?|minutes?|hours?|newtons?|joules?|volts?|amperes?|amps?|ohms?|watts?|kelvin|moles?|lit(?:er|re)s?)|(?:kg|g)\/(?:cm|m)\^?3|(?:k?m|cm|ft)\/(?:s|h)(?:\^?2|\/s)?|mph|kph|N\/m|kg\*m\/s|(?:cm|mm|m|ft)\^?[23]|[ckMGTmunpµ]?(?:Hz|Pa|ohm|mol|eV|J|A|V|C|N|W|L|g|m|s)|Ω|dyn|lbf|lb|in|ft|km|mile|bar|atm|psi|K|min|h)(?![a-zA-Z])/gi;
const units: Record<string, string> = {
  kilogram: "kg",
  gram: "g",
  pound: "lb",
  meter: "m",
  metre: "m",
  second: "s",
  minute: "min",
  hour: "h",
  newton: "N",
  joule: "J",
  volt: "V",
  ampere: "A",
  amp: "A",
  ohm: "ohm",
  watt: "W",
  kelvin: "K",
  mole: "mol",
  liter: "L",
  litre: "L",
  degree: "deg",
  radian: "rad",
  "°": "deg",
  "°C": "degC",
  "°F": "degF",
  Ω: "ohm",
  mph: "mile/hour",
  kph: "km/h",
};
export type Given = { n: number; raw: string };
export type Givens = Partial<Record<Key, Given>>;
export function isWord(input: string) {
  return (
    !/^(?:\s*(?:solve|integrate|integral of|differentiate|derivative of|d\/d\w|convert)\b)|\bto\s+[\w/*^]+\s*$/i.test(
      input,
    ) &&
    (/\b(find|how|what|determine|compute|calculate|ball|projectile|mass|force|with|speed|velocity|current|launched|kinetic|given|travels?|from rest|thrown|angle|energy|acceleration)\b/i.test(
      input,
    ) ||
      (/\b[a-z]{3,}\s+[a-z]{3,}\b/i.test(input) && /\d/.test(input) && !/[()\\=]/.test(input)))
  );
}
export function identify(input: string, prefs: Preferences) {
  const s = input
    .replaceAll("²", "^2")
    .replaceAll("³", "^3")
    .replaceAll("−", "-")
    .replace(/(\d)\s*-\s*(kg|m|g|lb)\b/gi, "$1 $2")
    .replace(/met(?:er|re)s? per second(?: squared)?/gi, (v) => (/squared/i.test(v) ? "m/s^2" : "m/s"))
    .replace(/(\w+)\s*\/\s*(s|h)\b/g, "$1/$2")
    .replace(/(\d)\s*(?:degrees?)\s*(?:Celsius|C)\b/gi, "$1°C");
  const projectile =
    /projectile|launch|thro(?:w|wn)|fired|time of flight|range|above the horizontal|kick|how high|maximum height/i.test(
      s,
    );
  const targetText = s
    .split(/\b(?:what(?:'s| is| are)?|find|calculate|determine|compute|solve for)\b/i)
    .pop()!
    .trim();
  const request = targetText.match(/\bhow (?:far|high|long|fast)\b.*/i)?.[0] ?? targetText;
  const matches = aliases
    .map(([re, k]) => ({ pos: request.search(re), k }))
    .filter((x) => x.pos >= 0)
    .sort((a, b) => a.pos - b.pos);
  let target = matches[0]?.k as Key | undefined;
  const single = targetText.match(/^([a-zA-Z])(?:\b|[?])/);
  if (single && request === targetText && single[1] in vars && single[1].toLowerCase() !== "a")
    target = single[1] as Key;
  if (target === "R" && /\b(?:voltage|resistan|ohm|current)\b/i.test(s)) target = "res";
  if (!projectile && target === "R") target = "d";
  if (!projectile && target === "T") target = "t";
  if (projectile && target === "d") target = "R";
  if (projectile && target === "t") target = "T";
  if (projectile && target === "h") target = "H";
  const givens: Givens = {};
  const unknown: string[] = [];
  const duplicates: string[] = [];
  const detected: string[] = [];
  for (const match of s.matchAll(unitPattern)) {
    const before = s
      .slice(0, match.index)
      .toLowerCase()
      .split(/[,.]|\d\s*\S*\s+/)
      .pop()!;
    const after = s.slice(match.index + match[0].length).toLowerCase();
    const raw = match[2];
    let unit =
      units[raw] ||
      units[raw.toLowerCase().replace(/s$/, "")] ||
      raw
        .replace("µ", "u")
        .replace(/([a-z])([23])$/, "$1^$2")
        .replace("s/s", "s^2");
    if (unit === "l") unit = "L";
    let measure;
    try {
      measure = fast.unit(Number(match[1]), unit);
    } catch {
      unknown.push(match[0]);
      continue;
    }
    const keys = (Object.keys(vars) as Key[]).filter((k) => measure.equalBase(fast.unit(1, vars[k][2])));
    let key = keys[0];
    if (!key) {
      unknown.push(match[0]);
      continue;
    }
    if (key === "d") {
      if (/wavelength|photon|light|wave\b/i.test(s)) key = "wave";
      else if (/radius|circular|centripetal/i.test(s)) key = "r";
      else if (/lens|focal/i.test(s))
        key =
          /focal/.test(before) || /^\s*focal/.test(after)
            ? "focal"
            : /image/.test(before)
              ? "img"
              : "obj";
      else if (/height|potential energy|drop|fall|lift/i.test(s) || projectile) key = "h";
    }
    if (
      key === "a" &&
      (projectile || /gravity|gravitational|free fall|weight|potential energy/i.test(s))
    )
      key = "g";
    if (
      key === "v" &&
      (/initial|starts|from\s*$/i.test(before) ||
        (/accelerat/.test(s) && !/final|reach|to\s*$/i.test(before) && !givens.u)) &&
      !projectile
    )
      key = "u";
    if (key === "K")
      key = /potential energy/i.test(s)
        ? "U"
        : /work|power/i.test(s)
          ? "W"
          : /kinetic/i.test(s)
            ? "K"
            : "E";
    if (key === "t" && /period|frequency/i.test(s)) key = "period";
    if (givens[key]) duplicates.push(vars[key][0]);
    givens[key] = { n: measure.toNumber(vars[key][2]), raw: match[0] };
    detected.push(vars[key][0] + " = " + match[0]);
  }
  if (/\b(?:from rest|starts at rest|initially at rest)\b/i.test(s)) givens.u = { n: 0, raw: "rest" };
  const bare = s.match(/(?:angle of|angle\s*=|theta\s*=|θ\s*=)\s*([+-]?[\d.]+)(?![\d.])/i);
  if (bare && !givens.angle) {
    givens.angle = {
      n: fast.unit(+bare[1], prefs.angles).toNumber("rad"),
      raw: bare[1] + " " + prefs.angles,
    };
    detected.push("angle = " + givens.angle.raw);
  }
  if (
    /\b(?:range|height|time of flight|velocity|acceleration|speed|momentum|force|current|voltage|resistance)\s+(?:and|or)\s+(?:the |its )?(?:maximum |horizontal |final )?(?:range|height|time of flight|velocity|acceleration|speed|momentum|force|current|voltage|resistance)\b/i.test(
      request,
    )
  )
    throw new NeedInput({
      message: "I found multiple possible targets.",
      detected,
      missing: ["Ask for a single quantity at a time."],
    });
  if (duplicates.length || unknown.length)
    throw new NeedInput({
      message: "I need clarification about these measurements.",
      detected,
      missing: [
        ...duplicates.map((k) => "Identify a single " + k),
        ...unknown.map((v) => "Check the unit for " + v),
      ],
    });
  return { givens, target, projectile, detected };
}
export function tidy(n: number) {
  return Number(n.toPrecision(10))
    .toString()
    .replace(/e\+?(-?\d+)/, "\\times 10^{$1}");
}
export function givenTex(data: Givens, launch = false) {
  return (Object.keys(data) as Key[]).map((k) => {
    const [, sym, unit] = vars[k];
    const n = data[k]!.n;
    if (k === "angle") return "\\theta = " + tidy((n * 180) / Math.PI) + "^\\circ";
    return (k === "v" && launch ? "v_0" : sym) + " = " + tidy(n) + "\\, " + unitTex(unit);
  });
}
