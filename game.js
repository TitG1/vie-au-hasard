(() => {
  "use strict";

  const TOTAL_CORES = 4;
  const MAX_PLAYERS = 4;
  const MISSION_SECONDS = 240;
  const MAP_LIMIT = 48;
  const EXTRACTION = { x: 34, z: 32 };
  const CORE_POSITIONS = [
    { x: -30, z: -25 }, { x: 29, z: -17 },
    { x: 7, z: 35 }, { x: -31, z: 20 }
  ];
  const SUPPLY_POSITIONS = [
    { x: -19, z: 12 }, { x: 18, z: -30 }, { x: 27, z: 14 }
  ];
  const OBSTACLES = [
    { x: -8.4, z: 0, w: .65, d: 13.5 }, { x: 8.4, z: 0, w: .65, d: 13.5 },
    { x: 0, z: -6.5, w: 17.2, d: .65 }, { x: -6.05, z: 6.5, w: 4.6, d: .65 },
    { x: 6.05, z: 6.5, w: 4.6, d: .65 }, { x: -19, z: 5, w: 10, d: 3.2 },
    { x: 21, z: 2, w: 9.5, d: 3.2 }, { x: 14, z: -25, w: 7.5, d: 3.2 },
    { x: -24, z: -7, w: 7.5, d: 3.1 }, { x: -13.1, z: 18, w: 4.8, d: 4.8 },
    { x: 14, z: 17, w: 5.2, d: 4.2 }, { x: -29, z: 2, w: 3.7, d: 3.7 }
  ];
  const PLAYER_COLORS = [0x75eddf, 0xf3b371, 0xa5bcff, 0xee92b3];
  const canvas = document.getElementById("world");
  const overlay = document.getElementById("overlay");
  const overlayContent = document.getElementById("overlay-content");
  const hud = document.getElementById("hud");
  const errorContent = "Le moteur 3D ne s’est pas chargé. Vérifie ta connexion internet, puis recharge la page.";
  let THREE;

  async function startApp() {
    try {
      THREE = await import("three");
    } catch (error) {
      overlayContent.innerHTML = `<p class="eyebrow">SIGNAL PERDU</p><h1 class="hero-title">SILEX<span>EST HORS LIGNE</span></h1><p class="intro">${errorContent}</p>`;
      return;
    }

    const $ = (id) => document.getElementById(id);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb9cbd0);
    scene.fog = new THREE.FogExp2(0xc0cfd1, .0105);
    const camera = new THREE.PerspectiveCamera(76, 1, .1, 150);
    scene.add(camera);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    let screen = "home";
    let network = null;
    let gameState = null;
    let localId = "solo";
    let localYaw = 0;
    let localPitch = 0;
    let overlayMessage = "";
    let toastUntil = 0;
    let lastToast = "";
    let lastFrame = performance.now();
    let uiClock = 0;
    let syncClock = 0;
    let networkSendClock = 0;
    let soundEnabled = true;
    let audioContext = null;
    let damageUntil = 0;
    let hitUntil = 0;
    let lastLocalHealth = 100;
    let extractSoundPlayed = false;
    let touchLookId = null;
    let touchLookX = 0;
    let touchLookY = 0;
    let mouseLookId = null;
    let mouseLookX = 0;
    let mouseLookY = 0;
    let joystickId = null;
    let joystickAxis = { x: 0, y: 0 };
    let touchFire = false;
    let touchRun = false;
    let touchUse = false;
    let interactUntil = 0;
    const keys = new Set();
    const visualPlayers = new Map();
    const visualDrones = new Map();
    const visualCores = new Map();
    const visualSupplies = new Map();
    const worldObjects = [];
    const surfaceTextures = [];
    const obstacles = OBSTACLES;

    const materials = {
      snow: new THREE.MeshStandardMaterial({ color: 0xc9d2ce, roughness: .96 }),
      snowBright: new THREE.MeshStandardMaterial({ color: 0xe2e6df, roughness: .84 }),
      ice: new THREE.MeshPhysicalMaterial({ color: 0x8db6bc, roughness: .24, metalness: .12, clearcoat: .8, clearcoatRoughness: .16 }),
      concrete: new THREE.MeshStandardMaterial({ color: 0x5e6a6d, roughness: .88, metalness: .12 }),
      concreteDark: new THREE.MeshStandardMaterial({ color: 0x303b40, roughness: .8, metalness: .18 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x586a70, roughness: .53, metalness: .76 }),
      metalLight: new THREE.MeshStandardMaterial({ color: 0x89999a, roughness: .61, metalness: .67 }),
      containerBlue: new THREE.MeshStandardMaterial({ color: 0x405e66, roughness: .73, metalness: .51 }),
      containerRust: new THREE.MeshStandardMaterial({ color: 0x806253, roughness: .84, metalness: .38 }),
      warning: new THREE.MeshStandardMaterial({ color: 0xdf994e, roughness: .68, metalness: .32 }),
      black: new THREE.MeshStandardMaterial({ color: 0x182226, roughness: .66, metalness: .42 }),
      cyan: new THREE.MeshStandardMaterial({ color: 0x6ef1e3, emissive: 0x1bb3aa, emissiveIntensity: 2.8, roughness: .22, metalness: .32 }),
      lamp: new THREE.MeshStandardMaterial({ color: 0xd9fff5, emissive: 0x76e6d0, emissiveIntensity: 3.8 }),
      drone: new THREE.MeshStandardMaterial({ color: 0x33383a, roughness: .34, metalness: .79 }),
      droneCore: new THREE.MeshStandardMaterial({ color: 0xf3815e, emissive: 0xd53820, emissiveIntensity: 3.2, roughness: .2 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0x9bc4c8, roughness: .13, metalness: .2, transparent: true, opacity: .43, clearcoat: 1 })
    };

    let ambientLight;
    let sunLight;
    let floorTexture;
    let worldSeed = 7;
    let snowPositions;
    let snowPointCloud;

    function rngFor(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function createSurfaceTexture(base, seed, lines) {
      const size = 512;
      const surface = document.createElement("canvas");
      surface.width = size;
      surface.height = size;
      const context = surface.getContext("2d");
      context.fillStyle = base;
      context.fillRect(0, 0, size, size);
      const random = rngFor(seed);
      for (let i = 0; i < 14500; i += 1) {
        const alpha = .018 + random() * .075;
        context.fillStyle = random() > .54 ? `rgba(255,255,255,${alpha})` : `rgba(30,46,48,${alpha})`;
        const w = .5 + random() * 4;
        const h = .5 + random() * 2.4;
        context.fillRect(random() * size, random() * size, w, h);
      }
      if (lines) {
        for (let i = 0; i < 35; i += 1) {
          const x = random() * size;
          context.strokeStyle = `rgba(19,31,34,${.04 + random() * .13})`;
          context.lineWidth = 1 + random() * 2;
          context.beginPath();
          context.moveTo(x, 0);
          context.lineTo(x + (random() - .5) * 8, size);
          context.stroke();
        }
      }
      const texture = new THREE.CanvasTexture(surface);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 4;
      surfaceTextures.push(texture);
      return texture;
    }

    function meshBox(parent, material, position, size, cast = true, receive = true) {
      const object = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
      object.position.set(position[0], position[1], position[2]);
      object.castShadow = cast;
      object.receiveShadow = receive;
      parent.add(object);
      worldObjects.push(object);
      return object;
    }

    function cylinder(parent, material, position, radiusTop, radiusBottom, height, segments = 12) {
      const object = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
      object.position.set(position[0], position[1], position[2]);
      object.castShadow = true;
      object.receiveShadow = true;
      parent.add(object);
      worldObjects.push(object);
      return object;
    }

    function addPointLight(parent, color, intensity, distance, position, decay = 2) {
      const lamp = new THREE.PointLight(color, intensity, distance, decay);
      lamp.position.set(position[0], position[1], position[2]);
      parent.add(lamp);
      return lamp;
    }

    function addContainer(x, z, material, width = 9, depth = 3.2, height = 3.1, rotation = 0) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = rotation;
      scene.add(group);
      meshBox(group, material, [0, height / 2, 0], [width, height, depth]);
      for (let i = 0; i <= 12; i += 1) {
        const lineX = -width / 2 + i * width / 12;
        meshBox(group, materials.metalLight, [lineX, height / 2, depth / 2 + .025], [.055, height - .1, .06], false);
      }
      meshBox(group, materials.metal, [0, height + .02, 0], [width + .16, .1, depth + .14]);
      meshBox(group, materials.snowBright, [0, height + .095, 0], [width - .12, .09, depth - .12], false);
      meshBox(group, materials.warning, [width / 2 - .35, .9, depth / 2 + .08], [.25, .6, .08], false);
      return group;
    }

    function addTower(x, z, height, seed) {
      const random = rngFor(seed);
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      scene.add(group);
      cylinder(group, materials.concreteDark, [0, height * .42, 0], .38, .62, height * .84, 8);
      cylinder(group, materials.metalLight, [0, height * .88, 0], .55, .4, .45, 10);
      cylinder(group, materials.metal, [0, height * .985, 0], .16, .16, .23, 8);
      for (let i = 0; i < 4; i += 1) {
        const angle = i * Math.PI / 2 + random() * .18;
        const strut = meshBox(group, materials.metal, [Math.cos(angle) * .53, height * .35, Math.sin(angle) * .53], [.12, height * .7, .12]);
        strut.rotation.z = Math.cos(angle) * -.23;
        strut.rotation.x = Math.sin(angle) * .23;
      }
      meshBox(group, materials.black, [0, height * .68, 0], [1.25, .14, 1.25]);
      cylinder(group, materials.lamp, [0, height + .2, 0], .22, .22, .26, 10);
      addPointLight(group, 0x9cf7ed, 3.8, 24, [0, height + .45, 0]);
    }

    function addWarehouse() {
      const building = new THREE.Group();
      scene.add(building);
      meshBox(building, materials.concreteDark, [0, -.11, 0], [17.6, .4, 13.7]);
      meshBox(building, materials.concrete, [0, 3.55, -6.5], [17.2, 7.2, .65]);
      meshBox(building, materials.concrete, [-8.4, 3.55, 0], [.65, 7.2, 13.5]);
      meshBox(building, materials.concrete, [8.4, 3.55, 0], [.65, 7.2, 13.5]);
      meshBox(building, materials.concrete, [-6.05, 3.55, 6.5], [4.6, 7.2, .65]);
      meshBox(building, materials.concrete, [6.05, 3.55, 6.5], [4.6, 7.2, .65]);
      meshBox(building, materials.concreteDark, [0, 7.15, 0], [17.6, .34, 13.7]);
      meshBox(building, materials.snowBright, [0, 7.37, 0], [17.45, .11, 13.55], false);
      meshBox(building, materials.metal, [-3.6, 7.4, -2.4], [.18, .38, 12.5]);
      meshBox(building, materials.metal, [3.6, 7.4, -2.4], [.18, .38, 12.5]);
      meshBox(building, materials.metal, [0, 7.4, -2.4], [7.3, .25, .18]);
      meshBox(building, materials.metal, [0, 7.4, 3.7], [7.3, .25, .18]);
      for (let i = 0; i < 5; i += 1) {
        const x = -6.8 + i * 3.4;
        meshBox(building, materials.metalLight, [x, 7.39, -6.08], [.18, .38, .2]);
        meshBox(building, materials.metalLight, [x, 7.39, 6.08], [.18, .38, .2]);
      }
      for (const x of [-4.25, 4.25]) {
        meshBox(building, materials.metalLight, [x, 4.7, 6.16], [.12, 4.9, .18]);
        meshBox(building, materials.warning, [x, 2.2, 6.19], [.38, .16, .11]);
      }
      const innerFloor = meshBox(building, materials.concrete, [0, .13, 0], [16.4, .14, 12.7], false);
      innerFloor.material = new THREE.MeshStandardMaterial({ color: 0x525b5b, roughness: .76, metalness: .2 });
      for (const x of [-4.8, 0, 4.8]) {
        const fixture = meshBox(building, materials.lamp, [x, 6.84, -.3], [1.6, .055, .16], false);
        fixture.material = materials.lamp;
        addPointLight(building, 0x9ff5e8, 31, 12, [x, 6.5, -.3]);
      }
      for (const z of [-3.2, 1.6]) {
        meshBox(building, materials.metal, [-6.9, 1.85, z], [1.3, 3.4, 1.4]);
        meshBox(building, materials.warning, [-6.9, 3.59, z], [1.36, .12, 1.47]);
        meshBox(building, materials.metal, [6.9, 1.45, z], [1.3, 2.6, 1.4]);
      }
      const display = meshBox(building, materials.cyan, [0, 2.2, -4.6], [3.4, .14, .06], false);
      display.material = new THREE.MeshStandardMaterial({ color: 0x6ef1e3, emissive: 0x30cab8, emissiveIntensity: 1.6, metalness: .3 });
      addPointLight(building, 0x57caba, 2.2, 10, [0, 2.7, -4]);
    }

    function addFacilityDetails() {
      addWarehouse();
      addContainer(-19, 5, materials.containerRust, 10, 3.2, 3.1, .08);
      addContainer(21, 2, materials.containerBlue, 9.5, 3.2, 3.1, -.06);
      addContainer(14, -25, materials.containerRust, 7.5, 3.2, 3.1, -.16);
      addContainer(-24, -7, materials.containerBlue, 7.5, 3.1, 3.1, .12);
      addContainer(-13.1, 18, materials.containerBlue, 4.8, 4.8, 3.2, .25);
      addContainer(14, 17, materials.containerRust, 5.2, 4.2, 3.2, -.28);
      addContainer(-29, 2, materials.containerBlue, 3.7, 3.7, 3.0, .18);

      for (const [x, z, y] of [[-24,-13,6.8],[25,-8,8.5],[1,24,7.2],[-39,0,9.5],[38,6,8.6]]) {
        addTower(x, z, y, worldSeed + Math.floor(x * 13 + z * 7));
      }

      for (const [x, z] of [[-13.1,18],[14,17],[-29,2],[23,-27],[-23,-24],[33,11],[-3,26]]) {
        const box = new THREE.Group();
        box.position.set(x, 0, z);
        box.rotation.y = ((x * 11 + z * 3) % 40) / 100;
        scene.add(box);
        meshBox(box, materials.concreteDark, [0, .8, 0], [2, 1.6, 2]);
        meshBox(box, materials.metal, [0, 1.65, 0], [1.85, .12, 1.85]);
        meshBox(box, materials.warning, [0, .48, 1.02], [1.1, .22, .06], false);
      }

      const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x65736f, roughness: .97, transparent: true, opacity: .53 });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 70), roadMaterial);
      road.rotation.x = -Math.PI / 2;
      road.position.set(-4, -.095, 0);
      scene.add(road);
      const road2 = new THREE.Mesh(new THREE.PlaneGeometry(62, 4.5), roadMaterial);
      road2.rotation.x = -Math.PI / 2;
      road2.position.set(1, -.092, 7);
      scene.add(road2);

      const icePatch = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), materials.ice);
      icePatch.rotation.x = -Math.PI / 2;
      icePatch.position.set(14, -.09, -34);
      scene.add(icePatch);
      const mountainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, flatShading: false });
      function createMountain(seed) {
        const segments = 28;
        const levels = [0, .13, .26, .4, .54, .67, .79, .89, .96];
        const random = rngFor(seed);
        const radius = 10 + random() * 9;
        const height = 17 + random() * 19;
        const phase = random() * Math.PI * 2;
        const rockColor = new THREE.Color(random() > .5 ? 0x647b80 : 0x778c8e);
        const snowColor = new THREE.Color(0xe4e9e3);
        const vertices = [];
        const colors = [];
        const indices = [];
        for (let layer = 0; layer < levels.length; layer += 1) {
          const progress = levels[layer];
          for (let segment = 0; segment < segments; segment += 1) {
            const angle = segment / segments * Math.PI * 2;
            const ridges = 1 + .11 * Math.sin(angle * 3 + phase) + .045 * Math.sin(angle * 7 + phase * .7);
            const localRadius = radius * (1 - progress * .97) * ridges;
            const peakShape = 1 + .12 * Math.sin(angle * 3 + phase) + .04 * Math.cos(angle * 5 + phase);
            vertices.push(Math.cos(angle) * localRadius, progress * height * peakShape, Math.sin(angle) * localRadius);
            const snow = Math.max(0, Math.min(1, (progress - (.54 + .08 * Math.sin(angle * 2 + phase))) * 2.5));
            const color = rockColor.clone().lerp(snowColor, snow);
            color.multiplyScalar(.94 + random() * .12);
            colors.push(color.r, color.g, color.b);
          }
        }
        const topIndex = vertices.length / 3;
        vertices.push(0, height * 1.08, 0);
        colors.push(snowColor.r, snowColor.g, snowColor.b);
        for (let layer = 0; layer < levels.length - 1; layer += 1) {
          for (let segment = 0; segment < segments; segment += 1) {
            const next = (segment + 1) % segments;
            const a = layer * segments + segment;
            const b = layer * segments + next;
            const c = (layer + 1) * segments + next;
            const d = (layer + 1) * segments + segment;
            indices.push(a, d, b, b, d, c);
          }
        }
        const lastLayer = (levels.length - 1) * segments;
        for (let segment = 0; segment < segments; segment += 1) {
          indices.push(lastLayer + segment, topIndex, lastLayer + (segment + 1) % segments);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return new THREE.Mesh(geometry, mountainMaterial);
      }
      for (let i = 0; i < 15; i += 1) {
        const x = -103 + i * 14.7;
        for (const side of [-1, 1]) {
          const seed = worldSeed + i * 19 + side * 71;
          const random = rngFor(seed);
          const mountain = createMountain(seed);
          mountain.position.set(x + (random() - .5) * 8, -1.7, side * (78 + random() * 20));
          mountain.rotation.y = random() * Math.PI;
          mountain.castShadow = true;
          scene.add(mountain);
        }
      }

      const random = rngFor(worldSeed + 107);
      const rockGeometries = [
        new THREE.DodecahedronGeometry(1, 1),
        new THREE.IcosahedronGeometry(1, 1)
      ];
      const rockMaterials = [
        new THREE.MeshStandardMaterial({ color: 0x7d8988, roughness: .94, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x98a5a1, roughness: .91, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x667775, roughness: .97, flatShading: true })
      ];
      for (let i = 0; i < 115; i += 1) {
        const x = (random() - .5) * 88;
        const z = (random() - .5) * 88;
        if (Math.hypot(x, z) < 11 || Math.hypot(x - EXTRACTION.x, z - EXTRACTION.z) < 7) continue;
        if (CORE_POSITIONS.some((point) => Math.hypot(x - point.x, z - point.z) < 3.2)) continue;
        const rock = new THREE.Mesh(rockGeometries[i % rockGeometries.length], rockMaterials[i % rockMaterials.length]);
        const scale = .25 + random() * 1.25;
        rock.scale.set(scale * (1.1 + random() * .9), scale * (.35 + random() * .55), scale * (.75 + random() * .9));
        rock.position.set(x, -.02 + rock.scale.y * .54, z);
        rock.rotation.set(random() * .25, random() * Math.PI, random() * .22);
        rock.castShadow = scale > .8;
        rock.receiveShadow = true;
        scene.add(rock);
      }

      const pipeMat = materials.metalLight;
      for (const [x, z, length, rotation] of [[-10.2,-2.8,12,Math.PI / 2],[-10.2,3.8,10,Math.PI / 2],[9.2,-4,10,Math.PI / 2],[18,8,7,0],[-27,8,7,0]]) {
        const pipe = cylinder(scene, pipeMat, [x, 1.15, z], .13, .13, length, 10);
        pipe.rotation.y = rotation;
        pipe.rotation.x = Math.PI / 2;
        for (const end of [-1, 1]) {
          const ring = cylinder(scene, materials.warning, [x + Math.sin(rotation) * length * .49 * end, 1.15, z + Math.cos(rotation) * length * .49 * end], .2, .2, .11, 10);
          ring.rotation.x = Math.PI / 2;
        }
      }
    }

    function addGround() {
      floorTexture = createSurfaceTexture("#d1d9d3", worldSeed, false);
      floorTexture.repeat.set(18, 18);
      const terrainGeometry = new THREE.PlaneGeometry(240, 240, 128, 128);
      const positions = terrainGeometry.attributes.position;
      const colors = [];
      const random = rngFor(worldSeed);
      for (let i = 0; i < positions.count; i += 1) {
        const x = positions.getX(i);
        const z = positions.getY(i);
        const drift = Math.sin(x * .17 + worldSeed) * .17 + Math.cos(z * .13) * .16 + Math.sin((x + z) * .09) * .2;
        positions.setZ(i, drift);
        const variation = .91 + random() * .1;
        colors.push(variation, variation * 1.015, variation * 1.01);
      }
      terrainGeometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      terrainGeometry.computeVertexNormals();
      const groundMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, color: 0xffffff, roughness: .91, metalness: .025, vertexColors: true });
      const ground = new THREE.Mesh(terrainGeometry, groundMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -.13;
      ground.receiveShadow = true;
      scene.add(ground);
      worldObjects.push(ground);
      const groundBase = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), materials.snow);
      groundBase.rotation.x = -Math.PI / 2;
      groundBase.position.y = -1;
      scene.add(groundBase);
      const slab = new THREE.Mesh(new THREE.CircleGeometry(5.2, 48), new THREE.MeshStandardMaterial({ color: 0x34444a, roughness: .82, metalness: .24 }));
      slab.rotation.x = -Math.PI / 2;
      slab.position.set(EXTRACTION.x, -.04, EXTRACTION.z);
      scene.add(slab);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5, .15, 10, 48), materials.cyan);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(EXTRACTION.x, .1, EXTRACTION.z);
      scene.add(ring);
      const padLine = new THREE.Mesh(new THREE.TorusGeometry(3.35, .045, 6, 48), materials.metalLight);
      padLine.rotation.x = Math.PI / 2;
      padLine.position.set(EXTRACTION.x, .13, EXTRACTION.z);
      scene.add(padLine);
      for (let i = 0; i < 4; i += 1) {
        const angle = i * Math.PI / 2;
        const beacon = meshBox(scene, materials.cyan, [EXTRACTION.x + Math.cos(angle) * 4.35, .35, EXTRACTION.z + Math.sin(angle) * 4.35], [.32, .7, .32]);
        addPointLight(scene, 0x70eddf, 2, 7, [beacon.position.x, 1.2, beacon.position.z]);
      }
      const console = new THREE.Group();
      console.position.set(EXTRACTION.x + 5.9, 0, EXTRACTION.z - 1.1);
      scene.add(console);
      meshBox(console, materials.metal, [0, .68, 0], [.72, 1.36, .57]);
      meshBox(console, materials.cyan, [0, 1.05, .3], [.49, .43, .06], false);
      addPointLight(console, 0x72dfd2, 2, 5, [0, 1.4, .9]);
      addPointLight(scene, 0x56cfc0, 9, 18, [EXTRACTION.x, 4, EXTRACTION.z]);
    }

    function addSky() {
      const skyCanvas = document.createElement("canvas");
      skyCanvas.width = 1024;
      skyCanvas.height = 512;
      const context = skyCanvas.getContext("2d");
      const gradient = context.createLinearGradient(0, 0, 0, skyCanvas.height);
      gradient.addColorStop(0, "#526d83");
      gradient.addColorStop(.31, "#78929f");
      gradient.addColorStop(.55, "#b8c8ca");
      gradient.addColorStop(.77, "#d5dcd7");
      gradient.addColorStop(1, "#a9b8b7");
      context.fillStyle = gradient;
      context.fillRect(0, 0, skyCanvas.width, skyCanvas.height);
      const random = rngFor(worldSeed + 157);
      for (let i = 0; i < 180; i += 1) {
        const x = random() * skyCanvas.width;
        const y = 55 + random() * 210;
        const radius = 28 + random() * 150;
        const alpha = .025 + random() * .055;
        const cloud = context.createRadialGradient(x, y, 0, x, y, radius);
        cloud.addColorStop(0, `rgba(246,250,247,${alpha})`);
        cloud.addColorStop(.5, `rgba(230,239,237,${alpha * .54})`);
        cloud.addColorStop(1, "rgba(228,238,238,0)");
        context.fillStyle = cloud;
        context.fillRect(x - radius, y - radius * .4, radius * 2, radius * .8);
      }
      const texture = new THREE.CanvasTexture(skyCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      surfaceTextures.push(texture);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(440, 48, 32),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, depthWrite: false, fog: false })
      );
      dome.renderOrder = -10;
      scene.add(dome);
    }

    function makeSnow() {
      const count = 1250;
      snowPositions = new Float32Array(count * 3);
      const random = rngFor(worldSeed + 87);
      for (let i = 0; i < count; i += 1) {
        snowPositions[i * 3] = (random() - .5) * 94;
        snowPositions[i * 3 + 1] = 3 + random() * 24;
        snowPositions[i * 3 + 2] = (random() - .5) * 94;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
      const material = new THREE.PointsMaterial({ color: 0xf4fbfa, size: .075, transparent: true, opacity: .62, depthWrite: false });
      snowPointCloud = new THREE.Points(geometry, material);
      scene.add(snowPointCloud);
    }

    function resetWorld(seed) {
      worldSeed = seed >>> 0 || 7;
      for (const child of [...scene.children]) {
        if (child !== camera) scene.remove(child);
      }
      scene.add(camera);
      worldObjects.length = 0;
      surfaceTextures.forEach((texture) => texture.dispose());
      surfaceTextures.length = 0;
      visualPlayers.clear();
      visualDrones.clear();
      visualCores.clear();
      visualSupplies.clear();
      scene.background = new THREE.Color(0xb9cbd0);
      scene.fog = new THREE.FogExp2(0xc0cfd1, .0105);
      ambientLight = new THREE.HemisphereLight(0xe4f1ef, 0x4f6162, 2.05);
      scene.add(ambientLight);
      sunLight = new THREE.DirectionalLight(0xffedcd, 3.4);
      sunLight.position.set(-28, 47, -32);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.left = -48;
      sunLight.shadow.camera.right = 48;
      sunLight.shadow.camera.top = 48;
      sunLight.shadow.camera.bottom = -48;
      sunLight.shadow.bias = -.00035;
      sunLight.shadow.normalBias = .025;
      scene.add(sunLight);
      const sunlight = new THREE.DirectionalLight(0xc4e2eb, 1.3);
      sunlight.position.set(37, 19, 26);
      scene.add(sunlight);
      for (const [material, base, textureSeed, repeatX, lines] of [
        [materials.concrete, "#596568", 19, 2, false],
        [materials.concreteDark, "#303a3e", 27, 2, false],
        [materials.metal, "#53646a", 39, 3, true],
        [materials.metalLight, "#879494", 43, 2, true],
        [materials.containerBlue, "#3e5a62", 59, 2, true],
        [materials.containerRust, "#765a4c", 61, 2, true]
      ]) {
        material.map = createSurfaceTexture(base, worldSeed + textureSeed, lines);
        material.map.repeat.set(repeatX, repeatX);
        material.needsUpdate = true;
      }
      addSky();
      addGround();
      addFacilityDetails();
      makeSnow();
      if (gameState) {
        gameState.players.forEach(addPlayerVisual);
        gameState.drones.forEach(addDroneVisual);
        gameState.cores.forEach(addCoreVisual);
        gameState.supplies.forEach(addSupplyVisual);
      }
      camera.position.set(43, 26, 47);
      camera.lookAt(0, 1, 0);
    }

    function createFirstPersonRig() {
      const rig = new THREE.Group();
      rig.position.set(.55, -.57, -.94);
      rig.scale.setScalar(.68);
      camera.add(rig);
      const gunBody = meshBox(rig, materials.drone, [0, -.015, 0], [.21, .22, .58]);
      gunBody.material = new THREE.MeshStandardMaterial({ color: 0x273337, roughness: .4, metalness: .77 });
      meshBox(rig, materials.metalLight, [0, .11, .04], [.24, .07, .48]);
      meshBox(rig, materials.black, [0, -.16, .15], [.115, .2, .16]);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.047, .056, .45, 12), materials.metal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, .02, -.43);
      rig.add(barrel);
      meshBox(rig, materials.cyan, [0, .04, -.12], [.16, .045, .18], false);
      meshBox(rig, materials.black, [0, .105, -.2], [.035, .035, .12]);
      for (const side of [-1, 1]) {
        const rail = meshBox(rig, materials.metalLight, [side * .112, .02, -.03], [.024, .04, .47]);
        rail.material = materials.metalLight;
      }
      const armMaterial = new THREE.MeshStandardMaterial({ color: 0x829b98, roughness: .72, metalness: .14 });
      const gloveMaterial = new THREE.MeshStandardMaterial({ color: 0x253438, roughness: .58, metalness: .3 });
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.085, .4, 4, 8), armMaterial);
      arm.position.set(-.23, -.22, .12);
      arm.rotation.z = .92;
      rig.add(arm);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(.16, .115, .15), gloveMaterial);
      hand.position.set(-.05, -.13, -.03);
      rig.add(hand);
      const muzzle = new THREE.PointLight(0xffcc88, 0, 5);
      muzzle.position.set(0, .02, -.8);
      rig.add(muzzle);
      rig.userData.muzzle = muzzle;
      rig.userData.kick = 0;
      camera.userData.weaponRig = rig;
      return rig;
    }

    function animateFirstPersonRig(dt) {
      const rig = camera.userData.weaponRig;
      if (!rig) return;
      const me = findPlayer(localId);
      const moving = me && (Math.abs(me.input?.forward || 0) + Math.abs(me.input?.strafe || 0) > .1);
      rig.position.y = -.57 + (moving ? Math.sin((gameState?.tick || 0) * 9) * .008 : 0);
      rig.position.x = .55 + (moving ? Math.cos((gameState?.tick || 0) * 4.5) * .007 : 0);
      rig.userData.kick = Math.max(0, rig.userData.kick - dt * 4.5);
      rig.position.z = -.94 + rig.userData.kick * .1;
      rig.rotation.x = -rig.userData.kick * .14;
      if (me?.input?.fire && me.fireCooldown > .12) {
        rig.userData.kick = .45;
        rig.userData.muzzle.intensity = 4 + Math.random() * 4;
      } else {
        rig.userData.muzzle.intensity *= .35;
      }
      rig.visible = Boolean(me?.alive && !me.extracted);
    }

    function createLabel(text, color) {
      const labelCanvas = document.createElement("canvas");
      labelCanvas.width = 512;
      labelCanvas.height = 96;
      const context = labelCanvas.getContext("2d");
      context.fillStyle = "rgba(10,20,24,.76)";
      context.roundRect(2, 7, 508, 82, 12);
      context.fill();
      context.fillStyle = color;
      context.font = "700 36px Arial, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text.slice(0, 22).toUpperCase(), 256, 49);
      const texture = new THREE.CanvasTexture(labelCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      sprite.scale.set(3.3, .62, 1);
      return sprite;
    }

    function makePlayerVisual(player) {
      const group = new THREE.Group();
      const color = new THREE.Color(player.color || PLAYER_COLORS[0]);
      const suit = new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: .13 });
      const suitDark = new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(.48), roughness: .79, metalness: .19 });
      const pack = new THREE.MeshStandardMaterial({ color: 0x303e43, roughness: .82, metalness: .25 });
      const body = new THREE.Group();
      group.add(body);
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.29, .55, 4, 8), suit);
      torso.position.y = 1.04;
      torso.castShadow = true;
      torso.receiveShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 14, 12), new THREE.MeshStandardMaterial({ color: 0xb9c6c1, roughness: .55, metalness: .22 }));
      head.position.y = 1.62;
      head.castShadow = true;
      body.add(head);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(.187, 14, 10, 0, Math.PI * 2, 0, Math.PI * .54), new THREE.MeshPhysicalMaterial({ color: 0x80e9e1, emissive: 0x146d71, emissiveIntensity: .65, metalness: .74, roughness: .14, clearcoat: 1 }));
      visor.position.set(0, 1.65, -.095);
      visor.rotation.x = -.22;
      body.add(visor);
      const backpack = new THREE.Mesh(new THREE.BoxGeometry(.37, .49, .24), pack);
      backpack.position.set(0, 1.14, .32);
      backpack.castShadow = true;
      body.add(backpack);
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.095, .39, 3, 6), suitDark);
        arm.position.set(side * .38, 1.03, -.06);
        arm.rotation.z = side * -.16;
        body.add(arm);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .43, 3, 6), suitDark);
        leg.position.set(side * .15, .41, 0);
        body.add(leg);
        const boot = new THREE.Mesh(new THREE.BoxGeometry(.24, .12, .35), materials.black);
        boot.position.set(side * .15, .12, -.07);
        body.add(boot);
      }
      const light = new THREE.Mesh(new THREE.SphereGeometry(.047, 8, 8), materials.cyan);
      light.position.set(0, 1.18, -.35);
      body.add(light);
      const nameTag = createLabel(player.name || "ÉQUIPE", `#${new THREE.Color(player.color || PLAYER_COLORS[0]).getHexString()}`);
      nameTag.position.y = 2.35;
      group.add(nameTag);
      scene.add(group);
      visualPlayers.set(player.id, { group, body, nameTag, oldX: player.x, oldZ: player.z, targetX: player.x, targetZ: player.z });
    }

    function addPlayerVisual(player) {
      if (!visualPlayers.has(player.id)) makePlayerVisual(player);
    }

    function addDroneVisual(drone) {
      if (visualDrones.has(drone.id)) return;
      const group = new THREE.Group();
      const main = new THREE.Mesh(new THREE.SphereGeometry(.53, 18, 14), materials.drone);
      main.scale.set(1.35, .68, 1);
      main.castShadow = true;
      group.add(main);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(.18, .34, .3, 8), materials.black);
      lower.position.y = -.29;
      group.add(lower);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.145, 12, 12), materials.droneCore);
      eye.position.set(0, -.05, -.47);
      group.add(eye);
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(.82, .075, .1), materials.metal);
        arm.position.x = side * .63;
        group.add(arm);
        const rotor = new THREE.Group();
        rotor.position.set(side * 1.08, .02, 0);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .12, 8), materials.black);
        rotor.add(hub);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(.78, .025, .09), materials.metalLight);
        rotor.add(blade);
        const blade2 = blade.clone();
        blade2.rotation.y = Math.PI / 2;
        rotor.add(blade2);
        group.add(rotor);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 8), materials.droneCore);
        lamp.position.set(side * .64, .02, .12);
        group.add(lamp);
      }
      const glow = addPointLight(group, 0xff694e, 1.7, 8, [0, -.25, -.45]);
      group.userData.glow = glow;
      scene.add(group);
      visualDrones.set(drone.id, { group, lastX: drone.x, lastZ: drone.z, targetX: drone.x, targetZ: drone.z, lastDamage: drone.hp });
    }

    function addCoreVisual(core) {
      if (visualCores.has(core.id)) return;
      const group = new THREE.Group();
      group.position.set(core.x, 0, core.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, .32, 12), materials.concreteDark);
      base.position.y = .16;
      group.add(base);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.63, 1), materials.cyan);
      crystal.position.y = 1.08;
      crystal.scale.set(.7, 1.35, .7);
      crystal.castShadow = true;
      group.add(crystal);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.92, .045, 8, 32), materials.cyan);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = .52;
      group.add(ring);
      addPointLight(group, 0x54f1e4, 3.5, 9, [0, 1.2, 0]);
      scene.add(group);
      visualCores.set(core.id, { group, crystal, ring, x: core.x, z: core.z });
    }

    function addSupplyVisual(supply) {
      if (visualSupplies.has(supply.id)) return;
      const group = new THREE.Group();
      group.position.set(supply.x, 0, supply.z);
      meshBox(group, materials.concreteDark, [0, .48, 0], [1.25, .96, .95]);
      meshBox(group, materials.metal, [0, 1.01, 0], [1.3, .12, 1]);
      meshBox(group, materials.warning, [0, .51, .5], [.58, .34, .055], false);
      for (const x of [-.49, .49]) {
        cylinder(group, materials.metalLight, [x, .99, 0], .065, .065, 1.05, 8).rotation.z = Math.PI / 2;
      }
      scene.add(group);
      visualSupplies.set(supply.id, { group, x: supply.x, z: supply.z });
    }

    function emptyGameState(seed, roomPlayers) {
      const random = rngFor(seed);
      const players = roomPlayers.map((info, index) => {
        const px = -36 + index * 2.2;
        const pz = -35 + index % 2 * 2.2;
        return {
          id: info.id, name: info.name, x: px, z: pz, yaw: Math.atan2(-(-29 - px), -(-25 - pz)),
          health: 100, stamina: 100, ammo: 18, reserve: 72, score: 0,
          alive: true, extracted: false, connected: true, color: PLAYER_COLORS[index % PLAYER_COLORS.length],
          input: { forward: 0, strafe: 0, yaw: 0, pitch: 0, sprint: false, fire: false, interact: false },
          fireCooldown: 0, reloadTimer: 0, prevInteract: false, reviveTimer: 0,
          damageCooldown: 0, kills: 0
        };
      });
      const drones = [
        { x: -1, z: -1 }, { x: 23, z: -1 }, { x: -22, z: 21 }
      ].map((position, index) => ({
        id: `drone-${index + 1}`, x: position.x, z: position.z, yaw: random() * Math.PI * 2,
        hp: 100, alive: true, attackCooldown: 0, bob: random() * Math.PI * 2
      }));
      return {
        seed, players, drones,
        cores: CORE_POSITIONS.map((position, index) => ({ id: `core-${index + 1}`, x: position.x, z: position.z, collected: false })),
        supplies: SUPPLY_POSITIONS.map((position, index) => ({ id: `supply-${index + 1}`, x: position.x, z: position.z, open: false })),
        timeLeft: MISSION_SECONDS, phase: "playing", finished: false, victory: false, finishReason: "",
        tick: 0, impact: 0, totalKills: 0
      };
    }

    function createAudio() {
      if (!soundEnabled) return null;
      try {
        if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === "suspended") audioContext.resume();
        return audioContext;
      } catch {
        soundEnabled = false;
        return null;
      }
    }

    function beep(frequency, duration, volume = .045, shape = "sine", endFrequency = frequency) {
      const context = createAudio();
      if (!context) return;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(28, endFrequency), context.currentTime + duration);
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    }

    function playSound(type) {
      if (!soundEnabled) return;
      if (type === "shot") beep(160, .095, .028, "sawtooth", 48);
      if (type === "hit") beep(480, .12, .045, "triangle", 260);
      if (type === "core") { beep(490, .21, .04, "sine", 850); setTimeout(() => beep(780, .2, .03, "sine", 1120), 95); }
      if (type === "damage") beep(120, .25, .065, "sawtooth", 54);
      if (type === "extract") { beep(390, .46, .06, "sine", 880); setTimeout(() => beep(650, .5, .045, "sine", 1170), 190); }
      if (type === "reload") beep(220, .16, .023, "square", 170);
    }

    function escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      })[char]);
    }

    function randomCode() {
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
    }

    function playerName() {
      const name = $("player-name")?.value?.trim().replace(/\s+/g, " ").slice(0, 18);
      if (name) {
        try { localStorage.setItem("silex-player-name", name); } catch { /* Storage is optional. */ }
      }
      return name || "Éclaireur";
    }

    function setOverlay(markup, nextScreen) {
      screen = nextScreen;
      overlayContent.innerHTML = markup;
      overlay.hidden = false;
      hud.hidden = true;
      if (screen === "home" || screen === "setup" || screen === "lobby") {
        $("connection-label").textContent = "SIGNAL STABLE";
      }
    }

    function nameField() {
      let savedName = "";
      try { savedName = localStorage.getItem("silex-player-name") || ""; } catch { /* Storage is optional. */ }
      return `<label class="form-label" for="player-name">IDENTIFIANT D’ESCOUADE</label>
        <input class="player-input" id="player-name" maxlength="18" autocomplete="nickname" placeholder="Nom d’agent" value="${escapeHTML(savedName)}">`;
    }

    function showHome() {
      setOverlay(`<p class="eyebrow">RAPPORT DE MISSION · K-07 · 06:42</p>
        <h1 class="hero-title">SILEX<span>LA DERNIÈRE EXTRACTION</span></h1>
        <p class="intro">L’avant-poste s’est tu il y a onze heures. Les drones de sécurité, eux, n’ont pas reçu le mémo. Récupérez les quatre noyaux de données. Le blizzard arrive.</p>
        <div class="feature-line"><span><i class="feature-dot"></i> FPS 3D</span><span><i class="feature-dot"></i> SOLO & COOP</span><span><i class="feature-dot"></i> 4 ÉCLAIREURS</span></div>
        ${nameField()}
        <div class="primary-actions"><button class="button button-primary" data-action="solo">▶ &nbsp; DÉPLOYER EN SOLO</button><button class="button button-outline" data-action="coop">ESCOUADE &nbsp; +</button></div>
        <p class="form-error">${escapeHTML(overlayMessage)}</p>`, "home");
    }

    function showSetup() {
      setOverlay(`<p class="eyebrow">OPÉRATIONS MULTIJOUEUR</p>
        <h1 class="hero-title" style="font-size:clamp(54px,7vw,80px)">EN ESCOUADE<span>PERSONNE NE RESTE DERRIÈRE.</span></h1>
        <p class="intro">Jusqu’à quatre agents dans la même expédition. Partage le lien du salon, synchronisez vos horloges et couvrez vos arrières.</p>
        ${nameField()}
        <div class="mode-grid">
          <button class="mode-tile" data-action="host"><span class="mode-title">CRÉER UN SALON</span><span class="mode-copy">Deviens chef d’escouade. Partage le code avec tes amis.</span></button>
          <div class="mode-tile"><span class="mode-title">REJOINDRE L’ÉQUIPE</span><div class="join-row"><input id="room-code" class="room-input" maxlength="6" placeholder="CODE" autocomplete="off" value="${escapeHTML(new URLSearchParams(location.search).get("salon") || "")}"><button class="button button-primary" style="min-height:40px;padding:0 10px" data-action="join">REJOINDRE</button></div></div>
        </div>
        <p class="form-error" role="status">${escapeHTML(overlayMessage)}</p>
        <button class="back-button" data-action="home">← &nbsp; RETOUR AU MENU</button>`, "setup");
    }

    function showLobby() {
      if (!network?.room) return showSetup();
      const members = network.room.players;
      const url = new URL(location.href);
      url.searchParams.set("salon", network.room.code);
      setOverlay(`<p class="eyebrow">${network.isHost ? "CANAL SÉCURISÉ · HÔTE DE L’ESCOUADE" : "CANAL SÉCURISÉ · CONNECTÉ"}</p>
        <h1 class="hero-title" style="font-size:clamp(54px,7vw,80px)">${network.isHost ? "RASSEMBLEMENT" : "EN ATTENTE"}<span>BRIEFING AVANT LE BLIZZARD</span></h1>
        <p class="intro">${network.isHost ? "Transmets le code ou le lien. Votre mission sera identique : même carte, même minute, quatre noyaux." : "Tu as rejoint l’escouade. Garde cet onglet ouvert : l’hôte lance la mission."}</p>
        ${network.isHost ? `<div class="room-code">${escapeHTML(network.room.code)}</div><button class="back-button" data-action="copy-link">COPIER LE LIEN D’INVITATION ↗</button>` : ""}
        <ul class="player-list">${members.map((player, index) => `<li><span>${index === 0 ? "◆" : "◇"} &nbsp; ${escapeHTML(player.name)}</span><span class="player-state">${player.connected === false ? "SIGNAL PERDU" : index === 0 ? "CHEF D’ESCOUADE" : "PRÊT"}</span></li>`).join("")}</ul>
        ${network.isHost ? `<button class="button button-primary" data-action="start" ${members.length < 2 ? "" : ""}>▶ &nbsp; ${members.length > 1 ? "LANCER L’EXPÉDITION" : "PARTIR EN SOLO"}</button><p class="form-error">Jusqu’à ${MAX_PLAYERS} agents · Tu peux partir maintenant ou attendre ton escouade.</p>` : ""}
        <p class="form-error" role="status">${escapeHTML(overlayMessage)}</p>
        <button class="back-button" data-action="leave">← &nbsp; QUITTER LE SALON</button>`, "lobby");
    }

    function showReady() {
      setOverlay(`<p class="eyebrow">LIAISON ÉTABLIE · ${escapeHTML(network?.room?.code || "")}</p>
        <h1 class="hero-title" style="font-size:clamp(60px,8vw,95px)">DERNIÈRE<span>VÉRIFICATION</span></h1>
        <p class="intro">Briefing reçu. Les quatre balises sont actives, les signatures hostiles aussi. Clique pour entrer dans la zone et activer les commandes.</p>
        <button class="button button-primary" data-action="enter">ENTRER DANS LA ZONE &nbsp; →</button>
        <p class="form-error">Le chef d’escouade garde la radio ouverte jusqu’à l’évacuation.</p>`, "ready");
    }

    function showPause() {
      const me = findPlayer(localId);
      const extracted = me?.extracted;
      setOverlay(`<p class="eyebrow">SILEX FIELD SYSTEMS · ${network?.room?.code ? `SALON ${escapeHTML(network.room.code)}` : "MISSION LOCALE"}</p>
        <h1 class="hero-title" style="font-size:82px">${extracted ? "EXTRAIT" : me?.alive ? "PAUSE RADIO" : "SIGNAL PERDU"}<span>${network?.isHost && network?.room?.players?.length > 1 ? "L’ESCOUADE CONTINUE SANS TOI" : "LE BLIZZARD N’ATTEND PAS"}</span></h1>
        <p class="intro">${extracted ? "La navette t’a récupéré. L’escouade peut toujours atteindre le point d’extraction." : me?.alive ? "Reprends la mission quand tu es prêt. Fermer cette page coupe ta liaison avec l’escouade." : "Ton agent est hors combat. Tu peux observer le reste de l’expédition."}</p>
        <button class="button button-primary" data-action="resume">${me?.alive && !extracted ? "REPRENDRE LA MISSION" : "OBSERVER L’ESCOUADE"}</button>
        ${network?.isHost ? `<button class="back-button" data-action="home">TERMINER LA MISSION</button>` : ""}`, "pause");
    }

    function showResult() {
      if (!gameState) return showHome();
      const players = [...gameState.players].sort((a, b) => Number(b.extracted) - Number(a.extracted) || b.kills - a.kills || b.health - a.health);
      const survivors = players.filter((player) => player.extracted).length;
      const reason = gameState.finishReason || (gameState.victory ? "Mission accomplie" : "Fenêtre d’évacuation fermée");
      setOverlay(`<p class="eyebrow">${gameState.victory ? "MISSION ACCOMPLIE" : "MISSION TERMINÉE"} · ${escapeHTML(reason.toUpperCase())}</p>
        <h1 class="hero-title" style="font-size:clamp(64px,9vw,100px)">${gameState.victory ? "EXTRACTION" : "SIGNAL PERDU"}<span>${gameState.victory ? "L’ESCOUADE EST RENTRÉE." : "L’AVANT-POSTE RESTE SILENCIEUX."}</span></h1>
        <p class="intro">${survivors} agent${survivors === 1 ? "" : "s"} extrait${survivors === 1 ? "" : "s"} sur ${players.length}. ${gameState.cores.filter((core) => core.collected).length}/${TOTAL_CORES} noyaux récupérés. ${gameState.totalKills} drone${gameState.totalKills === 1 ? "" : "s"} neutralisé${gameState.totalKills === 1 ? "" : "s"}.</p>
        <ul class="score-list">${players.map((player, index) => `<li><span class="score-rank">0${index + 1}</span><strong>${escapeHTML(player.name)}${player.id === localId ? " · TOI" : ""}</strong><span>${player.extracted ? "EXTRAIT" : player.alive ? `${player.kills} DRONES` : "PERDU"}</span></li>`).join("")}</ul>
        <div class="primary-actions"><button class="button button-primary" data-action="home">RETOUR AU MENU</button>${network?.isHost ? `<button class="button button-outline" data-action="replay">NOUVELLE MISSION</button>` : ""}</div>`, "result");
    }

    function setToast(message, duration = 2400) {
      lastToast = message;
      toastUntil = performance.now() + duration;
      $("toast").textContent = message;
      $("toast").classList.add("visible");
    }

    function clearWorldActors() {
      for (const map of [visualPlayers, visualDrones, visualCores, visualSupplies]) {
        for (const item of map.values()) scene.remove(item.group);
        map.clear();
      }
    }

    function beginMission(seed, roomPlayers, isHost) {
      clearWorldActors();
      gameState = emptyGameState(seed, roomPlayers);
      localId = network?.playerId || "solo";
      network.isHost = isHost;
      network.started = true;
      extractSoundPlayed = false;
      lastLocalHealth = 100;
      resetWorld(seed);
      localYaw = findPlayer(localId)?.yaw || 0;
      localPitch = 0;
      for (const key of ["forward", "back", "left", "right", "sprint", "fire"]) keys.delete(key);
      refreshRoster();
      if (isHost) enterGame(true);
      else showReady();
    }

    function beginSolo() {
      overlayMessage = "";
      network = {
        peer: null, connections: {}, room: { code: "", players: [] },
        isHost: true, playerId: "solo", started: false, solo: true
      };
      network.room.players = [{ id: "solo", name: playerName(), connected: true }];
      const seed = crypto.getRandomValues(new Uint32Array(1))[0];
      beginMission(seed, network.room.players, true);
    }

    function beginHosting() {
      if (!window.Peer) {
        overlayMessage = "Le service multijoueur n’est pas disponible. Le mode solo reste accessible.";
        return showSetup();
      }
      overlayMessage = "Connexion au canal sécurisé…";
      showSetup();
      const code = randomCode();
      const peer = new Peer(`silex${code.toLowerCase()}`, { debug: 0 });
      network = {
        peer, connections: {}, playerId: `silex${code.toLowerCase()}`,
        isHost: true, room: { code, players: [] }, started: false, solo: false
      };
      network.room.players.push({ id: network.playerId, name: playerName(), connected: true });
      peer.on("open", () => { overlayMessage = ""; showLobby(); });
      peer.on("connection", (connection) => {
        connection.on("data", (message) => receiveHostMessage(connection, message));
        connection.on("close", () => handleDisconnect(connection.peer));
        connection.on("error", () => handleDisconnect(connection.peer));
        connection.on("open", () => {
          if (!network || !network.isHost) return;
          const member = network.room.players.find((player) => player.id === connection.peer);
          if (member) member.connected = true;
          network.connections[connection.peer] = connection;
          broadcast({ type: "room", room: network.room });
          if (screen === "lobby") showLobby();
        });
      });
      peer.on("error", (error) => {
        const message = error.type === "unavailable-id" ? "Ce code est déjà utilisé. Crée un autre salon."
          : error.type === "network" ? "Connexion impossible au service réseau. Réessaie."
          : `Impossible d’ouvrir le salon (${escapeHTML(error.type || "erreur")}).`;
        if (screen !== "home") {
          overlayMessage = message;
          network = null;
          showSetup();
        }
      });
    }

    function beginJoin() {
      if (!window.Peer) {
        overlayMessage = "Le service multijoueur n’est pas disponible. Essaie le mode solo.";
        return showSetup();
      }
      const code = ($("room-code")?.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length !== 6) {
        overlayMessage = "Saisis le code à 6 caractères envoyé par ton ami.";
        return showSetup();
      }
      const peer = new Peer({ debug: 0 });
      network = { peer, connections: {}, playerId: "", isHost: false, room: { code, players: [] }, started: false, solo: false };
      overlayMessage = "Recherche de l’escouade…";
      showSetup();
      peer.on("open", (id) => {
        if (!network) return;
        network.playerId = id;
        const connection = peer.connect(`silex${code.toLowerCase()}`, { reliable: true });
        network.connection = connection;
        connection.on("open", () => connection.send({ type: "join", name: playerName() }));
        connection.on("data", receiveGuestMessage);
        connection.on("close", () => {
          if (screen === "game" || screen === "pause") {
            setToast("Liaison radio interrompue. La mission continue en mode observateur.", 5000);
            $("connection-label").textContent = "LIAISON PERDUE";
          } else if (screen !== "home") {
            overlayMessage = "La liaison avec l’hôte a été perdue.";
            network = null;
            showSetup();
          }
        });
      });
      peer.on("error", (error) => {
        overlayMessage = error.type === "peer-unavailable" ? "Ce salon n’existe pas ou l’hôte a quitté."
          : error.type === "network" ? "Le service réseau ne répond pas. Vérifie ta connexion."
          : `Connexion interrompue (${escapeHTML(error.type || "erreur")}).`;
        network = null;
        if (screen !== "home") showSetup();
      });
    }

    function receiveHostMessage(connection, message) {
      if (!network || !message || typeof message !== "object") return;
      if (message.type === "join") {
        const existing = network.room.players.find((player) => player.id === connection.peer);
        if (!existing && (network.started || network.room.players.length >= MAX_PLAYERS)) {
          connection.send({ type: "reject", reason: network.started ? "La mission a déjà commencé." : "L’escouade est complète." });
          connection.close();
          return;
        }
        if (!existing) network.room.players.push({
          id: connection.peer,
          name: String(message.name || "Éclaireur").replace(/[<>]/g, "").slice(0, 18) || "Éclaireur",
          connected: true
        });
        connection.send({ type: "room", room: network.room });
        if (network.started && gameState) {
          connection.send({ type: "start", seed: gameState.seed, state: gameState });
        }
        broadcast({ type: "room", room: network.room });
        if (screen === "lobby") showLobby();
        return;
      }
      if (message.type === "input" && network.started && gameState) {
        const player = findPlayer(connection.peer);
        if (!player || !player.connected || !player.alive || player.extracted) return;
        const input = message.input || {};
        player.input = {
          forward: clampNumber(input.forward, -1, 1),
          strafe: clampNumber(input.strafe, -1, 1),
          yaw: clampNumber(input.yaw, -Math.PI * 4, Math.PI * 4),
          pitch: clampNumber(input.pitch, -1.2, 1.2),
          sprint: Boolean(input.sprint), fire: Boolean(input.fire),
          interact: Boolean(input.interact)
        };
      }
    }

    function receiveGuestMessage(message) {
      if (!network || !message || typeof message !== "object") return;
      if (message.type === "reject") {
        overlayMessage = String(message.reason || "Impossible de rejoindre l’escouade.");
        network?.connection?.close();
        network = null;
        return showSetup();
      }
      if (message.type === "room" && message.room) {
        network.room = message.room;
        if (screen === "setup") {
          overlayMessage = "";
          showLobby();
        } else if (screen === "lobby") {
          showLobby();
        }
        return;
      }
      if (message.type === "start" && message.state) {
        network.room = message.room || network.room;
        network.isHost = false;
        network.started = true;
        gameState = message.state;
        localId = network.playerId;
        resetWorld(message.seed || gameState.seed);
        refreshRoster();
        showReady();
        return;
      }
      if (message.type === "snapshot" && message.state && !network.isHost) {
        gameState = message.state;
        if (message.room) network.room = message.room;
        reconcileVisualActors();
        if (gameState.finished && screen !== "result") showResult();
        else if (screen === "game") updateHud();
      }
    }

    function broadcast(message) {
      if (!network?.isHost) return;
      for (const [id, connection] of Object.entries(network.connections)) {
        if (connection?.open) {
          try { connection.send(message); } catch { handleDisconnect(id); }
        }
      }
    }

    function handleDisconnect(id) {
      if (!network) return;
      if (network.isHost) {
        const member = network.room?.players.find((player) => player.id === id);
        if (member) member.connected = false;
        const statePlayer = gameState?.players.find((player) => player.id === id);
        if (statePlayer) statePlayer.connected = false;
        delete network.connections[id];
        broadcast({ type: "room", room: network.room });
        if (screen === "lobby") showLobby();
        if (screen === "game") updateHud();
      }
    }

    function leaveNetwork() {
      if (!network) return;
      if (network.connection?.open) network.connection.close();
      for (const connection of Object.values(network.connections || {})) connection?.close();
      if (network.peer && !network.peer.destroyed) network.peer.destroy();
      network = null;
    }

    function enterGame(takeControl) {
      overlay.hidden = true;
      hud.hidden = false;
      screen = "game";
      $("connection-label").textContent = "SIGNAL STABLE";
      canvas.focus();
      if (takeControl && document.pointerLockElement !== canvas && !matchMedia("(pointer: coarse)").matches) {
        canvas.requestPointerLock?.();
      }
      createAudio();
      updateHud();
    }

    function findPlayer(id) {
      return gameState?.players.find((player) => player.id === id);
    }

    function clampNumber(value, low, high) {
      const number = Number(value);
      return Number.isFinite(number) ? Math.min(high, Math.max(low, number)) : 0;
    }

    function circleRectCollide(x, z, obstacle, radius) {
      const nearestX = Math.max(obstacle.x - obstacle.w / 2, Math.min(x, obstacle.x + obstacle.w / 2));
      const nearestZ = Math.max(obstacle.z - obstacle.d / 2, Math.min(z, obstacle.z + obstacle.d / 2));
      const dx = x - nearestX;
      const dz = z - nearestZ;
      return dx * dx + dz * dz < radius * radius;
    }

    function validMove(x, z, radius = .48) {
      if (Math.abs(x) > MAP_LIMIT || Math.abs(z) > MAP_LIMIT) return false;
      return !obstacles.some((obstacle) => circleRectCollide(x, z, obstacle, radius));
    }

    function closestTarget(x, z, maxDistance, targets) {
      let best = null;
      let distance = maxDistance;
      for (const target of targets) {
        if (target.dead || target.extracted || target.alive === false) continue;
        const next = Math.hypot(target.x - x, target.z - z);
        if (next < distance) { best = target; distance = next; }
      }
      return best;
    }

    function handleInteraction(player) {
      const core = gameState.cores.find((item) => !item.collected && Math.hypot(item.x - player.x, item.z - player.z) < 2.7);
      if (core) {
        core.collected = true;
        player.score += 250;
        gameState.impact += 1;
        playSound("core");
        setToast(`NOYAU ${gameState.cores.filter((item) => item.collected).length}/${TOTAL_CORES} SÉCURISÉ. Balise suivante transmise.`);
        return;
      }
      const supply = gameState.supplies.find((item) => !item.open && Math.hypot(item.x - player.x, item.z - player.z) < 2.5);
      if (supply) {
        supply.open = true;
        const med = player.health < 90;
        player.health = Math.min(100, player.health + 32);
        player.reserve = Math.min(108, player.reserve + 30);
        playSound("core");
        setToast(med ? "KIT DE SECOURS ET CHARGEURS récupérés. +32 intégrité." : "CACHE DE MUNITIONS récupéré. +30 impulsions.");
        return;
      }
      if (Math.hypot(EXTRACTION.x - player.x, EXTRACTION.z - player.z) < 5.1) {
        if (gameState.cores.filter((item) => item.collected).length < TOTAL_CORES) {
          const remaining = TOTAL_CORES - gameState.cores.filter((item) => item.collected).length;
          setToast(`BALISE VERROUILLÉE — encore ${remaining} noyau${remaining > 1 ? "x" : ""} à récupérer.`);
          return;
        }
        player.extracted = true;
        player.score += 500 + Math.floor(player.health * 2);
        setToast("TRANSFERT VALIDÉ. TU ES EXTRAIT·E — GARDE LA RADIO OUVERTE.", 6000);
        playSound("extract");
        return;
      }
      const coreDistance = gameState.cores.filter((item) => !item.collected)
        .map((item) => Math.hypot(item.x - player.x, item.z - player.z))
        .sort((a, b) => a - b)[0];
      if (Number.isFinite(coreDistance) && coreDistance < 14) {
        setToast("SUIVEZ LE SIGNAL CYAN — LE NOYAU EST À PROXIMITÉ.");
      }
    }

    function hitDrone(player) {
      const drone = closestTarget(player.x, player.z, 29, gameState.drones);
      if (!drone) return;
      const targetYaw = Math.atan2(-(drone.x - player.x), -(drone.z - player.z));
      const difference = Math.atan2(Math.sin(targetYaw - player.yaw), Math.cos(targetYaw - player.yaw));
      if (Math.abs(difference) > .3) return;
      drone.hp = Math.max(0, drone.hp - 35);
      gameState.impact += 1;
      playSound("hit");
      hitUntil = performance.now() + 140;
      $("hit-marker").classList.add("visible");
      if (drone.hp <= 0) {
        drone.alive = false;
        player.kills += 1;
        player.score += 100;
        gameState.totalKills += 1;
        setToast("DRONE NEUTRALISÉ. SECTEUR UN PEU PLUS SÛR.");
      }
    }

    function movePlayer(player, dt) {
      const input = player.input || {};
      player.yaw = Number.isFinite(input.yaw) ? input.yaw : player.yaw;
      player.fireCooldown = Math.max(0, player.fireCooldown - dt);
      player.damageCooldown = Math.max(0, player.damageCooldown - dt);
      if (player.reloadTimer > 0) {
        player.reloadTimer = Math.max(0, player.reloadTimer - dt);
        if (player.reloadTimer === 0 && player.reserve > 0) {
          const loaded = Math.min(18, player.reserve);
          player.ammo = loaded;
          player.reserve -= loaded;
          if (player.id === localId) { playSound("reload"); setToast("AR-7 RECHARGÉ.", 900); }
        }
      }
      if (!player.alive || player.extracted) return;

      const forward = clampNumber(input.forward, -1, 1);
      const strafe = clampNumber(input.strafe, -1, 1);
      const magnitude = Math.hypot(forward, strafe);
      const sprinting = input.sprint && magnitude > .1 && player.stamina > 1;
      const speed = sprinting ? 9.4 : 5.7;
      if (sprinting) player.stamina = Math.max(0, player.stamina - 28 * dt);
      else player.stamina = Math.min(100, player.stamina + 18 * dt);
      if (magnitude > .01) {
        const scale = 1 / Math.max(1, magnitude);
        const dx = ((-Math.sin(player.yaw) * forward + Math.cos(player.yaw) * strafe) * speed * dt) * scale;
        const dz = ((-Math.cos(player.yaw) * forward - Math.sin(player.yaw) * strafe) * speed * dt) * scale;
        if (validMove(player.x + dx, player.z)) player.x += dx;
        if (validMove(player.x, player.z + dz)) player.z += dz;
      }

      if (input.interact && !player.prevInteract) handleInteraction(player);
      player.prevInteract = Boolean(input.interact);
      if (input.fire) {
        if (player.reloadTimer === 0 && player.fireCooldown === 0) {
          if (player.ammo > 0) {
            player.ammo -= 1;
            player.fireCooldown = .22;
            if (player.id === localId) playSound("shot");
            hitDrone(player);
          } else if (player.reserve > 0) {
            player.reloadTimer = 1.2;
            if (player.id === localId) setToast("RECHARGEMENT AUTOMATIQUE…", 1100);
          }
        }
      }
      if (player.ammo === 0 && player.reserve > 0 && player.reloadTimer === 0) player.reloadTimer = 1.2;

      if (input.interact) {
        const downed = gameState.players.find((other) => other.id !== player.id && !other.alive && !other.extracted && other.connected !== false && Math.hypot(other.x - player.x, other.z - player.z) < 2.35);
        if (downed) {
          player.reviveTimer = (player.reviveTarget === downed.id ? player.reviveTimer : 0) + dt;
          player.reviveTarget = downed.id;
          if (player.reviveTimer >= 2.25) {
            downed.alive = true;
            downed.health = 36;
            downed.x = player.x + .8;
            downed.z = player.z;
            player.reviveTimer = 0;
            player.reviveTarget = "";
            player.score += 120;
            setToast(`${downed.name.toUpperCase()} RÉANIMÉ·E. L’ESCOUADE EST DE NOUVEAU AU COMPLET.`);
            playSound("extract");
          }
        } else {
          player.reviveTimer = 0;
          player.reviveTarget = "";
        }
      } else {
        player.reviveTimer = 0;
        player.reviveTarget = "";
      }
    }

    function updateDrones(dt) {
      for (const drone of gameState.drones) {
        if (!drone.alive) continue;
        drone.attackCooldown = Math.max(0, drone.attackCooldown - dt);
        drone.bob += dt * 2.4;
        const player = closestTarget(drone.x, drone.z, 55, gameState.players.filter((item) => item.alive && item.connected !== false));
        if (!player) continue;
        const dx = player.x - drone.x;
        const dz = player.z - drone.z;
        const distance = Math.hypot(dx, dz) || 1;
        const targetYaw = Math.atan2(-dx, -dz);
        const turn = Math.atan2(Math.sin(targetYaw - drone.yaw), Math.cos(targetYaw - drone.yaw));
        drone.yaw += Math.max(-dt * 1.8, Math.min(dt * 1.8, turn));
        if (distance > 1.7 && distance < 39) {
          const speed = distance < 5 ? .7 : 2.7;
          const mx = (dx / distance) * speed * dt;
          const mz = (dz / distance) * speed * dt;
          if (validMove(drone.x + mx, drone.z, .67)) drone.x += mx;
          else drone.yaw += Math.PI * .43;
          if (validMove(drone.x, drone.z + mz, .67)) drone.z += mz;
        }
        if (distance < 2.2 && drone.attackCooldown === 0) {
          player.health = Math.max(0, player.health - 13);
          drone.attackCooldown = 1.15;
          if (player.id === localId) {
            damageUntil = performance.now() + 280;
            playSound("damage");
          }
          gameState.impact += 1;
          if (player.health === 0) {
            player.alive = false;
            setToast(`${player.name.toUpperCase()} EST HORS COMBAT. UN COÉQUIPIER PEUT ENCORE LE RÉANIMER.`, 4800);
          } else if (player.id === localId) {
            setToast("TOUCHÉ·E — ÉLOIGNE-TOI DU DRONE !");
          }
        }
      }
    }

    function tickMission(dt) {
      if (!gameState || gameState.finished) return;
      gameState.timeLeft = Math.max(0, gameState.timeLeft - dt);
      gameState.tick += dt;
      for (const player of gameState.players) movePlayer(player, dt);
      updateDrones(dt);
      if (gameState.timeLeft <= 0) {
        gameState.finished = true;
        gameState.victory = gameState.players.some((player) => player.extracted);
        gameState.finishReason = "Le blizzard a fermé la fenêtre d’évacuation";
      } else {
        const connectedPlayers = gameState.players.filter((player) => player.connected !== false);
        if (connectedPlayers.length && connectedPlayers.every((player) => player.extracted || !player.alive)) {
          gameState.finished = true;
          gameState.victory = connectedPlayers.some((player) => player.extracted);
          gameState.finishReason = gameState.victory ? "Toute l’escouade a rejoint la zone" : "L’escouade a perdu son signal";
        }
      }
      if (gameState.finished && screen !== "result") {
        if (network?.isHost) {
          broadcast({ type: "snapshot", state: gameState, room: network.room });
        }
        showResult();
      }
    }

    function currentInput() {
      const forward = (keys.has("KeyW") || keys.has("KeyZ") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0);
      const strafe = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") || keys.has("KeyQ") ? 1 : 0);
      const input = {
        forward: Math.abs(joystickAxis.y) > .02 ? -joystickAxis.y : forward,
        strafe: Math.abs(joystickAxis.x) > .02 ? joystickAxis.x : strafe,
        yaw: localYaw,
        pitch: localPitch,
        sprint: keys.has("ShiftLeft") || keys.has("ShiftRight") || touchRun || (Math.abs(joystickAxis.y) > .78 && Math.abs(joystickAxis.y) < .99),
        fire: keys.has("Mouse0") || touchFire,
        interact: keys.has("KeyE") || touchUse || performance.now() < interactUntil
      };
      return input;
    }

    function setInput() {
      const player = findPlayer(localId);
      if (!player || !gameState || !player.alive || player.extracted) return;
      const input = currentInput();
      if (network?.isHost) player.input = input;
      else if (network?.connection?.open) {
        networkSendClock += 1;
        if (networkSendClock % 3 === 0) {
          network.connection.send({ type: "input", input });
          networkSendClock = 0;
        }
      }
    }

    function smoothVisuals(dt) {
      if (!gameState) return;
      for (const player of gameState.players) {
        if (!visualPlayers.has(player.id)) addPlayerVisual(player);
        const visual = visualPlayers.get(player.id);
        visual.targetX = player.x;
        visual.targetZ = player.z;
        const blend = network?.isHost ? 1 : Math.min(1, dt * 12);
        visual.group.position.x += (visual.targetX - visual.group.position.x) * blend;
        visual.group.position.z += (visual.targetZ - visual.group.position.z) * blend;
        visual.group.rotation.y = player.yaw;
        visual.body.visible = player.id !== localId && player.alive && !player.extracted;
        visual.nameTag.visible = player.id !== localId && player.alive && !player.extracted;
        visual.group.position.y = player.alive && !player.extracted ? 0 : -20;
      }
      for (const drone of gameState.drones) {
        if (!visualDrones.has(drone.id)) addDroneVisual(drone);
        const visual = visualDrones.get(drone.id);
        visual.targetX = drone.x;
        visual.targetZ = drone.z;
        const blend = network?.isHost ? 1 : Math.min(1, dt * 11);
        visual.group.position.x += (visual.targetX - visual.group.position.x) * blend;
        visual.group.position.z += (visual.targetZ - visual.group.position.z) * blend;
        visual.group.position.y = drone.alive ? 2.15 + Math.sin(drone.bob || gameState.tick * 2.4) * .16 : -20;
        visual.group.rotation.y = drone.yaw;
        visual.group.traverse((child) => { if (child.isMesh) child.material = child.material; });
        if (visual.lastDamage !== drone.hp && drone.alive) {
          visual.group.userData.hitUntil = performance.now() + 110;
          visual.lastDamage = drone.hp;
        }
        if (visual.group.userData.glow) {
          visual.group.userData.glow.intensity = visual.group.userData.hitUntil > performance.now() ? 5 : 1.7;
        }
      }
      for (const core of gameState.cores) {
        if (!visualCores.has(core.id)) addCoreVisual(core);
        const visual = visualCores.get(core.id);
        visual.group.visible = !core.collected;
        if (!core.collected) {
          visual.crystal.rotation.y += dt * 1.25;
          visual.group.position.y = .11 + Math.sin(gameState.tick * 2.5 + core.x) * .13;
          visual.ring.rotation.z += dt * .7;
        }
      }
      for (const supply of gameState.supplies) {
        if (!visualSupplies.has(supply.id)) addSupplyVisual(supply);
        visualSupplies.get(supply.id).group.visible = !supply.open;
      }
    }

    function updateCamera() {
      const player = findPlayer(localId);
      if (!player) return;
      if (screen === "game" && network?.isHost) {
        player.yaw = localYaw;
      }
      camera.position.set(player.x, player.alive && !player.extracted ? 1.68 : 1.05, player.z);
      const pitch = Math.max(-1.15, Math.min(1.15, localPitch));
      camera.rotation.set(pitch, localYaw, 0, "YXZ");
    }

    function showHitMarker() {
      if (hitUntil && performance.now() > hitUntil) {
        $("hit-marker").classList.remove("visible");
        hitUntil = 0;
      }
      if (damageUntil && performance.now() > damageUntil) {
        $("damage-flash").classList.remove("active");
        damageUntil = 0;
      }
    }

    function drawRadar() {
      if (!gameState) return;
      const radar = $("radar");
      const ctx = radar.getContext("2d");
      const width = radar.width;
      const center = width / 2;
      ctx.clearRect(0, 0, width, width);
      ctx.fillStyle = "rgba(17,35,39,.88)";
      ctx.beginPath();
      ctx.arc(center, center, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, 75, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = "rgba(124,198,195,.18)";
      ctx.lineWidth = 1;
      for (const radius of [25, 49, 74]) {
        ctx.beginPath();
        ctx.arc(center, center, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(center, 0); ctx.lineTo(center, width); ctx.moveTo(0, center); ctx.lineTo(width, center); ctx.stroke();
      const me = findPlayer(localId);
      if (me) {
        const range = 46;
        const project = (x, z) => ({
          x: center + (x - me.x) / range * 74,
          y: center + (z - me.z) / range * 74
        });
        const pad = project(EXTRACTION.x, EXTRACTION.z);
        ctx.strokeStyle = "#69e9d8";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        for (const core of gameState.cores.filter((item) => !item.collected)) {
          const point = project(core.x, core.z);
          ctx.fillStyle = "#7ef0e0";
          ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(Math.PI / 4); ctx.fillRect(-3,-3,6,6); ctx.restore();
        }
        for (const drone of gameState.drones.filter((item) => item.alive)) {
          const point = project(drone.x, drone.z);
          ctx.fillStyle = "#ff8869"; ctx.beginPath(); ctx.arc(point.x, point.y, 3, 0, Math.PI * 2); ctx.fill();
        }
        for (const player of gameState.players.filter((item) => item.id !== localId && item.connected !== false)) {
          const point = project(player.x, player.z);
          ctx.fillStyle = player.alive ? "#f5bc7b" : "#c86d68";
          ctx.beginPath(); ctx.arc(point.x, point.y, 3.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save();
        ctx.translate(center, center);
        ctx.rotate(-me.yaw);
        ctx.fillStyle = "#f4ffff";
        ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(3.5,4); ctx.lineTo(0,2); ctx.lineTo(-3.5,4); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(128,235,224,.44)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(center, center, 77.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    function getInteractionTarget(me) {
      if (!gameState || !me?.alive || me.extracted) return null;
      let closest = null;
      let distance = 3.1;
      for (const core of gameState.cores) {
        if (core.collected) continue;
        const next = Math.hypot(core.x - me.x, core.z - me.z);
        if (next < distance) { distance = next; closest = { text: "RÉCUPÉRER LE NOYAU", x: core.x, z: core.z }; }
      }
      for (const supply of gameState.supplies) {
        if (supply.open) continue;
        const next = Math.hypot(supply.x - me.x, supply.z - me.z);
        if (next < distance) { distance = next; closest = { text: "OUVRIR LA CACHE", x: supply.x, z: supply.z }; }
      }
      const padDistance = Math.hypot(EXTRACTION.x - me.x, EXTRACTION.z - me.z);
      if (padDistance < 5.2) {
        return {
          text: gameState.cores.every((core) => core.collected) ? "ACTIVER L’ÉVACUATION" : "EXTRACTION VERROUILLÉE · 4 NOYAUX",
          x: EXTRACTION.x, z: EXTRACTION.z
        };
      }
      return closest;
    }

    function refreshRoster() {
      const players = gameState?.players || network?.room?.players || [];
      $("squad-count").textContent = String(players.filter((player) => player.connected !== false).length).padStart(2, "0");
      $("squad-list").innerHTML = players.map((player) => {
        const eliminated = player.alive === false && !player.extracted;
        const extracted = player.extracted;
        return `<div class="squad-member ${eliminated ? "dead" : ""}"><i class="squad-avatar" style="background:${player.extracted ? "#f3b371" : player.alive === false ? "#df7063" : `#${new THREE.Color(player.color || PLAYER_COLORS[0]).getHexString()}`}"></i><span>${escapeHTML(player.name)}${player.id === localId ? " · TOI" : ""}${extracted ? " · ÉVACUÉ" : ""}</span></div>`;
      }).join("");
      $("room-label").textContent = network?.solo ? "SOLO" : `ESCOUADE ${network?.room?.code || ""}`;
      const connected = network?.solo || Boolean(network?.connection?.open) || Boolean(network?.isHost);
      $("ping-dot").style.background = connected ? "#87e9bd" : "#ff876e";
      $("connection-label").textContent = connected ? "SIGNAL STABLE" : "LIAISON PERDUE";
    }

    function updateHud() {
      if (!gameState) return;
      const me = findPlayer(localId);
      if (!me) return;
      const collected = gameState.cores.filter((core) => core.collected).length;
      $("core-count").textContent = `${collected} / ${TOTAL_CORES}`;
      $("core-icons").innerHTML = `<span class="core-pips">${Array.from({ length: TOTAL_CORES }, (_, i) => `<i class="core-pip ${i < collected ? "found" : ""}"></i>`).join("")}</span>`;
      $("objective-title").textContent = collected < TOTAL_CORES ? "Récupérer les noyaux" : "Rejoindre l’extraction";
      $("objective-subtitle").textContent = collected < TOTAL_CORES ? "Récupère les balises cyan. Une escouade peut se couvrir." : "Les quatre noyaux sont chargés. Atteins la balise au sud-est.";
      const seconds = Math.max(0, Math.ceil(gameState.timeLeft));
      $("clock").textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
      $("clock-caption").textContent = seconds < 30 ? "DERNIÈRE CHANCE — BLIZZARD IMMINENT" : seconds < 90 ? "FENÊTRE DE PLUS EN PLUS COURTE" : "LE BLIZZARD APPROCHE";
      $("clock").parentElement.classList.toggle("urgent", seconds < 30);
      $("health-value").textContent = Math.ceil(me.health);
      $("health-fill").style.width = `${Math.max(0, me.health)}%`;
      $("health-fill").classList.toggle("low", me.health < 35);
      $("ammo-value").textContent = me.reloadTimer > 0 ? "…" : String(me.ammo).padStart(2, "0");
      $("ammo-value").nextElementSibling.textContent = `/ ${me.reserve}`;
      $("stamina-fill").style.width = `${me.stamina}%`;
      const prompt = getInteractionTarget(me);
      $("interact-prompt").hidden = !prompt || prompt.text.includes("VERROUILLÉE");
      if (prompt && !prompt.text.includes("VERROUILLÉE")) $("interact-prompt").innerHTML = `<kbd>E</kbd><span>${escapeHTML(prompt.text)}</span>`;
      const heldRevive = me.input?.interact && me.reviveTimer > 0;
      if (heldRevive) $("interact-prompt").innerHTML = `<kbd>${Math.max(1, Math.ceil(2.25 - me.reviveTimer))}</kbd><span>RÉANIMER ${escapeHTML(me.reviveTarget || "ESCOUADE")}</span>`;
      if (!me.alive && screen === "game") {
        $("objective-subtitle").textContent = "HORS COMBAT. Un coéquipier proche peut te réanimer en maintenant E.";
      }
      refreshRoster();
      drawRadar();
      $("touch-controls").hidden = !matchMedia("(pointer: coarse)").matches;
    }

    function updateSnow(dt) {
      if (!snowPointCloud) return;
      const positions = snowPointCloud.geometry.attributes.position.array;
      const wind = gameState?.timeLeft < 55 ? 4.1 : 1.8;
      const fall = gameState?.timeLeft < 55 ? 8.8 : 5.3;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] += wind * dt;
        positions[i + 1] -= fall * dt;
        positions[i + 2] += Math.sin(gameState?.tick * .5 + positions[i]) * dt * .45;
        if (positions[i + 1] < -.25) {
          positions[i + 1] = 18 + Math.random() * 10;
          positions[i] = (Math.random() - .5) * 94;
          positions[i + 2] = (Math.random() - .5) * 94;
        }
      }
      snowPointCloud.geometry.attributes.position.needsUpdate = true;
      if (gameState?.timeLeft < 55) {
        scene.fog.density = .0125;
        ambientLight.intensity = 1.75;
      }
    }

    function broadcastSnapshot() {
      if (!network?.isHost || !gameState || !network.started || network.solo) return;
      broadcast({ type: "snapshot", state: gameState, room: network.room });
    }

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(.045, Math.max(.001, (now - lastFrame) / 1000));
      lastFrame = now;
      updateSnow(dt);
      if (gameState && (screen === "game" || screen === "pause")) {
        setInput();
        if (network?.isHost) {
          tickMission(dt);
          syncClock += dt;
          if (syncClock > .09) { broadcastSnapshot(); syncClock = 0; }
        }
        const me = findPlayer(localId);
        if (me) {
          if (me.health < lastLocalHealth && me.health > 0) {
            damageUntil = now + 240;
            $("damage-flash").classList.add("active");
            playSound("damage");
          }
          lastLocalHealth = me.health;
          if (me.extracted && !extractSoundPlayed) {
            extractSoundPlayed = true;
            setToast("TU ES EXTRAIT·E. L’ESCOUADE EST ENCORE EN ZONE.", 5000);
          }
        }
        smoothVisuals(dt);
        updateCamera();
        if (screen === "game") {
          const target = getInteractionTarget(me);
          if (target) {
            $("interact-prompt").hidden = target.text.includes("VERROUILLÉE");
            if (!target.text.includes("VERROUILLÉE")) $("interact-prompt").innerHTML = `<kbd>E</kbd><span>${escapeHTML(target.text)}</span>`;
          } else {
            $("interact-prompt").hidden = true;
          }
          animateFirstPersonRig(dt);
          uiClock += dt;
          if (uiClock >= .14) { updateHud(); uiClock = 0; }
        } else {
          if (camera.userData.weaponRig) camera.userData.weaponRig.visible = false;
        }
      } else if (gameState) {
        smoothVisuals(dt);
        updateCamera();
      }
      if (network?.isHost && screen === "lobby") {
        networkSendClock += dt;
        if (networkSendClock > 1.1) {
          broadcast({ type: "room", room: network.room });
          networkSendClock = 0;
        }
      }
      if (toastUntil < now && lastToast) {
        $("toast").classList.remove("visible");
        lastToast = "";
      }
      showHitMarker();
      if (screen !== "game" && camera.userData.weaponRig) camera.userData.weaponRig.visible = false;
      renderer.render(scene, camera);
    }

    function resize() {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function pressInteract() {
      interactUntil = performance.now() + 220;
    }

    function releaseAllInput() {
      keys.clear();
      touchFire = false;
      touchRun = false;
      touchUse = false;
      joystickAxis = { x: 0, y: 0 };
      $("joystick-knob").style.transform = "translate(0px,0px)";
    }

    function updateJoystick(event) {
      const rect = $("joystick").getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const max = rect.width * .32;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const length = Math.hypot(dx, dy);
      const factor = length > max ? max / length : 1;
      const x = dx * factor;
      const y = dy * factor;
      joystickAxis = { x: x / max, y: y / max };
      $("joystick-knob").style.transform = `translate(${x}px,${y}px)`;
    }

    function handleAction(button) {
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      if (action === "home") {
        if (network) leaveNetwork();
        gameState = null;
        overlayMessage = "";
        showHome();
      } else if (action === "coop") {
        overlayMessage = "";
        showSetup();
      } else if (action === "solo") {
        beginSolo();
      } else if (action === "host") {
        beginHosting();
      } else if (action === "join") {
        beginJoin();
      } else if (action === "copy-link" && network?.room?.code) {
        const url = new URL(location.href);
        url.searchParams.set("salon", network.room.code);
        navigator.clipboard.writeText(url.href).then(() => {
          overlayMessage = "Lien copié. Envoie-le à ton escouade.";
          showLobby();
        }).catch(() => {
          overlayMessage = `Code à partager : ${network.room.code}`;
          showLobby();
        });
      } else if (action === "leave") {
        leaveNetwork();
        overlayMessage = "";
        showSetup();
      } else if (action === "start" && network?.isHost) {
        const seed = crypto.getRandomValues(new Uint32Array(1))[0];
        const players = network.room.players.filter((player) => player.connected !== false);
        const localRoomPlayers = players.map((player) => ({ id: player.id, name: player.name }));
        network.started = true;
        gameState = emptyGameState(seed, localRoomPlayers);
        resetWorld(seed);
        localId = network.playerId;
        localYaw = findPlayer(localId).yaw;
        network.room.players = players;
        broadcast({ type: "start", seed, room: network.room, state: gameState });
        beginMission(seed, localRoomPlayers, true);
      } else if (action === "enter" || action === "resume") {
        enterGame(true);
      } else if (action === "replay" && network?.isHost) {
        network.started = false;
        network.room.players.forEach((player) => { player.connected = true; });
        network.connections = network.connections || {};
        showLobby();
        broadcast({ type: "room", room: network.room });
      }
    }

    overlayContent.addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (button) handleAction(button);
    });

    overlayContent.addEventListener("input", (event) => {
      if (event.target.id === "room-code") {
        const start = event.target.selectionStart;
        event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
        event.target.setSelectionRange(start, start);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      if (event.code === "Escape" && screen === "game" && document.pointerLockElement !== canvas) {
        releaseAllInput();
        showPause();
        return;
      }
      if (event.code === "KeyE" && !event.repeat && screen === "game") pressInteract();
      if (event.code === "KeyR" && screen === "game") {
        const player = findPlayer(localId);
        if (player && player.reloadTimer === 0 && player.ammo < 18 && player.reserve > 0) {
          player.reloadTimer = 1.25;
          playSound("reload");
          setToast("RECHARGEMENT…", 1100);
        }
      }
      keys.add(event.code);
    });
    document.addEventListener("keyup", (event) => keys.delete(event.code));
    document.addEventListener("mousemove", (event) => {
      if (document.pointerLockElement !== canvas || screen !== "game") return;
      localYaw -= event.movementX * .0024;
      localPitch = Math.max(-1.05, Math.min(1.05, localPitch - event.movementY * .002));
    });
    document.addEventListener("pointerlockchange", () => {
      if (!document.pointerLockElement && screen === "game" && !matchMedia("(pointer: coarse)").matches) {
        releaseAllInput();
        showPause();
      }
    });
    document.addEventListener("pointerlockerror", () => setToast("Souris non verrouillée — glisse sur la scène pour regarder autour de toi.", 3200));

    canvas.addEventListener("pointerdown", (event) => {
      if (screen !== "game") return;
      if (event.pointerType === "touch") {
        if (touchLookId === null) {
          touchLookId = event.pointerId;
          touchLookX = event.clientX;
          touchLookY = event.clientY;
          canvas.setPointerCapture(event.pointerId);
        }
      } else if (document.pointerLockElement === canvas) {
        keys.add("Mouse0");
      } else {
        mouseLookId = event.pointerId;
        mouseLookX = event.clientX;
        mouseLookY = event.clientY;
        keys.add("Mouse0");
        canvas.setPointerCapture(event.pointerId);
        canvas.requestPointerLock?.();
      }
    });
    canvas.addEventListener("pointermove", (event) => {
      if (screen !== "game") return;
      if (event.pointerType === "touch" && event.pointerId === touchLookId) {
        localYaw -= (event.clientX - touchLookX) * .006;
        localPitch = Math.max(-1.05, Math.min(1.05, localPitch - (event.clientY - touchLookY) * .0045));
        touchLookX = event.clientX;
        touchLookY = event.clientY;
      } else if (event.pointerType === "mouse" && event.pointerId === mouseLookId && document.pointerLockElement !== canvas) {
        localYaw -= (event.clientX - mouseLookX) * .005;
        localPitch = Math.max(-1.05, Math.min(1.05, localPitch - (event.clientY - mouseLookY) * .004));
        mouseLookX = event.clientX;
        mouseLookY = event.clientY;
      }
    });
    canvas.addEventListener("pointerup", (event) => {
      if (event.pointerId === touchLookId) touchLookId = null;
      if (event.pointerId === mouseLookId) mouseLookId = null;
      keys.delete("Mouse0");
    });
    canvas.addEventListener("pointercancel", (event) => {
      if (event.pointerId === touchLookId) touchLookId = null;
      if (event.pointerId === mouseLookId) mouseLookId = null;
      keys.delete("Mouse0");
    });
    window.addEventListener("blur", releaseAllInput);

    $("joystick").addEventListener("pointerdown", (event) => {
      event.preventDefault();
      joystickId = event.pointerId;
      $("joystick").setPointerCapture(event.pointerId);
      updateJoystick(event);
    });
    $("joystick").addEventListener("pointermove", (event) => {
      if (event.pointerId === joystickId) updateJoystick(event);
    });
    const releaseJoystick = (event) => {
      if (event.pointerId !== joystickId) return;
      joystickId = null;
      joystickAxis = { x: 0, y: 0 };
      $("joystick-knob").style.transform = "translate(0px,0px)";
    };
    $("joystick").addEventListener("pointerup", releaseJoystick);
    $("joystick").addEventListener("pointercancel", releaseJoystick);
    $("touch-fire").addEventListener("pointerdown", (event) => { event.preventDefault(); touchFire = true; });
    $("touch-fire").addEventListener("pointerup", () => { touchFire = false; });
    $("touch-fire").addEventListener("pointercancel", () => { touchFire = false; });
    $("touch-run").addEventListener("pointerdown", (event) => { event.preventDefault(); touchRun = true; $("touch-run").classList.add("active"); });
    const releaseRun = () => { touchRun = false; $("touch-run").classList.remove("active"); };
    $("touch-run").addEventListener("pointerup", releaseRun);
    $("touch-run").addEventListener("pointercancel", releaseRun);
    $("touch-use").addEventListener("pointerdown", (event) => { event.preventDefault(); touchUse = true; pressInteract(); });
    $("touch-use").addEventListener("pointerup", () => { touchUse = false; });
    $("touch-use").addEventListener("pointercancel", () => { touchUse = false; });
    $("sound-toggle").addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      $("sound-toggle").textContent = soundEnabled ? "♫ SON" : "♫ MUET";
      if (soundEnabled) { playSound("core"); }
    });
    $("pause-toggle").addEventListener("click", () => {
      if (screen !== "game") return;
      releaseAllInput();
      showPause();
    });

    window.addEventListener("resize", resize);
    window.addEventListener("beforeunload", () => {
      if (network) leaveNetwork();
    });

    const queryCode = new URLSearchParams(location.search).get("salon");
    if (queryCode) {
      showSetup();
    } else {
      showHome();
    }
    resize();
    resetWorld(43);
    createFirstPersonRig();
    requestAnimationFrame(animate);
  }

  startApp();
})();
