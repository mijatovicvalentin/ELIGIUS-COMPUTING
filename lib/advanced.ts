export function advancedCommand(input: string) {
  const wrapped = input.trim().match(/^sympy\(([\s\S]+)\)$/i);
  if (wrapped) return wrapped[1];
  if (
    /^\s*(?:dsolve|series|hessian|jacobian|eigenvals|rref|tensor|fourier|inverse_laplace)\s*\(/i.test(
      input,
    )
  )
    return input.trim();
}
export const advancedExamples = [
  { name: "Gaussian integral", input: "sympy(integrate(exp(-x^2), x, -oo, oo))" },
  { name: "Airy equation", input: "dsolve(y'' - x*y = 0, x)" },
  { name: "Taylor series", input: "series(sin(x)/x, x, 0, 9)" },
  { name: "Hessian matrix", input: "hessian(x^3 + x*y^2, [x, y])" },
  { name: "Tensor product", input: "tensor([[1, 0], [0, -1]], [[0, 1], [1, 0]])" },
  { name: "Inverse Laplace", input: "inverse_laplace(1/(s^2 + 4), s, t)" },
];
