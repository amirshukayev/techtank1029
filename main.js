import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(1, 1, 1);
scene.add(light);
scene.add(new THREE.AmbientLight(0x404040));

const loader = new THREE.TextureLoader();
loader.load('/heightmap.png', (texture) => {
    const img = texture.image;
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, img.width, img.height);
    const data = imageData.data;

    const getHeight = (x, y) => {
        const index = (y * img.width + x) * 4;
        return data[index] / 255;
    };

    const segments = 200;
    const geometry = new THREE.PlaneGeometry(100, 100, segments, segments);
    const vertices = geometry.attributes.position.array;

    for (let i = 0; i < vertices.length / 3; i++) {
        const x = vertices[i * 3];
        const y = vertices[i * 3 + 1];

        const u = (x / 100 + 0.5) * (img.width - 1);
        const v = (y / 100 + 0.5) * (img.height - 1);

        const x0 = Math.floor(u);
        const x1 = Math.min(x0 + 1, img.width - 1);
        const y0 = Math.floor(v);
        const y1 = Math.min(y0 + 1, img.height - 1);

        const fx = u - x0;
        const fy = v - y0;

        const h00 = getHeight(x0, y0);
        const h10 = getHeight(x1, y0);
        const h01 = getHeight(x0, y1);
        const h11 = getHeight(x1, y1);

        const h0 = h00 * (1 - fx) + h10 * fx;
        const h1 = h01 * (1 - fx) + h11 * fx;
        const heightValue = h0 * (1 - fy) + h1 * fy;

        vertices[i * 3 + 2] = heightValue * 50;
    }

    geometry.computeVertexNormals();

    loader.load('/diffuse.png', (diffuseTexture) => {
        const material = new THREE.MeshStandardMaterial({
            map: diffuseTexture,
            wireframe: false
        });
        const terrain = new THREE.Mesh(geometry, material);
        terrain.rotation.x = -Math.PI / 2;
        scene.add(terrain);
    });
});

camera.position.set(0, 50, 50);
camera.lookAt(0, 0, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2;

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

animate();