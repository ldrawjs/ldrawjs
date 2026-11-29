import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { dof } from "three/addons/tsl/display/DepthOfFieldNode.js";
import { pass, select, uniform, vec4 } from "three/tsl";
import {
  AmbientLight,
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MOUSE,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RenderPipeline,
  Scene,
  ShadowMaterial,
  Sphere,
  Vector2,
  Vector3,
  WebGPURenderer,
  type Texture,
} from "three/webgpu";

import type { Library, PartInstance } from "../core";
import { buildPart } from "./build";
import { toSceneMatrix } from "./ldraw-space";
import { MaterialLibrary } from "./materials";
import { PartCache, type PartPrimitive } from "./part-cache";

/** Where a camera is and what it looks at, in the scene's own space, and how wide it sees (degrees, top to bottom). */
export interface CameraPose {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
}

/**
 * One lamp: a light with a direction, which casts a shadow. Where it stands
 * is given from the middle of the model, each of the three from -1 to 1: X
 * to the model's right, Y upwards, Z towards the front of it. It shines from
 * there at the model.
 */
export interface ExportLamp {
  readonly on: boolean;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** 1 is as the lighting has its lamps. */
  readonly brightness: number;
}

/** How a picture is lit and drawn. See `ui/export.ts`, where a user's settings are kept. */
export interface ExportLook {
  /** Draw the lines along the edges of parts. */
  readonly edges: boolean;
  readonly lighting: "studio" | "sun" | "flat";
  /** Of all the light together: 1 is as the lighting is meant. */
  readonly brightness: number;
  /** As many as there are; any of them, or all, may be off. */
  readonly lamps: readonly ExportLamp[];
  readonly shadows: boolean;
  /**
   * How dark the shadows are, each of 1: how much of a lamp's light a part
   * loses where another is in its way, and how dark the shadow on the
   * ground is.
   */
  readonly shadowDarkness: { readonly parts: number; readonly ground: number };
  /** How wide the lens sees, top to bottom, in degrees. */
  readonly fov: number;
  /** Blur what is nearer or further than where the camera is focused. */
  readonly depthOfField: boolean;
  /** How much, from 0 to 1. */
  readonly blur: number;
  /** Where the focus is, from the middle of the model: -1 its near side, 1 its far side. */
  readonly focus: number;
}

export interface ExportViewOptions {
  readonly canvas: HTMLCanvasElement;
  readonly library: Library;
  /** Use WebGL 2 even where WebGPU is available. */
  readonly forceWebGL?: boolean;
}

/**
 * What each way of lighting is made of. `surround` is the light of the room
 * the model stands in, which is also what its shiny parts reflect; `lamp` is
 * how strong a lamp at full brightness is; `sky` is light from above and
 * below without a direction; `even` is the same light on every face;
 * `softness` is how blurred the edge of a shadow is.
 */
const LIGHTING = {
  studio: { surround: 0.75, lamp: 2.6, sky: 0, even: 0, softness: 5 },
  sun: { surround: 0.2, lamp: 4, sky: 0.5, even: 0, softness: 1.5 },
  // Enough of it, and nothing else, that a face comes out the colour of its part. Lamps add nothing to it.
  flat: { surround: 0, lamp: 0, sky: 0, even: Math.PI, softness: 1 },
} as const;

/** The lamps there are to turn on. The first has the finer shadow: it is the one most pictures use. */
const SHADOW_MAPS = [4096, 2048] as const;
/**
 * Depth of field, from the least blur to the most: how far from the focus,
 * in radii of the model, a thing is before it is as blurred as it gets, and
 * how wide that blur is, as a share of the picture's height.
 */
const BLUR = { reach: [2.6, 0.3], width: [0.004, 0.022] } as const;

/** Where the camera sits relative to what it looks at when it has not been told: in front, to the right, above. */
const VIEW_DIRECTION = new Vector3(0.62, 0.55, 1).normalize();
/** The lens until the look says which: about 50 mm. */
const LENS = 27;
/** How many frames a picture with depth of field is drawn again before it is taken to be right. */
const SETTLE_FRAMES = 2;

/**
 * A second 3D view, for making pictures of a model and not for editing it:
 * it has the look of the thing to itself (lighting, shadow, whether edge
 * lines show), and can draw what it shows at any size into an image file.
 *
 * It draws the model and its shadow on nothing at all. A background is a
 * flat colour put behind the finished drawing: by the page while the view is
 * on screen, and in `capture` for a file. Drawn in the scene it would be
 * lit and toned along with the model, and white would not come out white.
 *
 * It shares nothing with the editor's view but the code: it has its own
 * graphics device and loads the parts again, so that what is done here
 * cannot disturb the editor behind it.
 */
export class ExportView {
  static async create(options: ExportViewOptions): Promise<ExportView> {
    const renderer = new WebGPURenderer({
      canvas: options.canvas,
      antialias: true,
      // For a picture with nothing behind the model.
      alpha: true,
      forceWebGL: options.forceWebGL ?? false,
    });
    await renderer.init();
    const reflections = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const surround = (await reflections.fromSceneAsync(room, 0.04)).texture;
    room.dispose();
    reflections.dispose();
    return new ExportView(options, renderer, surround);
  }

  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGPURenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(LENS, 1, 0.001, 10);
  readonly #controls: OrbitControls;
  readonly #materials: MaterialLibrary;
  readonly #parts: PartCache;
  readonly #surround: Texture;
  readonly #resizeObserver: ResizeObserver;

  readonly #model = new Group();
  readonly #lamps = SHADOW_MAPS.map((size) => {
    const lamp = new DirectionalLight(0xffffff, 0);
    lamp.shadow.mapSize.set(size, size);
    return lamp;
  });
  readonly #sky = new HemisphereLight(0xffffff, 0x8d8d8d, 0);
  readonly #even = new AmbientLight(0xffffff, 0);
  readonly #ground: Mesh<PlaneGeometry, ShadowMaterial>;

  /** Around everything shown; of no size while nothing is. */
  readonly #bounds = new Sphere();
  #look: ExportLook = {
    edges: false,
    lighting: "studio",
    brightness: 1,
    lamps: [],
    shadows: true,
    shadowDarkness: { parts: 1, ground: 0.3 },
    fov: LENS,
    depthOfField: false,
    blur: 0,
    focus: 0,
  };
  /** What draws the picture with depth of field; made when that is first asked for. */
  #pipeline: RenderPipeline | null = null;
  /** What the depth of field goes by, set afresh for every picture: all in the scene's own units, but the last. */
  readonly #focus = uniform(1);
  readonly #reach = uniform(1);
  readonly #far = uniform(1);
  /** How wide the blur is at its widest, in pixels of the picture. */
  readonly #spread = uniform(1);
  /** Counts the models shown, so that parts still loading for one that was replaced are told apart. */
  #showing = 0;
  #frame = 0;
  /** How many more frames to draw after the next, for a picture that takes a few to come right. */
  #settling = 0;
  #disposed = false;

  private constructor(options: ExportViewOptions, renderer: WebGPURenderer, surround: Texture) {
    this.#canvas = options.canvas;
    this.#renderer = renderer;
    this.#surround = surround;
    this.#materials = new MaterialLibrary(options.library.colors);
    this.#parts = new PartCache(options.library.fetchPart);

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    // Keeps bright colours from washing out without changing the rest.
    renderer.toneMapping = NeutralToneMapping;
    renderer.setClearColor(0x000000, 0);

    this.#ground = new Mesh(
      new PlaneGeometry(1, 1),
      // Not something to be in or out of focus: see `#depthOfField`.
      new ShadowMaterial({ opacity: 0.3, depthWrite: false }),
    );
    this.#ground.rotation.x = -Math.PI / 2;
    this.#ground.receiveShadow = true;
    this.#scene.add(this.#model, this.#sky, this.#even, this.#ground);
    for (const lamp of this.#lamps) this.#scene.add(lamp, lamp.target);

    // A viewer, with nothing to select: the left button turns the view.
    this.#controls = new OrbitControls(this.#camera, this.#canvas);
    this.#controls.zoomToCursor = true;
    this.#controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
    this.#controls.addEventListener("change", this.#requestRender);

    this.#resizeObserver = new ResizeObserver(this.#resize);
    this.#resizeObserver.observe(this.#canvas);
    this.#resize();
    this.setLook(this.#look);
  }

  /**
   * Shows these parts, in place of whatever was shown. Settles once every
   * one of them has arrived; a part that cannot be loaded is left out and
   * counted in what is returned.
   */
  async setParts(parts: readonly PartInstance[]): Promise<{ missing: number }> {
    const showing = ++this.#showing;
    this.#model.clear();
    let missing = 0;
    await Promise.all(
      parts.map(async (instance) => {
        try {
          const template = await this.#parts.get(instance.part);
          if (this.#disposed || showing !== this.#showing) return;
          const part = new Group();
          part.matrixAutoUpdate = false;
          part.matrix.fromArray(toSceneMatrix(instance.position, instance.rotation));
          const body = buildPart(template, this.#materials, instance.color, "normal");
          for (const child of body.children) {
            const primitive = child.userData.primitive as PartPrimitive;
            if (primitive.kind === "edges") child.visible = this.#look.edges;
            else {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          }
          part.add(body);
          this.#model.add(part);
        } catch (error) {
          console.error(error);
          missing++;
        }
      }),
    );
    if (this.#disposed || showing !== this.#showing) return { missing };

    this.#model.updateMatrixWorld(true);
    const box = new Box3().setFromObject(this.#model);
    if (box.isEmpty()) this.#bounds.set(new Vector3(), 0);
    else box.getBoundingSphere(this.#bounds);
    // The ground is where the model stands, and far wider than its shadow can reach.
    const size = Math.max(this.#bounds.radius, 0.001) * 400;
    this.#ground.scale.set(size, size, 1);
    this.#ground.position.set(this.#bounds.center.x, box.isEmpty() ? 0 : box.min.y, this.#bounds.center.z);
    this.#aimLamps();
    this.#requestRender();
    return { missing };
  }

  /** Lights and draws the model this way from now on. */
  setLook(look: ExportLook): void {
    this.#look = look;
    const lighting = LIGHTING[look.lighting];
    const bright = look.brightness;

    this.#scene.environment = lighting.surround > 0 ? this.#surround : null;
    this.#scene.environmentIntensity = lighting.surround * bright;
    this.#sky.intensity = lighting.sky * bright;
    this.#even.intensity = lighting.even * bright;

    // A lamp that is off, or turned down to nothing, casts no shadow; nor is there one without a lamp.
    let shadowed = false;
    this.#lamps.forEach((lamp, index) => {
      const set = look.lamps[index];
      lamp.intensity = set?.on ? lighting.lamp * bright * set.brightness : 0;
      lamp.castShadow = look.shadows && lamp.intensity > 0;
      lamp.shadow.radius = lighting.softness;
      lamp.shadow.intensity = look.shadowDarkness.parts;
      shadowed ||= lamp.castShadow;
    });
    this.#ground.visible = shadowed;
    // What a lamp's shadow loses in strength the ground's shadow loses with it, being
    // the same shadow. The ground is drawn that much darker to end up as dark as asked.
    const { parts, ground } = look.shadowDarkness;
    this.#ground.material.opacity = parts > 0 ? Math.min(1, ground / parts) : 0;

    this.#model.traverse((object) => {
      const primitive = object.userData.primitive as PartPrimitive | undefined;
      if (primitive?.kind === "edges") object.visible = look.edges;
    });
    this.#setLens(look.fov);
    this.#aimLamps();
    this.#requestRender();
  }

  /**
   * Changes the lens, and moves the camera back or forward so that what it
   * looks at stays the size it was: a longer lens from further away, which
   * is what changing lenses is for.
   */
  #setLens(fov: number): void {
    if (Math.abs(fov - this.#camera.fov) < 1e-6) return;
    const half = (angle: number) => Math.tan((angle * Math.PI) / 360);
    const further = half(this.#camera.fov) / half(fov);
    const target = this.#controls.target;
    this.#camera.position.sub(target).multiplyScalar(further).add(target);
    this.#camera.fov = fov;
    this.#camera.updateProjectionMatrix();
    this.#controls.update();
  }

  /** Puts each lamp where the look has it, and fits the shadow it casts to the model. */
  #aimLamps(): void {
    const { center, radius } = this.#bounds;
    const reach = Math.max(radius, 0.001);
    this.#lamps.forEach((lamp, index) => {
      const set = this.#look.lamps[index];
      // To the model's right is +X, upwards +Y, and towards the front of it +Z.
      const from = new Vector3(set?.x ?? 0, set?.y ?? 0, set?.z ?? 0);
      // Only where it shines from matters, not how far away; and from nowhere is from above.
      if (from.lengthSq() < 1e-6) from.set(0, 1, 0);
      lamp.position.copy(center).addScaledVector(from.normalize(), reach * 4);
      lamp.target.position.copy(center);
      lamp.target.updateMatrixWorld();

      // The shadow is worked out for a box around the model, and the ground its shadow falls on beside it.
      const shadow = lamp.shadow;
      const camera = shadow.camera;
      camera.left = camera.bottom = -reach * 2.6;
      camera.right = camera.top = reach * 2.6;
      camera.near = reach;
      camera.far = reach * 8;
      camera.updateProjectionMatrix();
      // A part must not shadow itself where it faces the lamp; how far apart to keep the two goes with the size of things.
      shadow.bias = -0.0002;
      shadow.normalBias = reach * 0.004;
    });
  }

  /**
   * What draws the picture with depth of field: the scene, and then a blur
   * that grows with how far a thing is from the place in focus.
   *
   * The blur as three.js has it gives back a picture with no see-through
   * left in it, and the model here is drawn on nothing. So it is done twice:
   * once on the colours, and once on how much of each pixel the model
   * covers, which becomes the see-through of what comes out. Where there is
   * no model at all the depth is taken to be the depth in focus: nothing is
   * there to blur, and counted as far away it would draw the sharp model
   * out into a glow around itself. The ground, which is only there to show
   * a shadow, leaves no depth behind for the same reason.
   *
   * The blur works from the scene as it was last drawn, and that drawing is
   * made in the same go: what comes out is one frame behind what is asked
   * for. So a picture with depth of field is drawn a few frames running, and
   * is right from the second on; see `#requestRender` and `capture`.
   */
  #depthOfField(): RenderPipeline {
    if (!this.#pipeline) {
      const scene = pass(this.#scene, this.#camera);
      const colour = scene.getTextureNode();
      const depth = scene.getViewZNode();
      // Depth is counted in front of the camera as below zero.
      const focused = select(depth.lessThan(this.#far.mul(-0.99)), this.#focus.negate(), depth);
      // What the blur gives back is a picture like the one it was given: a colour and a fourth
      // number for each pixel. Its type declaration does not say so, which is what the casts are for.
      const blurred = dof(colour, focused, this.#focus, this.#reach, this.#spread) as unknown as typeof colour;
      const cover = vec4(colour.a, colour.a, colour.a, 1);
      const covered = dof(cover, focused, this.#focus, this.#reach, this.#spread) as unknown as typeof colour;
      this.#pipeline = new RenderPipeline(this.#renderer, vec4(blurred.rgb, covered.r));
    }
    return this.#pipeline;
  }

  /** Looks at the model from where a camera is, as the editor's view is when the exporter opens. */
  setCamera(pose: CameraPose): void {
    this.#camera.position.set(...pose.position);
    this.#controls.target.set(...pose.target);
    this.#controls.update();
    this.#requestRender();
  }

  /** The camera as it is now. */
  cameraPose(): CameraPose {
    return {
      position: this.#camera.position.toArray(),
      target: this.#controls.target.toArray(),
      fov: this.#camera.fov,
    };
  }

  /**
   * Moves the camera so that the whole model is in the picture, seen from
   * the side it is seen from now.
   */
  fit(): void {
    const { center, radius } = this.#bounds;
    if (radius === 0) return;
    const towards = this.#camera.position.clone().sub(this.#controls.target);
    if (towards.lengthSq() < 1e-12) towards.copy(VIEW_DIRECTION);
    towards.normalize();
    // The narrower of the picture's two angles decides how far back the camera has to be.
    const halfAngle = (Math.min(this.#camera.fov, this.#camera.fov * this.#camera.aspect) * Math.PI) / 360;
    const distance = (radius / Math.sin(halfAngle)) * 1.08;
    this.#controls.target.copy(center);
    this.#camera.position.copy(center).addScaledVector(towards, distance);
    this.#controls.update();
    this.#requestRender();
  }

  /**
   * Draws what is shown as an image of a size in pixels, whatever size it
   * is on the screen. `type` is the kind of file: `image/png`, which keeps a
   * see-through background, or `image/jpeg`. `background` is a CSS colour to
   * put behind the model, or null for none.
   */
  async capture(width: number, height: number, type: string, background: string | null): Promise<Blob> {
    const onScreen = Math.max(1, this.#canvas.clientWidth);
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    try {
      // Edge lines have their width in pixels: as wide in the picture as they look on the screen.
      this.#materials.setEdgeScale(width / onScreen);
      this.#renderer.setPixelRatio(1);
      this.#renderer.setSize(width, height, false);
      this.#camera.aspect = width / height;
      this.#camera.updateProjectionMatrix();
      this.#render();
      // Depth of field is a frame behind, and here it has just changed size as well.
      for (let more = this.#look.depthOfField ? SETTLE_FRAMES : 0; more > 0; more--) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (this.#disposed) throw new Error("the viewer was closed");
        this.#render();
      }
      // The canvas holds the drawing until the browser next draws the page: it is taken
      // now, onto a sheet of the background's colour, or onto nothing.
      const sheet = document.createElement("canvas");
      sheet.width = width;
      sheet.height = height;
      const pen = sheet.getContext("2d");
      if (!pen) throw new Error("the browser could not make the image");
      if (background !== null) {
        pen.fillStyle = background;
        pen.fillRect(0, 0, width, height);
      }
      pen.drawImage(this.#canvas, 0, 0, width, height);
      return await new Promise<Blob>((resolve, reject) => {
        sheet.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("the browser could not make the image"))),
          type,
          0.92,
        );
      });
    } finally {
      this.#materials.setEdgeScale(1);
      this.#resize();
    }
  }

  dispose(): void {
    this.#disposed = true;
    cancelAnimationFrame(this.#frame);
    this.#resizeObserver.disconnect();
    this.#controls.dispose();
    this.#materials.dispose();
    this.#parts.dispose();
    this.#ground.geometry.dispose();
    this.#ground.material.dispose();
    this.#surround.dispose();
    this.#pipeline?.dispose();
    for (const lamp of this.#lamps) lamp.dispose();
    this.#renderer.dispose();
  }

  /** Keeps the drawing buffer at the canvas's on-screen size, and the camera at its shape. */
  readonly #resize = (): void => {
    if (this.#disposed) return;
    const width = Math.max(1, this.#canvas.clientWidth);
    const height = Math.max(1, this.#canvas.clientHeight);
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    this.#requestRender();
  };

  /**
   * Asks for one redraw on the next frame, however many times it is called.
   * With depth of field that redraw is followed by a few more, since the
   * first of them shows the blur of what was there before.
   */
  readonly #requestRender = (): void => {
    this.#settling = SETTLE_FRAMES;
    this.#schedule();
  };

  #schedule(): void {
    if (this.#frame !== 0 || this.#disposed) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#render();
      if (this.#look.depthOfField && this.#settling-- > 0) this.#schedule();
    });
  }

  #render(): void {
    // The depth range is fitted to the model: a small thing seen from close by needs all the precision there is.
    const { center, radius } = this.#bounds;
    const away = this.#camera.position.distanceTo(center);
    const reach = Math.max(radius, 0.001);
    this.#camera.near = Math.max(away - reach * 1.5, reach / 200);
    this.#camera.far = away + reach * 30;
    this.#camera.updateProjectionMatrix();
    if (!this.#look.depthOfField) return this.#renderer.render(this.#scene, this.#camera);

    // In focus is what the camera turns about, or as far in front of or behind it as the look says.
    const ahead = this.#camera.getWorldDirection(new Vector3());
    const toTarget = this.#controls.target.clone().sub(this.#camera.position).dot(ahead);
    const between = (ends: readonly [number, number]) => ends[0] + (ends[1] - ends[0]) * this.#look.blur;
    this.#focus.value = Math.max(toTarget + this.#look.focus * reach, this.#camera.near);
    this.#reach.value = reach * between(BLUR.reach);
    this.#far.value = this.#camera.far;
    // As wide in a large picture as in a small one.
    this.#spread.value = this.#renderer.getDrawingBufferSize(new Vector2()).y * between(BLUR.width);
    this.#depthOfField().render();
  }
}
