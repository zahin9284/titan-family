// Low-res render + analog post pass (grain, scanlines, lens curve, colour fringe, vignette, tracking tear).
import * as THREE from "three";

export function createPost(renderer) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: rt.texture }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) },
      exposure: { value: 1.0 }, grain: { value: 0.075 }, tear: { value: 0 }, curve: { value: 0.06 }, fringe: { value: 1.0 },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      precision highp float;
      uniform sampler2D tDiffuse; uniform float time, exposure, grain, tear, curve, fringe; uniform vec2 res;
      varying vec2 vUv;
      float hash(vec2 p){ p = fract(p*vec2(443.897,441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
      void main(){
        vec2 uv = vUv; vec2 cc = uv - 0.5; float r2 = dot(cc, cc);
        uv = 0.5 + cc * (1.0 + curve * r2);                       // lens curve
        float band = smoothstep(0.0, 0.02, abs(uv.y - fract(time*0.11)) ) ;
        uv.x += tear * (1.0 - band) * 0.02 * sin(uv.y*900.0 + time*40.0);
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0,0.0,0.0,1.0); return; }
        vec2 d = cc * 0.0035 * fringe;
        vec3 col = vec3(texture2D(tDiffuse, uv + d).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d).b);
        col *= exposure;
        col = aces(col);
        col = toSRGB(col);
        // fluorescent cast in the shadows
        float l = dot(col, vec3(0.299,0.587,0.114));
        col = mix(col, col * vec3(0.93, 1.03, 0.95), 1.0 - l);
        // scanlines + grain + vignette
        col *= 0.94 + 0.06 * sin(vUv.y * res.y * 3.14159);
        float n = hash(vUv * res + fract(time*7.13)*100.0) - 0.5;
        col += n * grain;
        col *= smoothstep(0.95, 0.25, r2 * 1.7);
        gl_FragColor = vec4(col, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const scene = new THREE.Scene(); scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const P = { scale: 0.62, uniforms: mat.uniforms };
  P.resize = (w, h, dpr) => {
    const k = Math.min(dpr, 1.5) * P.scale;
    rt.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    mat.uniforms.res.value.set(rt.width, rt.height);
  };
  P.render = (sceneMain, camera, time) => {
    mat.uniforms.time.value = time;
    renderer.setRenderTarget(rt); renderer.render(sceneMain, camera);
    renderer.setRenderTarget(null); renderer.render(scene, cam);
  };
  return P;
}
