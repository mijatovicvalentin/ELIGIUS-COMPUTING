export function trajectory(speed: number, angle: number, gravity: number, height: number) {
  const vx = angle === Math.PI / 2 ? 0 : speed * Math.cos(angle),
    vy = speed * Math.sin(angle);
  const duration = (vy + Math.sqrt(vy * vy + 2 * gravity * height)) / gravity;
  return { duration, vx, vy, range: vx * duration, peak: height + Math.max(0, vy) ** 2 / (2 * gravity) };
}
