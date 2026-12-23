import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { BREACH_TIMINGS, useLabStore } from '../store';

interface DebrisSeed {
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  isHot: boolean;
}

const softPlasmaVert = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const softPlasmaFrag = /* glsl */ `
  uniform vec3 uCoreColor;
  uniform vec3 uEdgeColor;
  uniform float uOpacity;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
    // Soft feathered explosion cloud: hot bright core fading cleanly to zero at silhouette!
    float radial = pow(ndv, 1.85);
    vec3 col = mix(uEdgeColor, uCoreColor, pow(ndv, 2.2));
    gl_FragColor = vec4(col, radial * uOpacity);
  }
`;

const tailVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const tailFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    // vUv.y = 1 near Mewtwo (wide hot core), vUv.y = 0 at tail tip (fades smoothly out)
    float fade = smoothstep(0.0, 0.92, vUv.y);
    float core = pow(fade, 1.5);
    gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.92, 1.0), core * 0.55), fade * uOpacity);
  }
`;

function flightPosition(p: number): THREE.Vector3 {
  const ease = p * p * (1.25 - 0.25 * p);
  const mx = Math.sin(p * Math.PI * 1.15) * 4.2;
  const my = 10.5 + Math.pow(p, 0.8) * 11.2;
  const mz = -4.0 - ease * 72.0;
  return new THREE.Vector3(mx, my, mz);
}

/**
 * Exterior Downtown Dallas cinematic aftermath:
 * - Soft feathered additive plasma fireballs erupting from SR Tower penthouse
 * - Expanding shockwave ring + tumbling structural debris
 * - Unarmored glowing Mewtwo erupting from the shattered window with a velocity-aligned
 *   psychic comet streak curving across the Downtown Dallas night skyline!
 */
export function BreachEffects() {
  const breachPhase = useLabStore((s) => s.breachPhase);
  const breachStartedAt = useLabStore((s) => s.breachStartedAt);
  const mewtwoGltf = useGLTF('/models/mewtwo.glb', '/draco/');

  const rootRef = useRef<THREE.Group>(null);
  const fireball1Ref = useRef<THREE.Mesh>(null);
  const fireball2Ref = useRef<THREE.Mesh>(null);
  const fireball3Ref = useRef<THREE.Mesh>(null);
  const shockRingRef = useRef<THREE.Mesh>(null);
  const mewtwoFlyRef = useRef<THREE.Group>(null);
  const auraSphereRef = useRef<THREE.Mesh>(null);
  const tailGroupRef = useRef<THREE.Group>(null);
  const tailMeshRef = useRef<THREE.Mesh>(null);
  const starFlashRef = useRef<THREE.Mesh>(null);
  const debrisMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeLightRef = useRef<THREE.PointLight>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const backDir = useMemo(() => new THREE.Vector3(), []);

  // Clone unarmored Mewtwo for the dramatic skyline escape shot
  const escapeMewtwo = useMemo(() => {
    const cloned = mewtwoGltf.scene.clone(true);
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    cloned.position.sub(box.getCenter(new THREE.Vector3()));
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const lower = m.name.toLowerCase();
        if (lower.includes('armor') || lower.includes('visor')) {
          m.visible = false;
        } else {
          const mat = (m.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = new THREE.Color(lower.includes('eyes') ? '#ffffff' : '#b462ff');
          mat.emissiveIntensity = lower.includes('eyes') ? 5.0 : 1.55;
          mat.toneMapped = false;
          m.material = mat;
        }
      }
    });
    return cloned;
  }, [mewtwoGltf.scene]);

  const fbMat1 = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: softPlasmaVert,
        fragmentShader: softPlasmaFrag,
        uniforms: {
          uCoreColor: { value: new THREE.Color('#fff0ff') },
          uEdgeColor: { value: new THREE.Color('#8c28ff') },
          uOpacity: { value: 0.9 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const fbMat2 = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: softPlasmaVert,
        fragmentShader: softPlasmaFrag,
        uniforms: {
          uCoreColor: { value: new THREE.Color('#ffbe78') },
          uEdgeColor: { value: new THREE.Color('#a82aff') },
          uOpacity: { value: 0.75 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const auraMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: softPlasmaVert,
        fragmentShader: softPlasmaFrag,
        uniforms: {
          uCoreColor: { value: new THREE.Color('#f0c8ff') },
          uEdgeColor: { value: new THREE.Color('#8f30ff') },
          uOpacity: { value: 0.75 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const tailMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: tailVert,
        fragmentShader: tailFrag,
        uniforms: {
          uColor: { value: new THREE.Color('#9c38ff') },
          uOpacity: { value: 0.78 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const debrisSeeds = useMemo<DebrisSeed[]>(() => {
    let s = 2049;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    return Array.from({ length: 65 }, () => {
      const ang = rand() * Math.PI * 2;
      const spd = 2.8 + rand() * 9.5;
      return {
        vx: Math.cos(ang) * spd * 0.85,
        vy: 1.5 + rand() * 8.5,
        vz: -Math.abs(Math.sin(ang) * spd) - 2.2,
        rx: (rand() - 0.5) * 9,
        ry: (rand() - 0.5) * 9,
        rz: (rand() - 0.5) * 9,
        scale: 0.14 + rand() * 0.36,
        isHot: rand() < 0.42,
      };
    });
  }, []);

  const debrisGeo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const debrisMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        toneMapped: false,
        fog: false,
      }),
    []
  );

  useEffect(() => {
    if (debrisMeshRef.current) {
      debrisSeeds.forEach((d, i) => {
        debrisMeshRef.current!.setColorAt(
          i,
          new THREE.Color(d.isHot ? '#c87aff' : '#1b2636')
        );
      });
      if (debrisMeshRef.current.instanceColor) {
        debrisMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
    return () => {
      debrisGeo.dispose();
      debrisMat.dispose();
      fbMat1.dispose();
      fbMat2.dispose();
      auraMat.dispose();
      tailMat.dispose();
    };
  }, [debrisSeeds, debrisGeo, debrisMat, fbMat1, fbMat2, auraMat, tailMat]);

  useFrame(() => {
    if (!rootRef.current) return;
    if (breachPhase !== 'sequence' || breachStartedAt <= 0) {
      rootRef.current.visible = false;
      return;
    }

    const elapsed = (performance.now() - breachStartedAt) / 1000;
    const isExterior = elapsed >= BREACH_TIMINGS.EXTERIOR_AT - 0.15;
    rootRef.current.visible = isExterior;
    if (!isExterior) return;

    const extT = Math.max(0, elapsed - (BREACH_TIMINGS.EXTERIOR_AT - 0.45));
    const originX = 0;
    const originY = 10.3;
    const originZ = -4.2;

    // Soft glowing additive plasma explosion clouds
    const fb1 = Math.min(1, extT / 2.8);
    if (fireball1Ref.current) {
      fireball1Ref.current.scale.setScalar(1.4 + Math.pow(fb1, 0.55) * 9.0);
      fbMat1.uniforms.uOpacity.value = Math.max(0, 0.95 * (1 - extT / 3.8));
    }
    if (fireball2Ref.current) {
      fireball2Ref.current.position.set(originX - 1.8, originY + 1.0 + extT * 1.1, originZ - 1.2);
      fireball2Ref.current.scale.setScalar(0.9 + Math.pow(fb1, 0.65) * 6.8);
      fbMat2.uniforms.uOpacity.value = Math.max(0, 0.8 * (1 - extT / 4.2));
    }
    if (fireball3Ref.current) {
      fireball3Ref.current.position.set(originX + 1.9, originY + 0.5 + extT * 0.9, originZ - 1.4);
      fireball3Ref.current.scale.setScalar(0.8 + Math.pow(fb1, 0.6) * 6.2);
    }

    if (shockRingRef.current) {
      shockRingRef.current.scale.set(1 + extT * 13.5, 1 + extT * 13.5, 1);
      (shockRingRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.82 * (1 - extT / 2.2));
    }

    if (smokeLightRef.current) {
      smokeLightRef.current.intensity = Math.max(0, 120 * (1 - extT / 5.2));
    }

    // Flying structural debris from blown-out tower penthouse
    if (debrisMeshRef.current) {
      debrisSeeds.forEach((d, i) => {
        const px = originX + d.vx * extT;
        const py = originY + d.vy * extT - 4.2 * extT * extT;
        const pz = originZ + d.vz * extT;
        dummy.position.set(px, py, pz);
        dummy.rotation.set(d.rx * extT, d.ry * extT, d.rz * extT);
        const fade = Math.max(0.01, d.scale * Math.max(0, 1 - extT / 4.8));
        dummy.scale.setScalar(fade);
        dummy.updateMatrix();
        debrisMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      debrisMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // === MEWTWO ESCAPING INTO DOWNTOWN DALLAS SKYLINE ===
    const escT = elapsed - BREACH_TIMINGS.ESCAPE_START_AT;
    if (mewtwoFlyRef.current && tailGroupRef.current) {
      if (escT < 0) {
        mewtwoFlyRef.current.visible = false;
        tailGroupRef.current.visible = false;
      } else {
        const p = Math.min(1, escT / 5.0);
        const curr = flightPosition(p);
        const prev = flightPosition(Math.max(0, p - 0.04));

        // Mewtwo body flying headfirst forward along curve
        mewtwoFlyRef.current.visible = true;
        mewtwoFlyRef.current.position.copy(curr);
        mewtwoFlyRef.current.rotation.set(-1.12, Math.PI, Math.sin(p * Math.PI) * -0.2);
        const mScale = 1.15 * Math.max(0.28, 1 - p * 0.45);
        mewtwoFlyRef.current.scale.setScalar(mScale);

        if (auraSphereRef.current) {
          auraSphereRef.current.scale.setScalar(1.48 + Math.sin(elapsed * 26) * 0.14);
        }

        // Velocity-aligned glowing comet streak trailing EXACTLY behind Mewtwo toward SR Tower!
        backDir.subVectors(prev, curr);
        if (backDir.lengthSq() > 0.0001) {
          backDir.normalize();
          tailGroupRef.current.visible = true;
          const tailLen = 3.5 + p * 8.5;
          tailGroupRef.current.position.copy(curr).addScaledVector(backDir, tailLen * 0.46);
          tailGroupRef.current.quaternion.setFromUnitVectors(upVec, backDir.clone().negate());
          if (tailMeshRef.current) {
            tailMeshRef.current.scale.set(0.95, tailLen, 0.95);
          }
          tailMat.uniforms.uOpacity.value = Math.max(0.15, 0.85 * (1 - p * 0.2));
        }
      }
    }

    // Final distant star flare as Mewtwo vanishes deep over Downtown Dallas
    if (starFlashRef.current) {
      const flashStart = BREACH_TIMINGS.ESCAPE_START_AT + 4.35;
      if (elapsed >= flashStart) {
        const ft = (elapsed - flashStart) / 0.9;
        starFlashRef.current.visible = true;
        starFlashRef.current.scale.setScalar(Math.max(0.01, Math.sin(Math.min(1, ft) * Math.PI) * 5.2));
      } else {
        starFlashRef.current.visible = false;
      }
    }
  });

  return (
    <group ref={rootRef} name="breach-exterior-effects" visible={false}>
      {/* Soft additive plasma explosion clouds at SR Tower penthouse */}
      <mesh ref={fireball1Ref} position={[0, 10.3, -4.4]} material={fbMat1}>
        <sphereGeometry args={[1, 24, 20]} />
      </mesh>
      <mesh ref={fireball2Ref} position={[-1.8, 11.2, -5.2]} material={fbMat2}>
        <sphereGeometry args={[1, 20, 16]} />
      </mesh>
      <mesh ref={fireball3Ref} position={[1.9, 10.8, -5.4]} material={fbMat2}>
        <sphereGeometry args={[1, 20, 16]} />
      </mesh>

      {/* Expanding blast shockwave ring */}
      <mesh ref={shockRingRef} position={[0, 10.3, -4.6]}>
        <ringGeometry args={[0.78, 1.0, 48]} />
        <meshBasicMaterial
          color="#d89eff"
          transparent
          opacity={0.82}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* Flying debris chunks */}
      <instancedMesh
        ref={debrisMeshRef}
        args={[debrisGeo, debrisMat, debrisSeeds.length]}
        frustumCulled={false}
      />

      {/* Glowing aftermath burst light on surrounding skyline */}
      <pointLight
        ref={smokeLightRef}
        position={[0, 11.0, -7.5]}
        color="#c06bff"
        intensity={90}
        distance={55}
        decay={1.6}
      />

      {/* Flying unarmored Mewtwo + soft violet psychic aura */}
      <group ref={mewtwoFlyRef} visible={false}>
        <primitive object={escapeMewtwo} />
        <mesh ref={auraSphereRef} material={auraMat}>
          <sphereGeometry args={[1.0, 20, 16]} />
        </mesh>
        <pointLight color="#c470ff" intensity={20} distance={26} decay={1.6} />
      </group>

      {/* Velocity-aligned comet streak trailing cleanly back toward SR Tower */}
      <group ref={tailGroupRef} visible={false}>
        <mesh ref={tailMeshRef} material={tailMat}>
          <coneGeometry args={[0.78, 1.0, 20, 1, true]} />
        </mesh>
      </group>

      {/* Final distant star flare as Mewtwo vanishes deep over Downtown Dallas */}
      <mesh ref={starFlashRef} position={[0.4, 21.6, -75]} visible={false} material={fbMat1}>
        <sphereGeometry args={[1.0, 16, 12]} />
      </mesh>
    </group>
  );
}
