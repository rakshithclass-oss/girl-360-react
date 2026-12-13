import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function PortraitScene({ autoRotate, spinSignal, resetSignal, onReady }) {
  const hostRef = useRef(null);
  const stateRef = useRef({ autoRotate, spinSignal, resetSignal });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    stateRef.current = { autoRotate, spinSignal, resetSignal };
  }, [autoRotate, spinSignal, resetSignal]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    let animationId;
    let resizeObserver;
    let texture;
    let disposed = false;
    let pointerDown = false;
    let previousX = 0;
    let previousY = 0;
    let velocityY = 0;
    let velocityX = 0;
    let spinRemaining = 0;
    let lastSpinSignal = stateRef.current.spinSignal;
    let lastResetSignal = stateRef.current.resetSignal;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090b15');

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.15, 9.4);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (error) {
      host.innerHTML = '<div class="webgl-fallback">This browser could not start the 3D viewer. Please enable hardware acceleration and reload.</div>';
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.className = 'portrait-canvas';
    renderer.domElement.setAttribute('aria-label', 'Interactive three-dimensional portrait. Drag horizontally to rotate it through 360 degrees.');
    host.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.7);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffe6c6, 3.1);
    keyLight.position.set(-3.5, 5, 6);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x6b9cff, 17, 14);
    rimLight.position.set(3.5, 1.5, -2.5);
    scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xffbd7a, 9, 12);
    warmLight.position.set(-3, -2, 3);
    scene.add(warmLight);

    // A subtle star field gives the portrait a little depth without distracting from it.
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      starPositions[i * 3] = (Math.random() - 0.5) * 17;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      starPositions[i * 3 + 2] = -2 - Math.random() * 9;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ color: 0xc6d2ff, size: 0.018, transparent: true, opacity: 0.7, sizeAttenuation: true }),
    );
    scene.add(stars);

    const portraitGroup = new THREE.Group();
    portraitGroup.position.y = 0.05;
    scene.add(portraitGroup);

    // The uploaded image is used as a texture on a thin 3D photo panel.
    // This creates a 360-degree rotating display, not unseen camera angles of the subject.
    const loader = new THREE.TextureLoader();
    loader.load(
      '/portrait.webp',
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose();
          return;
        }
        texture = loadedTexture;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        const imageRatio = 292 / 742;
        const imageHeight = 5.05;
        const imageWidth = imageHeight * imageRatio;
        const frameWidth = imageWidth + 0.16;
        const frameHeight = imageHeight + 0.16;

        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(frameWidth, frameHeight, 0.12),
          new THREE.MeshStandardMaterial({
            color: 0xb48a55,
            metalness: 0.82,
            roughness: 0.24,
          }),
        );
        portraitGroup.add(frame);

        const front = new THREE.Mesh(
          new THREE.PlaneGeometry(imageWidth, imageHeight),
          new THREE.MeshStandardMaterial({ map: texture, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide }),
        );
        front.position.z = 0.066;
        portraitGroup.add(front);

        const back = new THREE.Mesh(
          new THREE.PlaneGeometry(imageWidth, imageHeight),
          new THREE.MeshStandardMaterial({ map: texture, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide }),
        );
        back.position.z = -0.066;
        back.rotation.y = Math.PI;
        portraitGroup.add(back);

        // Small gold corner details make the panel read like a framed display.
        const cornerMaterial = new THREE.MeshStandardMaterial({ color: 0xf4d39b, metalness: 0.9, roughness: 0.18 });
        const cornerGeo = new THREE.BoxGeometry(0.09, 0.035, 0.025);
        const insetX = frameWidth / 2 - 0.085;
        const insetY = frameHeight / 2 - 0.085;
        [[-insetX, insetY], [insetX, insetY], [-insetX, -insetY], [insetX, -insetY]].forEach(([x, y]) => {
          const detail = new THREE.Mesh(cornerGeo, cornerMaterial);
          detail.position.set(x, y, 0.079);
          portraitGroup.add(detail);
        });

        setLoaded(true);
        onReady?.(true);
      },
      undefined,
      () => {
        if (!disposed) onReady?.(false);
      },
    );

    // Floating circular pedestal beneath the portrait.
    const pedestalMaterial = new THREE.MeshStandardMaterial({ color: 0x171c2d, metalness: 0.78, roughness: 0.3 });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.18, 0.22, 96), pedestalMaterial);
    pedestal.position.set(0, -2.88, 0);
    scene.add(pedestal);

    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.98, 1.04, 0.055, 96),
      new THREE.MeshStandardMaterial({ color: 0x30364a, metalness: 0.85, roughness: 0.22 }),
    );
    topDisc.position.set(0, -2.745, 0);
    scene.add(topDisc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.018, 8, 120),
      new THREE.MeshStandardMaterial({ color: 0xe1bb7d, emissive: 0x6e421a, emissiveIntensity: 0.45, metalness: 0.9, roughness: 0.2 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -2.76;
    scene.add(ring);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(5.8, 96),
      new THREE.MeshBasicMaterial({ color: 0x0b0e1a, transparent: true, opacity: 0.7 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -3.02, 0);
    scene.add(floor);

    const onPointerDown = (event) => {
      pointerDown = true;
      previousX = event.clientX;
      previousY = event.clientY;
      velocityY = 0;
      velocityX = 0;
      renderer.domElement.setPointerCapture?.(event.pointerId);
      renderer.domElement.classList.add('is-dragging');
    };
    const onPointerMove = (event) => {
      if (!pointerDown) return;
      const dx = event.clientX - previousX;
      const dy = event.clientY - previousY;
      previousX = event.clientX;
      previousY = event.clientY;
      velocityY = dx * 0.008;
      velocityX = dy * 0.004;
      portraitGroup.rotation.y += velocityY;
      portraitGroup.rotation.x = THREE.MathUtils.clamp(portraitGroup.rotation.x + velocityX, -0.32, 0.32);
    };
    const onPointerUp = () => {
      pointerDown = false;
      renderer.domElement.classList.remove('is-dragging');
    };
    const onWheel = (event) => {
      event.preventDefault();
      camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * 0.004, 7.1, 12.2);
    };
    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') portraitGroup.rotation.y -= 0.16;
      if (event.key === 'ArrowRight') portraitGroup.rotation.y += 0.16;
      if (event.key === 'ArrowUp') portraitGroup.rotation.x = THREE.MathUtils.clamp(portraitGroup.rotation.x - 0.08, -0.32, 0.32);
      if (event.key === 'ArrowDown') portraitGroup.rotation.x = THREE.MathUtils.clamp(portraitGroup.rotation.x + 0.08, -0.32, 0.32);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    const resize = () => {
      if (!renderer || !host) return;
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const clock = new THREE.Clock();
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.04);
      const current = stateRef.current;

      if (current.resetSignal !== lastResetSignal) {
        lastResetSignal = current.resetSignal;
        portraitGroup.rotation.set(0, 0, 0);
        velocityX = 0;
        velocityY = 0;
        spinRemaining = 0;
      }
      if (current.spinSignal !== lastSpinSignal) {
        lastSpinSignal = current.spinSignal;
        spinRemaining = Math.PI * 2;
      }
      if (!pointerDown) {
        if (current.autoRotate) portraitGroup.rotation.y += delta * 0.42;
        else if (Math.abs(velocityY) > 0.0005) {
          portraitGroup.rotation.y += velocityY;
          velocityY *= 0.96;
        }
        if (Math.abs(velocityX) > 0.0005) {
          portraitGroup.rotation.x = THREE.MathUtils.clamp(portraitGroup.rotation.x + velocityX, -0.32, 0.32);
          velocityX *= 0.94;
        }
        if (spinRemaining > 0) {
          const step = Math.min(spinRemaining, delta * 2.8);
          portraitGroup.rotation.y += step;
          spinRemaining -= step;
        }
      }
      stars.rotation.y += delta * 0.008;
      pedestal.rotation.y -= delta * 0.035;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      texture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onReady]);

  return (
    <div className="scene-shell">
      {!loaded && <div className="scene-loading"><span className="loader-orbit" />Preparing the 3D portrait…</div>}
      <div className="scene-vignette" />
      <div ref={hostRef} className="scene-host" />
      <div className="scene-hint"><span className="hint-drag-icon">↔</span> DRAG TO ROTATE <i /> 360° VIEW</div>
    </div>
  );
}
