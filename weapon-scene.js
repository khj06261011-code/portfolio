import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// 관리자 무기3.glb 표시용 Three.js 씬
// 중요: 이 JS 파일과 GLB 파일을 같은 폴더에 넣어주세요.

const CONFIG = {
  backgroundColor: 0x08090b,
  modelFile: "./관리자 무기3.glb",
  modelSize: 4.2,
  autoRotate: true,
  rotateSpeed: 0.25,
  cameraFov: 38,
  cameraDistance: 8,
  maxPixelRatio: 1.7
};

// GLB 파일 경로: 한글/공백이 포함된 파일명도 URL로 안전하게 처리
const MODEL_URL = new URL(CONFIG.modelFile, import.meta.url).href;

// three-scene.js와 동일하게 #webgl-container를 사용
const host = document.querySelector("#webgl-container");

if (!host) {
  console.error('Three.js를 표시할 요소가 없습니다. HTML에 <div id="webgl-container"></div>를 추가하세요.');
} else {
  // 컨테이너 높이가 0이면 캔버스가 보이지 않으므로 기본 높이 지정
  if (host.clientHeight === 0) {
    host.style.minHeight = "500px";
  }
  if (!host.style.position) {
    host.style.position = "relative";
  }

  // 섹션 1: 기본 씬 설정
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CONFIG.backgroundColor);

  const camera = new THREE.PerspectiveCamera(
    CONFIG.cameraFov,
    host.clientWidth / Math.max(host.clientHeight, 1),
    0.1,
    100
  );
  camera.position.set(0, 0, CONFIG.cameraDistance);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio));
  renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || 500);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  // 섹션 2: 조명 설정
  scene.add(new THREE.AmbientLight(0xffffff, 1.4));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(4, 6, 5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x9dbbff, 1.5);
  fillLight.position.set(-5, 2, 4);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffd6a0, 2);
  rimLight.position.set(0, 4, -5);
  scene.add(rimLight);

  // 섹션 3: 모델 그룹
  const modelGroup = new THREE.Group();
  scene.add(modelGroup);

  // 섹션 4: GLB 모델 로딩
  const loader = new GLTFLoader();

  loader.load(
    MODEL_URL,
    (gltf) => {
      const model = gltf.scene;

      // 모델의 바운딩 박스를 계산해 중심과 크기를 자동 보정
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();

      bounds.getSize(size);
      bounds.getCenter(center);

      // 모델 중심을 원점으로 이동
      model.position.set(-center.x, -center.y, -center.z);

      // 모델의 가장 긴 축을 기준으로 크기 통일
      const maxAxis = Math.max(size.x, size.y, size.z);
      if (maxAxis > 0) {
        model.scale.setScalar(CONFIG.modelSize / maxAxis);
      }

      // 원본 GLB의 재질과 텍스처는 그대로 유지
      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
          if (object.material) {
            object.material.side = THREE.DoubleSide;
            object.material.needsUpdate = true;
          }
        }
      });

      modelGroup.add(model);
      console.log("GLB 모델 로딩 완료:", MODEL_URL);
    },
    (progress) => {
      if (progress.total > 0) {
        console.log(`모델 로딩 중: ${Math.round(progress.loaded / progress.total * 100)}%`);
      }
    },
    (error) => {
      console.error("GLB 모델 로딩 실패:", MODEL_URL, error);
      host.dataset.error = "모델을 불러오지 못했습니다. 파일 경로와 서버 실행 여부를 확인하세요.";
    }
  );

  // 섹션 5: 마우스 움직임에 반응하는 시점
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  window.addEventListener("pointermove", (event) => {
    pointer.targetX = (event.clientX / window.innerWidth - 0.5) * 0.35;
    pointer.targetY = (event.clientY / window.innerHeight - 0.5) * 0.2;
  }, { passive: true });

  // 섹션 6: 반응형 화면 크기 조절
  function resize() {
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || 500;

    camera.aspect = width / height;
    camera.position.z = width < 700
      ? CONFIG.cameraDistance + 2
      : CONFIG.cameraDistance;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio));
    renderer.setSize(width, height);
  }

  window.addEventListener("resize", resize);
  resize();

  // 섹션 7: 애니메이션
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    if (CONFIG.autoRotate) {
      modelGroup.rotation.y += delta * CONFIG.rotateSpeed;
    }

    // 마우스 위치에 따라 부드럽게 기울어짐
    modelGroup.rotation.x += (pointer.targetY - modelGroup.rotation.x) * 0.025;
    modelGroup.rotation.z += (-pointer.targetX - modelGroup.rotation.z) * 0.025;

    renderer.render(scene, camera);
  }

  animate();
}
