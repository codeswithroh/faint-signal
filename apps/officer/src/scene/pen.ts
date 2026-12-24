import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, EdgesGeometry, ExtrudeGeometry, Group, InstancedBufferAttribute,
  InstancedBufferGeometry, Matrix4, Mesh, Shape, ShapeGeometry, SphereGeometry, Vector3,
} from "three";
import { Random } from "@faint-signal/core";
import { fillMaterial, lineMaterial } from "./ink.ts";
import { INK } from "./palette.ts";

export type Spot = readonly [number, number, number];

export type Finish = "hatched" | "flat" | "lit" | "vivid";

export interface Style {
  color?: string;
  weight?: number;
  finish?: Finish;
  crease?: number;
  bare?: boolean;
}

const FINISH: Record<Finish, number> = { hatched: 0, flat: 1, lit: 2, vivid: 3 };
const materials = { fill: fillMaterial(), line: lineMaterial() };

export class Pen {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly tints: number[] = [];
  private readonly shades: number[] = [];
  private readonly from: number[] = [];
  private readonly to: number[] = [];
  private readonly weights: number[] = [];
  private readonly seeds: number[] = [];
  private readonly place = [new Matrix4()];

  constructor(readonly random = Random.fromText("tarrow")) {}

  at(spot: Spot, turn: number, draw: () => void): void {
    const matrix = new Matrix4().makeRotationY(turn).setPosition(...spot);
    this.place.push(this.frame.clone().multiply(matrix));
    draw();
    this.place.pop();
  }

  private get frame(): Matrix4 {
    return this.place[this.place.length - 1];
  }

  shape(geometry: BufferGeometry, style: Style = {}): void {
    const placed = geometry.clone().applyMatrix4(this.frame);
    const solid = placed.index ? placed.toNonIndexed() : placed;
    const color = new Color(style.color ?? INK.white);
    this.append(this.positions, solid.getAttribute("position").array);
    this.append(this.normals, solid.getAttribute("normal").array);
    for (let i = 0; i < solid.getAttribute("position").count; i += 1) {
      this.tints.push(color.r, color.g, color.b);
      this.shades.push(FINISH[style.finish ?? "hatched"]);
    }
    if (style.bare) return;
    const edges = new EdgesGeometry(placed, style.crease ?? 28).getAttribute("position");
    for (let i = 0; i < edges.count; i += 2) {
      this.segment([edges.getX(i), edges.getY(i), edges.getZ(i)], [edges.getX(i + 1), edges.getY(i + 1), edges.getZ(i + 1)], style.weight ?? 1.6);
    }
  }

  private append(target: number[], source: ArrayLike<number>): void {
    for (let i = 0; i < source.length; i += 1) target.push(source[i]);
  }

  private segment(a: Spot, b: Spot, weight: number): void {
    this.from.push(...a);
    this.to.push(...b);
    this.weights.push(weight);
    this.seeds.push(this.random.next());
  }

  line(points: readonly Spot[], weight = 1.6): void {
    const placed = points.map((point) => new Vector3(...point).applyMatrix4(this.frame).toArray() as unknown as Spot);
    for (let i = 1; i < placed.length; i += 1) this.segment(placed[i - 1], placed[i], weight);
  }

  box(size: Spot, spot: Spot, style?: Style): void {
    this.shape(new BoxGeometry(...size).translate(spot[0], spot[1] + size[1] / 2, spot[2]), style);
  }

  drum(radius: number, height: number, spot: Spot, style?: Style, top = radius, sides = 24): void {
    this.shape(new CylinderGeometry(top, radius, height, sides).translate(spot[0], spot[1] + height / 2, spot[2]), style);
  }

  cone(radius: number, height: number, spot: Spot, style?: Style, sides = 4): void {
    this.shape(new ConeGeometry(radius, height, sides).rotateY(Math.PI / sides).translate(spot[0], spot[1] + height / 2, spot[2]), style);
  }

  ball(radius: number, spot: Spot, style?: Style): void {
    this.shape(new SphereGeometry(radius, 16, 12).translate(...spot), { crease: 80, ...style });
  }

  gable(size: Spot, spot: Spot, style?: Style): void {
    const [width, height, depth] = size;
    const outline = new Shape([[-width / 2, 0], [width / 2, 0], [0, height]].map(([x, y]) => ({ x, y })) as never);
    this.shape(new ExtrudeGeometry(outline, { depth, bevelEnabled: false }).translate(spot[0], spot[1], spot[2] - depth / 2), style);
  }

  facet(corners: readonly [Spot, Spot, Spot, Spot], style?: Style): void {
    const [a, b, c, d] = corners;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([a, b, c, a, c, d].flat()), 3));
    geometry.computeVertexNormals();
    this.shape(geometry, style);
  }

  slab(outline: readonly (readonly [number, number])[], height: number, style?: Style, thickness = 0): void {
    const shape = new Shape();
    outline.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const geometry = thickness ? new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }) : new ShapeGeometry(shape);
    this.shape(geometry.rotateX(-Math.PI / 2).translate(0, height, 0), style);
  }

  finish(): Group {
    const fill = new BufferGeometry();
    fill.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    fill.setAttribute("normal", new BufferAttribute(new Float32Array(this.normals), 3));
    fill.setAttribute("tint", new BufferAttribute(new Float32Array(this.tints), 3));
    fill.setAttribute("shade", new BufferAttribute(new Float32Array(this.shades), 1));
    const quad = new InstancedBufferGeometry();
    quad.setAttribute("position", new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    quad.setAttribute("from", new InstancedBufferAttribute(new Float32Array(this.from), 3));
    quad.setAttribute("to", new InstancedBufferAttribute(new Float32Array(this.to), 3));
    quad.setAttribute("weight", new InstancedBufferAttribute(new Float32Array(this.weights), 1));
    quad.setAttribute("seed", new InstancedBufferAttribute(new Float32Array(this.seeds), 1));
    quad.instanceCount = this.weights.length;
    const group = new Group();
    const lines = new Mesh(quad, materials.line);
    lines.frustumCulled = false;
    lines.renderOrder = 2;
    group.add(new Mesh(fill, materials.fill), lines);
    return group;
  }
}
