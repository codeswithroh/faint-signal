type Point = [number, number];

export interface Shape {
  basket: Point;
  centre: number;
  radius: number;
  bands: readonly Point[];
  crown: number;
}

const round = (value: number): number => Number(value.toFixed(2));
const at = ([x, y]: Point): string => `${round(x)} ${round(y)}`;
const arc = (radius: number, to: Point, sweep = 1): string => `A${round(radius)} ${round(radius)} 0 0 ${sweep} ${at(to)}`;

export const balloonPaths = ({ basket, centre, radius, bands, crown }: Shape): string[] => {
  const height = basket[1] - centre;
  const edge = Math.sqrt(height ** 2 - radius ** 2);
  const point = (reach: number, side: number): Point => {
    const angle = reach <= edge ? Math.asin(radius / height) : Math.acos((reach ** 2 + height ** 2 - radius ** 2) / (2 * reach * height));
    return [basket[0] + side * reach * Math.sin(angle), basket[1] - reach * Math.cos(angle)];
  };
  const band = ([inner, outer]: Point): string => {
    const [left, right] = outer > edge
      ? [`L${at(point(edge, -1))}${arc(radius, point(outer, -1))}`, `${arc(radius, point(edge, 1))}L${at(point(inner, 1))}`]
      : [`L${at(point(outer, -1))}`, `L${at(point(inner, 1))}`];
    return `M${at(point(inner, -1))}${left}${arc(outer, point(outer, 1))}${right}${arc(inner, point(inner, -1), 0)}Z`;
  };
  return [...bands.map(band), `M${at(point(crown, -1))}${arc(radius, point(crown, 1))}${arc(crown, point(crown, -1), 0)}Z`];
};

export const basketPath = ([x]: Point, top: number, width: number, depth: number): string => {
  const taper = width * 0.14;
  return `M${round(x - width / 2)} ${round(top)}h${width}l${round(-taper)} ${depth}h${round(-(width - 2 * taper))}Z`;
};
