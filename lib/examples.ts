import type { Domain } from "./types";
export const examples: { name: string; domain: Domain; input: string }[] = [
  {
    name: "Projectile motion",
    domain: "Mechanics",
    input:
      "A ball is launched at 25 m/s at an angle of 40° above the horizontal. Find its horizontal range.",
  },
  {
    name: "Kinetic energy",
    domain: "Mechanics",
    input: "A 1200 kg car travels at 72 km/h. What is its kinetic energy?",
  },
  {
    name: "Gaussian surface",
    domain: "Calculus",
    input: "z = exp(-(x^2 + y^2) / 5) * cos(2 * sqrt(x^2 + y^2) - t)",
  },
  { name: "Definite integral", domain: "Calculus", input: "integrate(x * sin(x), x, 0, pi)" },
  { name: "Product derivative", domain: "Calculus", input: "diff(x^2 * cos(x), x)" },
  { name: "Quadratic roots", domain: "Algebra", input: "2x^2 - 5x - 3 = 0" },
  { name: "Matrix inverse", domain: "Linear Algebra", input: "inv([2, 1; 5, 3])" },
  {
    name: "Damped oscillator",
    domain: "Differential Equations",
    input: "y'' + 0.6y' + 4y = 0, y(0) = 2, y'(0) = 0",
  },
  {
    name: "Electric resistance",
    domain: "Electromagnetism",
    input: "A 12 V battery supplies a current of 250 mA. Find the resistance.",
  },
  {
    name: "Ideal gas law",
    domain: "Thermodynamics",
    input: "Find the pressure of 2 mol of ideal gas at 300 K in a volume of 5 L.",
  },
  {
    name: "Photon energy",
    domain: "Quantum/Relativity",
    input: "What is the photon energy at a wavelength of 500 nm?",
  },
  { name: "Unit conversion", domain: "Auto", input: "60 mile/hour to m/s" },
];
