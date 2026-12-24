
import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import './App.css'
import {
  OrbitControls,
  Text,
  useTexture
} from '@react-three/drei'

function Balloon({ position, color, scale = 1, rotation = [0, 0, 0] }) {
  return (
    <group position={position} scale={scale} rotation={rotation}>
      {/* Balloon resting on the floor */}
      <mesh>
        <sphereGeometry args={[0.43, 32, 32]} />
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.12}
          roughness={0.24}
          metalness={0}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Small balloon knot */}
      <mesh position={[0, -0.43, 0]}>
        <coneGeometry args={[0.07, 0.16, 16]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.3}
          clearcoat={0.7}
        />
      </mesh>
    </group>
  )
}

function WallPhoto({ image, position, rotation }) {
  const photo = useTexture(image)

  return (
    <group position={position} rotation={rotation}>
      {/* Golden outer frame */}
      <mesh position={[0, 0, -0.06]}>
        <boxGeometry args={[2.5, 3.8, 0.15]} />
        <meshStandardMaterial
          color="#d6a441"
          metalness={0.65}
          roughness={0.3}
        />
      </mesh>

      {/* Photograph */}
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[2.25, 3.55]} />
        <meshBasicMaterial
          map={photo}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}


// Builds a softly folded fabric surface. The depth variations create visible curtain pleats.
function createPleatedCurtainGeometry(width, height, folds = 12, amplitude = 0.055, phase = 0) {
  const segmentsX = 144
  const segmentsY = 48
  const positions = []
  const indices = []

  for (let y = 0; y <= segmentsY; y++) {
    const v = y / segmentsY
    for (let x = 0; x <= segmentsX; x++) {
      const u = x / segmentsX
      const pleat = Math.sin(u * folds * Math.PI * 2 + phase)
      const finePleat = Math.sin(u * folds * Math.PI * 4 + phase * 1.7)
      const z = amplitude * (0.78 * pleat + 0.22 * finePleat)
      positions.push((u - 0.5) * width, (0.5 - v) * height, z)
    }
  }

  for (let y = 0; y < segmentsY; y++) {
    for (let x = 0; x < segmentsX; x++) {
      const a = y * (segmentsX + 1) + x
      const b = a + 1
      const c = a + segmentsX + 2
      const d = a + segmentsX + 1
      indices.push(a, b, d, b, c, d)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createSwagGeometry(width, bandWidth, phase = 0, yShift = 0) {
  const segmentsX = 160
  const segmentsY = 18
  const positions = []
  const indices = []

  for (let y = 0; y <= segmentsY; y++) {
    const v = y / segmentsY
    for (let x = 0; x <= segmentsX; x++) {
      const u = x / segmentsX
      const xPos = (u - 0.5) * width
      // A gentle diagonal fall, with a shallow dip and subtle natural fabric waves.
      const centreY = 2.18 + 0.42 * (0.5 - u) + 0.10 * Math.sin(Math.PI * 2 * u) + yShift
      const ripple = Math.sin(u * Math.PI * 12 + phase) * 0.035
      const yPos = centreY + (0.5 - v) * bandWidth + ripple * (0.35 + 0.65 * v)
      const zPos = -4.39 + 0.045 * Math.sin(u * Math.PI * 12 + phase) + 0.018 * Math.sin(v * Math.PI * 5 + u * 26)
      positions.push(xPos, yPos, zPos)
    }
  }

  for (let y = 0; y < segmentsY; y++) {
    for (let x = 0; x < segmentsX; x++) {
      const a = y * (segmentsX + 1) + x
      const b = a + 1
      const c = a + segmentsX + 2
      const d = a + segmentsX + 1
      indices.push(a, b, d, b, c, d)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function CurtainPanel({ position, width, height, color, folds, phase, amplitude = 0.06 }) {
  const geometry = useMemo(
    () => createPleatedCurtainGeometry(width, height, folds, amplitude, phase),
    [width, height, folds, amplitude, phase]
  )

  return (
    <mesh geometry={geometry} position={position} castShadow receiveShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.94}
        metalness={0.02}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function SwagDrape({ color, bandWidth, phase = 0, yShift = 0, opacity = 1 }) {
  const geometry = useMemo(
    () => createSwagGeometry(9.55, bandWidth, phase, yShift),
    [bandWidth, phase, yShift]
  )

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.86}
        metalness={0.02}
        side={THREE.DoubleSide}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  )
}

function Rose({ position, scale = 1, color = '#d98b9d' }) {
  return (
    <group position={position} scale={scale}>
      {Array.from({ length: 7 }, (_, i) => {
        const angle = (i / 7) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.075, Math.sin(angle) * 0.075, 0]}
            rotation={[0, 0, angle]}
            scale={[0.078, 0.052, 0.028]}
          >
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={color} roughness={0.72} />
          </mesh>
        )
      })}
      <mesh position={[0, 0, 0.025]}>
        <sphereGeometry args={[0.052, 16, 12]} />
        <meshStandardMaterial color="#f1b9b5" roughness={0.7} />
      </mesh>
    </group>
  )
}

function FloralArch() {
  const archCurve = useMemo(() => {
    const points = []
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * Math.PI
      points.push(new THREE.Vector3(
        4.55 * Math.cos(angle),
        1.28 + 2.42 * Math.sin(angle),
        -4.43
      ))
    }
    return new THREE.CatmullRomCurve3(points)
  }, [])

  const flowers = useMemo(() => {
    const angles = [0.12, 0.32, 0.53, 0.75, 0.98, 1.20, 1.94, 2.16, 2.39, 2.61, 2.82, 3.02]
    const colors = ['#d98b9d', '#edb9b5', '#b9687d', '#f0c8bd']
    return angles.map((angle, index) => ({
      x: 4.55 * Math.cos(angle),
      y: 1.28 + 2.42 * Math.sin(angle),
      z: -4.28,
      scale: index % 3 === 0 ? 1.05 : 0.82,
      color: colors[index % colors.length],
      angle
    }))
  }, [])

  return (
    <group>
      {/* Fine gold arc visible between the flowers */}
      <mesh>
        <tubeGeometry args={[archCurve, 100, 0.018, 8, false]} />
        <meshStandardMaterial color="#d5ad70" metalness={0.78} roughness={0.28} />
      </mesh>

      {/* Foliage follows both sides of the arch, leaving the lettering clear */}
      {flowers.map((flower, index) => (
        <group key={index} position={[flower.x, flower.y, flower.z]}>
          <mesh position={[-0.12, 0.055, -0.018]} rotation={[0.15, 0, flower.angle]} scale={[0.17, 0.07, 0.025]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#41684a" roughness={0.86} />
          </mesh>
          <mesh position={[0.13, -0.055, -0.016]} rotation={[-0.12, 0, -flower.angle]} scale={[0.16, 0.065, 0.024]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#557b55" roughness={0.86} />
          </mesh>
          <Rose position={[0, 0, 0.015]} scale={flower.scale} color={flower.color} />
        </group>
      ))}

      {/* A few loose leaves add a natural cascading edge */}
      {[
        [-4.46, 1.02, -4.27, -0.35], [-4.38, 0.62, -4.27, 0.5],
        [-4.18, 0.32, -4.27, -0.2], [4.46, 1.02, -4.27, 0.35],
        [4.38, 0.62, -4.27, -0.5], [4.18, 0.32, -4.27, 0.2]
      ].map(([x, y, z, rotation], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[0, 0, rotation]} scale={[0.19, 0.075, 0.026]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={index % 2 ? '#557b55' : '#41684a'} roughness={0.86} />
        </mesh>
      ))}
    </group>
  )
}

function CurtainBackdrop() {
  return (
    <group>
      {/* Main full-height curtains: burgundy sides with a soft blush centre */}
      <CurtainPanel
        position={[-4.18, 1.18, -4.70]}
        width={2.95}
        height={5.45}
        color="#632541"
        folds={9}
        phase={0.4}
        amplitude={0.075}
      />
      <CurtainPanel
        position={[4.18, 1.18, -4.70]}
        width={2.95}
        height={5.45}
        color="#632541"
        folds={9}
        phase={1.1}
        amplitude={0.075}
      />
      <CurtainPanel
        position={[0, 1.18, -4.73]}
        width={5.65}
        height={5.45}
        color="#c58b9e"
        folds={14}
        phase={0.7}
        amplitude={0.052}
      />

      {/* Gathered top curtain header */}
      <CurtainPanel
        position={[0, 3.98, -4.61]}
        width={11.25}
        height={0.42}
        color="#7b304d"
        folds={24}
        phase={0.2}
        amplitude={0.045}
      />

      {/* Layered diagonal fabric swag, inspired by the reference backdrop */}
      <SwagDrape color="#692642" bandWidth={0.82} phase={0.3} yShift={-0.06} />
      <SwagDrape color="#e0a9b6" bandWidth={0.58} phase={1.0} yShift={0.04} opacity={0.96} />

      {/* Small fabric tie details at the two outer ends */}
      <mesh position={[-4.73, 0.16, -4.30]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.95, 0.16, 0.08]} />
        <meshStandardMaterial color="#d99eae" roughness={0.88} />
      </mesh>
      <mesh position={[4.73, 0.16, -4.30]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.95, 0.16, 0.08]} />
        <meshStandardMaterial color="#d99eae" roughness={0.88} />
      </mesh>

      <FloralArch />
    </group>
  )
}


// A small animated fountain of white-hot and golden sparks.
function SparklerFountain({ position }) {
  const pointsRef = useRef()
  const particleCount = 115

  const particles = useMemo(() => {
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)
    const items = []

    for (let i = 0; i < particleCount; i++) {
      items.push({
        age: Math.random() * 0.7,
        life: 0.38 + Math.random() * 0.42,
        vx: (Math.random() - 0.5) * 1.35,
        vy: 1.25 + Math.random() * 1.15,
        vz: (Math.random() - 0.5) * 0.8,
      })
    }

    return { positions, colors, items }
  }, [])

  useFrame((_, delta) => {
    const geometry = pointsRef.current?.geometry
    if (!geometry) return

    const dt = Math.min(delta, 0.04)

    particles.items.forEach((particle, i) => {
      particle.age += dt

      if (particle.age >= particle.life) {
        particle.age = 0
        particle.life = 0.38 + Math.random() * 0.42
        particle.vx = (Math.random() - 0.5) * 1.35
        particle.vy = 1.25 + Math.random() * 1.15
        particle.vz = (Math.random() - 0.5) * 0.8
      }

      const t = particle.age
      const fade = 1 - t / particle.life
      const p = i * 3

      particles.positions[p] = particle.vx * t
      particles.positions[p + 1] = particle.vy * t - 1.75 * t * t
      particles.positions[p + 2] = particle.vz * t

      // Sparks begin nearly white and become warm golden as they fade.
      particles.colors[p] = fade
      particles.colors[p + 1] = 0.92 * fade
      particles.colors[p + 2] = (0.68 - 0.48 * (t / particle.life)) * fade
    })

    geometry.attributes.position.needsUpdate = true
    geometry.attributes.color.needsUpdate = true
  })

  return (
    <group position={position}>
      {/* Slim metallic sparkler stick */}
      <mesh position={[0, -0.37, 0]}>
        <cylinderGeometry args={[0.018, 0.022, 0.76, 12]} />
        <meshStandardMaterial
          color="#9b8b78"
          metalness={0.88}
          roughness={0.28}
        />
      </mesh>

      {/* Dark red band near the bottom, like a real sparkler casing */}
      <mesh position={[0, -0.68, 0]}>
        <cylinderGeometry args={[0.023, 0.023, 0.09, 12]} />
        <meshStandardMaterial
          color="#9d2925"
          metalness={0.45}
          roughness={0.38}
        />
      </mesh>

      {/* Bright ignition point */}
      <mesh>
        <sphereGeometry args={[0.035, 12, 12]} />
        <meshBasicMaterial color="#fff4d2" />
      </mesh>

      {/* Animated sparks */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={particles.positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={particleCount}
            array={particles.colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.038}
          vertexColors
          transparent
          opacity={0.95}
          blending={2}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <pointLight color="#ffbd66" intensity={0.45} distance={1.3} />
    </group>
  )
}

function BirthdayRoom() {
  return (
    <>
      {/* Brighter room ambience */}
      <color attach="background" args={['#49313b']} />

      <ambientLight intensity={1.15} />

      <hemisphereLight
        skyColor="#ffe8c2"
        groundColor="#6b3c35"
        intensity={1.35}
      />

      {/* Warm spotlights */}
      <spotLight
        position={[-4, 4, 1]}
        angle={0.75}
        intensity={48}
        color="#ffe0a3"
        penumbra={0.8}
        distance={16}
      />

      <spotLight
        position={[4, 4, 1]}
        angle={0.75}
        intensity={48}
        color="#ffe0a3"
        penumbra={0.8}
        distance={16}
      />

      <pointLight
        position={[0, 3, 1]}
        intensity={4.5}
        color="#ffd09a"
        distance={14}
      />

      <pointLight
        position={[0, 1, 3]}
        intensity={2.2}
        color="#fff0d6"
        distance={12}
      />

      {/* Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.5, 0]}
        receiveShadow
      >
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial
          color="#8b4b35"
          roughness={0.75}
        />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 1.5, -5]} receiveShadow>
        <boxGeometry args={[12, 6, 0.3]} />
        <meshStandardMaterial
          color="#8f3e35"
          roughness={0.85}
        />
      </mesh>

      {/* Side walls */}
      <mesh position={[-6, 1.5, 0]}>
        <boxGeometry args={[0.3, 6, 10]} />
        <meshStandardMaterial color="#c56b43" />
      </mesh>

      <mesh position={[6, 1.5, 0]}>
        <boxGeometry args={[0.3, 6, 10]} />
        <meshStandardMaterial color="#c56b43" />
      </mesh>

      {/* New layered curtain and floral birthday backdrop */}
      <CurtainBackdrop />

      {/* Soft glow behind the birthday lettering */}
      <pointLight position={[0, 3.0, -4.12]} intensity={1.8} color="#ffdce8" distance={4.2} />

      {/* Birthday heading - soft champagne blush to complement the curtains */}
      <Text
        position={[0, 3.30, -4.18]}
        fontSize={0.55}
        color="#F8E2DF"
        anchorX="center"
        outlineWidth={0.018}
        outlineColor="#71334B"
      >
        HAPPY BIRTHDAY DEEPIKA!
      </Text>

      {/* Simple #27 text below the birthday heading - no background or frame */}
      <Text
        position={[0, 2.83, -4.18]}
        fontSize={0.34}
        color="#EAC2B8"
        anchorX="center"
        outlineWidth={0.01}
        outlineColor="#71334B"
      >
        #27
      </Text>

      {/* Left wall - Deepika in orange saree */}
      <WallPhoto
        image={`${import.meta.env.BASE_URL}images/deepika-left.jpg`}
        position={[-5.78, 1.4, -0.5]}
        rotation={[0, Math.PI / 2, 0]}
      />




      {/* Right wall - Deepika close-up portrait */}
      <WallPhoto
        image={`${import.meta.env.BASE_URL}images/deepika-right.jpg`}
        position={[5.78, 1.4, -0.5]}
        rotation={[0, -Math.PI / 2, 0]}
      />




      {/* Second photo on the left wall */}
      <WallPhoto
        image={`${import.meta.env.BASE_URL}images/deepika-left-2.jpg`}
        position={[-5.78, 1.4, 2.4]}
        rotation={[0, Math.PI / 2, 0]}
      />

      {/* Second photo on the right wall */}
      <WallPhoto 

image={`${import.meta.env.BASE_URL}images/deepika-right-2.jpg`}      
        position={[5.78, 1.4, 2.4]}
        rotation={[0, -Math.PI / 2, 0]}
      />


      {/* Floor balloons gathered near the birthday wall, leaving the cake area open */}
      {[
        // Dense left-side pile along the back wall
        { x: -5.00, z: -4.10, s: 0.92, c: '#ff3b30', r: [0.08, 0.1, -0.12] },
        { x: -4.30, z: -4.18, s: 0.86, c: '#ffcc33', r: [-0.05, 0.2, 0.1] },
        { x: -3.60, z: -4.02, s: 0.82, c: '#ff69b4', r: [0.12, -0.1, 0.16] },
        { x: -2.90, z: -3.92, s: 0.78, c: '#b783d5', r: [-0.08, 0.25, -0.08] },

        { x: -5.20, z: -3.48, s: 0.84, c: '#3478f6', r: [0.06, -0.2, 0.12] },
        { x: -4.50, z: -3.55, s: 0.96, c: '#ff7b32', r: [0.1, 0.15, -0.16] },
        { x: -3.80, z: -3.42, s: 0.88, c: '#f4dfc9', r: [-0.12, 0.05, 0.1] },
        { x: -3.10, z: -3.35, s: 0.82, c: '#ff3b30', r: [0.08, 0.1, -0.12] },

        { x: -5.00, z: -2.92, s: 0.86, c: '#ff69b4', r: [0.06, -0.15, 0.12] },
        { x: -4.30, z: -2.98, s: 0.90, c: '#b783d5', r: [-0.08, 0.18, -0.1] },
        { x: -3.60, z: -2.82, s: 0.82, c: '#ffcc33', r: [0.1, 0.12, -0.08] },
        { x: -2.90, z: -2.72, s: 0.80, c: '#3478f6', r: [-0.05, -0.2, 0.1] },

        { x: -4.80, z: -2.42, s: 0.78, c: '#ff7b32', r: [0.08, 0.16, -0.12] },
        { x: -4.10, z: -2.48, s: 0.84, c: '#f4dfc9', r: [-0.1, -0.12, 0.14] },
        { x: -3.40, z: -2.34, s: 0.78, c: '#ff3b30', r: [0.12, -0.1, 0.08] },
        { x: -2.70, z: -2.35, s: 0.76, c: '#ff69b4', r: [-0.06, 0.2, -0.12] },
        { x: -4.55, z: -3.05, s: 0.72, c: '#ffcc33', r: [0.08, -0.16, 0.1] },

        // Matching right-side pile along the back wall
        { x: 5.00, z: -4.10, s: 0.92, c: '#3478f6', r: [-0.08, 0.1, 0.12] },
        { x: 4.30, z: -4.18, s: 0.86, c: '#ff7b32', r: [0.05, -0.2, -0.1] },
        { x: 3.60, z: -4.02, s: 0.82, c: '#ffcc33', r: [-0.12, 0.1, -0.16] },
        { x: 2.90, z: -3.92, s: 0.78, c: '#ff69b4', r: [0.08, -0.25, 0.08] },

        { x: 5.20, z: -3.48, s: 0.84, c: '#ff3b30', r: [-0.06, 0.2, -0.12] },
        { x: 4.50, z: -3.55, s: 0.96, c: '#f4dfc9', r: [-0.1, -0.15, 0.16] },
        { x: 3.80, z: -3.42, s: 0.88, c: '#3478f6', r: [0.12, -0.05, -0.1] },
        { x: 3.10, z: -3.35, s: 0.82, c: '#b783d5', r: [-0.06, 0.15, -0.12] },

        { x: 5.00, z: -2.92, s: 0.86, c: '#ffcc33', r: [-0.06, 0.15, -0.12] },
        { x: 4.30, z: -2.98, s: 0.90, c: '#ff7b32', r: [0.08, -0.18, 0.1] },
        { x: 3.60, z: -2.82, s: 0.82, c: '#ff69b4', r: [-0.1, -0.12, 0.08] },
        { x: 2.90, z: -2.72, s: 0.80, c: '#f4dfc9', r: [0.05, 0.2, -0.1] },

        { x: 4.80, z: -2.42, s: 0.78, c: '#3478f6', r: [-0.08, -0.16, 0.12] },
        { x: 4.10, z: -2.48, s: 0.84, c: '#ff3b30', r: [0.1, 0.12, -0.14] },
        { x: 3.40, z: -2.34, s: 0.78, c: '#b783d5', r: [-0.12, 0.1, -0.08] },
        { x: 2.70, z: -2.35, s: 0.76, c: '#ff69b4', r: [0.06, -0.2, 0.12] },
        { x: 4.55, z: -3.05, s: 0.72, c: '#ffcc33', r: [-0.08, 0.16, -0.1] },

        // Three smaller balloons directly behind the cake, close to the backdrop
        { x: -1.05, z: -4.02, s: 0.66, c: '#ffcc33', r: [0.08, 0.15, -0.12] },
        { x: 0.00, z: -4.12, s: 0.70, c: '#ff69b4', r: [-0.08, -0.15, 0.1] },
        { x: 1.05, z: -4.02, s: 0.66, c: '#ff7b32', r: [0.1, 0.1, 0.12] }
      ].map((balloon, index) => (
        <Balloon
          key={index}
          position={[
            balloon.x,
            -1.5 + 0.43 * balloon.s,
            balloon.z
          ]}
          color={balloon.c}
          scale={balloon.s}
          rotation={balloon.r}
        />
      ))}

      {/* Royal Three-Tier Birthday Cake */}

      {/* Bottom tier */}
      <mesh position={[0, -0.57, -1]} castShadow>
        <cylinderGeometry args={[0.78, 0.80, 0.64, 64]} />
        <meshPhysicalMaterial
          color="#fff4e9"
          roughness={0.3}
          clearcoat={0.5}
        />
      </mesh>

      {/* Middle tier */}
      <mesh position={[0, -0.06, -1]} castShadow>
        <cylinderGeometry args={[0.56, 0.59, 0.40, 64]} />
        <meshPhysicalMaterial
          color="#fff7ee"
          roughness={0.28}
          clearcoat={0.5}
        />
      </mesh>

      {/* Top tier */}
      <mesh position={[0, 0.29, -1]} castShadow>
        <cylinderGeometry args={[0.36, 0.39, 0.30, 64]} />
        <meshPhysicalMaterial
          color="#fff1e7"
          roughness={0.27}
          clearcoat={0.5}
        />
      </mesh>

      {/* Rose-gold decorative rings */}
      {[
        [0.80, -0.87],
        [0.80, -0.27],
        [0.59, -0.26],
        [0.59, 0.14],
        [0.39, 0.14],
        [0.39, 0.44]
      ].map(([radius, y], i) => (
        <mesh
          key={i}
          position={[0, y, -1]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[radius, 0.018, 10, 64]} />
          <meshStandardMaterial
            color="#c58a65"
            metalness={0.8}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* Pearl decorations */}
      {[
        { radius: 0.79, y: -0.80, count: 32 },
        { radius: 0.58, y: -0.20, count: 26 },
        { radius: 0.38, y: 0.20, count: 20 }
      ].map((row, r) =>
        Array.from({ length: row.count }, (_, i) => {
          const angle = (i / row.count) * Math.PI * 2

          return (
            <mesh
              key={`${r}-${i}`}
              position={[
                Math.cos(angle) * row.radius,
                row.y,
                -1 + Math.sin(angle) * row.radius
              ]}
            >
              <sphereGeometry args={[0.023, 12, 12]} />
              <meshStandardMaterial
                color="#f4dfc9"
                metalness={0.25}
                roughness={0.2}
              />
            </mesh>
          )
        })
      )}

      {/* Rose-gold leaf decorations on the front */}
      {[-0.45, -0.22, 0, 0.22, 0.45].map((x, i) => (
        <group key={i} position={[x, -0.55, -0.20]}>
          <mesh rotation={[0, 0, i % 2 ? 0.5 : -0.5]}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial
              color="#c58a65"
              metalness={0.8}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}

      {/* Decorative pink roses */}
      {[
        [-0.48, -0.48, -0.19],
        [0.48, -0.63, -0.20],
        [-0.18, 0.06, -0.55]
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh>
            <sphereGeometry args={[0.10, 20, 20]} />
            <meshStandardMaterial
              color="#dc929b"
              roughness={0.4}
            />
          </mesh>

          {Array.from({ length: 6 }, (_, j) => {
            const angle = (j / 6) * Math.PI * 2

            return (
              <mesh
                key={j}
                position={[
                  Math.cos(angle) * 0.07,
                  Math.sin(angle) * 0.07,
                  0.025
                ]}
                scale={[0.065, 0.045, 0.025]}
              >
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial
                  color={j % 2 ? "#e7a8ad" : "#cf7f8b"}
                  roughness={0.4}
                />
              </mesh>
            )
          })}
        </group>
      ))}

      {/* Gold cake board */}
      <mesh position={[0, -0.92, -1]}>
        <cylinderGeometry args={[0.92, 0.92, 0.06, 64]} />
        <meshStandardMaterial
          color="#d5a16e"
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>

      {/* Three photo-style sparkler fountain candles */}
      <SparklerFountain position={[-0.22, 0.82, -1.02]} />
      <SparklerFountain position={[0, 0.82, -1.02]} />
      <SparklerFountain position={[0.22, 0.82, -1.02]} />

      {/* Decorative lights */}
      {[-4, -2, 0, 2, 4].map((x) => (
        <pointLight
          key={x}
          position={[x, 2.8, -4.3]}
          intensity={0.5}
          distance={3}
          color="#ffd166"
        />
      ))}

      {/* Camera controls */}
      <OrbitControls
        enablePan={false}
        minDistance={4}
        maxDistance={12}
        maxPolarAngle={Math.PI / 2}
      />
    </>
  )
}

function App() {
  const [entered, setEntered] = useState(false)
  const audioRef = useRef(null)

  const handleEnterMuseum = () => {
    const audio = audioRef.current

    if (audio) {
      audio.volume = 0.65
      // Music is optional: the museum opens even before the audio file is added.
      audio.play().catch(() => {})
    }

    setEntered(true)
  }

  const handleBackToEntrance = () => {
    const audio = audioRef.current

    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }

    setEntered(false)
  }

  return (
    <div className="birthday-page">
      {/* Add your chosen track later as public/audio/happy-birthday.mp3 */}
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}audio/happy-birthday.mp3`}
        loop
        preload="none"
      />

      {!entered ? (
        <main className="birthday-card">
          <p className="museum-label">✦ A SPECIAL PLACE FOR YOU ✦</p>

          <h1>
            HAPPY
            <span>BIRTHDAY</span>
            DEEPIKA!
          </h1>

          <div className="cake">🎂</div>

          <p className="birthday-message">
            Today, the whole museum celebrates YOU!
          </p>

          <p className="birthday-subtitle">
            A little world filled with memories, smiles and surprises.
          </p>

          <button
            className="enter-button"
            onClick={handleEnterMuseum}
          >
            Surprise!
          </button>

          <p className="bottom-message">Made with ❤️ just for you</p>
        </main>
      ) : (
        <div className="museum-scene">
          <Canvas camera={{ position: [0, 2, 8], fov: 50 }}>
            <BirthdayRoom />
          </Canvas>

          <button
            className="back-button"
            onClick={handleBackToEntrance}
          >
            ← Back to entrance
          </button>
        </div>
      )}
    </div>
  )
}

export default App
