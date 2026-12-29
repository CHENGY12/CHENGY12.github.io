/* A small 3D renderer that draws like a pen: white solids, flat shade, real shadows and ink outlines.
 * Model   collects solids and finds their edges; an edge is drawn when it is a sharp corner or lies on the outline.
 * Pen3D   draws a model with an orthographic camera: shadow map, depth, solids, then lines as smooth strokes. */
(function () {
  'use strict';
  const { sin, cos, hypot, PI, max, min, round, abs } = Math;
  const M4 = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], size: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    rx: a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, ry: a => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, rz: a => { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    chain: (...m) => m.reduce((a, b) => M4.mul(a, b)), at: (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]],
    basis(d, scale, target = [0, 0, 0]) {                                  // looking along -d, y up, as a world-to-view matrix
      const l = hypot(...d), z = d.map(v => v / l), h = hypot(z[0], z[2]) || 1e-6, x = [z[2] / h, 0, -z[0] / h], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      return [x[0] * scale, y[0] * scale, z[0], 0, x[1] * scale, y[1] * scale, z[1], 0, x[2] * scale, y[2] * scale, z[2], 0, -dot(x, target) * scale, -dot(y, target) * scale, -dot(z, target), 1];
    }
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  class Model {
    constructor() { this.tri = []; this.edge = []; }
    add(verts, faces, { m = M4.id(), part = 0, mat = 0, crease = 38, smooth = false, w = 1, lines = true, skip = null } = {}) {
      const P = verts.map(v => M4.at(m, v)), weld = new Map(), id = P.map(p => { const k = p.map(v => round(v * 2000)).join(); if (!weld.has(k)) weld.set(k, weld.size); return weld.get(k); });
      const F = faces.map(f => { let n = [0, 0, 0]; f.forEach((a, i) => { const p = P[a], q = P[f[(i + 1) % f.length]]; n = [n[0] + (p[1] - q[1]) * (p[2] + q[2]), n[1] + (p[2] - q[2]) * (p[0] + q[0]), n[2] + (p[0] - q[0]) * (p[1] + q[1])]; }); return unit(n); });
      const cs = cos(crease * PI / 180), at = new Map(); faces.forEach((f, i) => f.forEach(a => { const k = id[a]; at.has(k) ? at.get(k).push(i) : at.set(k, [i]); }));
      const N = (i, a) => { if (!smooth) return F[i]; let n = [0, 0, 0]; for (const j of at.get(id[a])) if (dot(F[i], F[j]) > cs) n = [n[0] + F[j][0], n[1] + F[j][1], n[2] + F[j][2]]; return unit(n); };
      faces.forEach((f, i) => { for (let j = 1; j < f.length - 1; j++) for (const a of [f[0], f[j], f[j + 1]]) this.tri.push(...P[a], ...N(i, a), part, mat); });
      if (!lines) return this;
      const E = new Map(); faces.forEach((f, i) => f.forEach((a, j) => { const b = f[(j + 1) % f.length], x = id[a], y = id[b]; if (x === y) return; const k = x < y ? x + '_' + y : y + '_' + x, e = E.get(k); e ? e[2].push(i) : E.set(k, [a, b, [i]]); }));
      for (const [a, b, f] of E.values()) { const n0 = F[f[0]], n1 = F[f[1] ?? f[0]], d = dot(n0, n1), kind = f.length < 2 ? 2 : d < cs ? 1 : 0; if (f.length > 1 && d > .99995 || skip?.(P[a], P[b], n0, n1)) continue; this.edge.push(...P[a], ...P[b], ...n0, ...n1, part, kind, kind ? w : 1.2); }
      return this;
    }
    lines(list, { m = M4.id(), part = 0, w = .75 } = {}) { list.forEach(l => { for (let i = 0; i < l.length - 1; i++) this.edge.push(...M4.at(m, l[i]), ...M4.at(m, l[i + 1]), 0, 1, 0, 0, 1, 0, part, 2, w); }); return this; }
    box(w, h, d, o) { const x = w / 2, z = d / 2; return this.add([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], [-x, 0, -z], [x, 0, -z], [x, h, -z], [-x, h, -z]], [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]], o); }
    tube(r0, r1, h, o = {}) {                                              // cylinder, cone or disc standing on y = 0
      const n = o.n || 36, V = [], F = [], ring = (r, y) => { const s = V.length; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; V.push([cos(a) * r, y, -sin(a) * r]); } return s; };
      const a = ring(r0, 0); if (r1 > 1e-4) { const b = ring(r1, h); for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([a + i, a + j, b + j, b + i]); } if (o.top !== false) F.push([...Array(n).keys()].map(i => b + i)); } else { V.push([0, h, 0]); for (let i = 0; i < n; i++) F.push([a + i, a + (i + 1) % n, V.length - 1]); }
      if (o.bottom !== false) F.push([...Array(n).keys()].map(i => a + n - 1 - i)); return this.add(V, F, { smooth: true, ...o });
    }
    ball(r, o = {}) {                                                      // sphere, or its cap above `cut` (0 = whole, .5 = upper half)
      const n = o.n || 44, k = o.k || 26, cut = o.cut || 0, V = [], F = [], end = PI * (1 - cut);
      for (let j = 0; j <= k; j++) { const b = end * j / k; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; V.push([sin(b) * cos(a) * r, cos(b) * r, -sin(b) * sin(a) * r]); } }
      for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; if (!j) F.push([p, p + n, q + n]); else if (j === k - 1 && !cut) F.push([p, p + n, q]); else F.push([p, p + n, q + n, q]); }
      return this.add(V, F, { smooth: true, crease: 60, ...o });
    }
    prism(poly, d, o) {                                                    // a flat outline (x, y), counter-clockwise, pushed out along z
      const n = poly.length, V = [...poly.map(([x, y]) => [x, y, d / 2]), ...poly.map(([x, y]) => [x, y, -d / 2])], F = [[...Array(n).keys()], [...Array(n).keys()].map(i => 2 * n - 1 - i)]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, i + n, j + n, j]); } return this.add(V, F, o);
    }
    sheet(p, o) { return this.add(p, [[...p.keys()]], o); }
  }

  const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n', PARTS = 24;
  const PLACE = `uniform mat4 M[${PARTS}];uniform mat4 V;uniform vec2 half_;uniform float deep;vec4 clip(vec4 v){return vec4(v.xy/half_,-v.z/deep,1.);}`;
  const SRC = {
    solid: [`${PLACE}uniform mat4 S;uniform float reach;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 q;out vec3 N,P,T;flat out ivec2 Q;
      void main(){mat4 m=M[int(q.x)];vec4 w=m*vec4(p,1.);N=mat3(m)*n;P=w.xyz;Q=ivec2(q);vec4 s=S*vec4(P+normalize(N)*.035,1.);T=vec3(s.xy/reach,-s.z/reach)*.5+.5;gl_Position=clip(V*w);}`,
    `uniform highp sampler2DShadow sm;uniform vec3 sun,eye,lamp,cPaper,cSide,cShade,cWater,nTop,nSide,cMark;uniform vec4 lit;uniform vec4 tint[${PARTS}];in vec3 N,P,T;flat in ivec2 Q;out vec4 o;
      float shade(){float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(sm,T+vec3(vec2(x,y)*1.1/2048.,-.0012));return s/9.;}
      void main(){vec3 n=normalize(N);if(dot(n,eye)<0.)n=-n;                       // lit: sunlight, night, lamp, windows
        float l=smoothstep(0.,.16,dot(n,sun))*lit.x,s=l>.001?shade():1.;l*=s;
        vec3 d=mix(cShade,mix(cSide,cPaper,smoothstep(.15,.95,n.y)),l);d=mix(d,cSide,.35*(1.-lit.x));if(Q.y==4)d=mix(cWater,cPaper,.25*l);
        vec3 k=mix(nSide,nTop,.5+.5*n.y);if(Q.y==4)k=nSide*1.15;vec3 c=mix(d,k,lit.y);
        vec3 t=lamp-P;float r=length(t),g=lit.z*(.25+.75*max(dot(n,t/r),0.))/(1.+pow(r/1.05,2.4));if(Q.y==5)g=0.;c=mix(c,mix(c,cMark,mix(.75,.95,lit.y)),clamp(g*1.7,0.,1.)*mix(.35,1.,lit.y));
        if(Q.y==1)c=mix(c,cMark,lit.w);if(Q.y==2)c=mix(c,cMark,lit.z);
        vec4 h=tint[Q.x];c=mix(c,mix(cMark*mix(.9,1.,clamp(l+.4*lit.y+n.y*.3,0.,1.)),cMark,.3),h.a);o=vec4(c,1.);}`],
    depth: [`${PLACE}layout(location=0)in vec3 p;layout(location=2)in vec2 q;void main(){gl_Position=clip(V*M[int(q.x)]*vec4(p,1.));}`, 'out vec4 o;void main(){o=vec4(1.);}'],
    line: [`${PLACE}uniform vec3 eye;uniform float px,wide;layout(location=0)in vec2 c;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec3 n0;layout(location=4)in vec3 n1;layout(location=5)in vec3 k;flat out vec3 A,B;flat out float R;flat out int part;
      void main(){mat4 m=M[int(k.x)];mat3 r=mat3(m);float f=dot(r*n0,eye),g=dot(r*n1,eye);bool on=k.y>1.5||(k.y>.5?max(f,g)>0.:f*g<=0.);if(!on){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 u=clip(V*(m*vec4(a,1.))),v=clip(V*(m*vec4(b,1.)));vec2 h=half_*px;A=vec3((u.xy*.5+.5)*h*2.,u.z*.5+.5);B=vec3((v.xy*.5+.5)*h*2.,v.z*.5+.5);R=wide*k.z*px*.5;part=int(k.x);
        vec2 d=B.xy-A.xy;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);vec2 e=mix(A.xy,B.xy,c.x)+(d*(c.x*2.-1.)+vec2(-d.y,d.x)*c.y)*(R+1.);gl_Position=vec4(e/h-1.,0.,1.);}`,
    `uniform highp sampler2D zb;uniform float slack;flat in vec3 A,B;flat in float R;flat in int part;out vec4 o;
      void main(){vec2 d=B.xy-A.xy,q=gl_FragCoord.xy-A.xy;float l=dot(d,d),t=l>1e-6?clamp(dot(q,d)/l,0.,1.):0.;vec2 c=A.xy+d*t;float a=clamp(R+.5-length(gl_FragCoord.xy-c),0.,1.);if(a<=0.)discard;
        float z=mix(A.z,B.z,t)-slack;vec2 n=l>1e-6?vec2(-d.y,d.x)/sqrt(l)*1.6:vec2(1.6,0.);ivec2 m=textureSize(zb,0)-1;float s=0.;for(int i=-1;i<=1;i++)s=max(s,step(z,texelFetch(zb,clamp(ivec2(c+n*float(i)),ivec2(0),m),0).r));
        a*=s;if(a<=0.)discard;o=vec4(a);}`],
    ink: ['layout(location=0)in vec2 c;void main(){gl_Position=vec4(c.x*2.-1.,c.y,0.,1.);}', 'uniform sampler2D lines;uniform vec4 ink;out vec4 o;void main(){float a=texelFetch(lines,ivec2(gl_FragCoord.xy),0).r*ink.a;o=vec4(ink.rgb*a,a);}']
  };

  class Pen3D {
    constructor(canvas, model) {
      const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) throw new Error('no WebGL 2'); this.cv = canvas;
      const x = gl.getExtension('WEBGL_debug_renderer_info'); if (x && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL))) throw new Error('3D is only imitated here');   // PlainPen is faster than that
      const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, HEAD + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      this.pr = {}; for (const k in SRC) { const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, SRC[k][0])); gl.attachShader(p, make(gl.FRAGMENT_SHADER, SRC[k][1])); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } this.pr[k] = { p, u }; }
      this.sets = []; if (model) this.load(model);
      this.shadow = this.target(2048, 2048, true); this.M = new Float32Array(PARTS * 16); for (let i = 0; i < PARTS; i++) this.M.set(M4.id(), i * 16); this.tint = new Float32Array(PARTS * 4);
    }
    target(w, h, compare) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); const s = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v); s(gl.TEXTURE_MIN_FILTER, compare ? gl.LINEAR : gl.NEAREST); s(gl.TEXTURE_MAG_FILTER, compare ? gl.LINEAR : gl.NEAREST); s(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); s(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (compare) { s(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); s(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, w, h }; }
    load(model, dynamic = false) {                                         // a set is one vertex buffer of solids and one of edges
      const gl = this.gl, s = { solid: gl.createVertexArray(), line: gl.createVertexArray(), tri: gl.createBuffer(), edge: gl.createBuffer(), use: dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW };
      gl.bindVertexArray(s.solid); gl.bindBuffer(gl.ARRAY_BUFFER, s.tri); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
      gl.bindVertexArray(s.line); if (!this.quad) { this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW); } gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.edge); [[1, 0], [2, 12], [3, 24], [4, 36], [5, 48]].forEach(([l, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 60, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null);
      this.sets.push(s); this.fill(s, model); return s;
    }
    fill(s, model) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, s.tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(model.tri), s.use); gl.bindBuffer(gl.ARRAY_BUFFER, s.edge); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(model.edge), s.use); s.nt = model.tri.length / 8; s.ne = model.edge.length / 15; }
    part(i, m) { this.M.set(m, i * 16); }
    draw(v) {                                                              // v: w, h, dpr, eye, scale, target, sun, lamp, lit, colours, wide
      const gl = this.gl, W = round(v.w * v.dpr), H = round(v.h * v.dpr); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; if (this.z) { gl.deleteTexture(this.z.t); gl.deleteFramebuffer(this.z.f); gl.deleteTexture(this.l.t); gl.deleteFramebuffer(this.l.f); } this.z = this.target(W, H, false); const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.l = { t, f }; }
      const reach = v.reach || 7.2, deep = 24, cam = M4.basis(v.eye, v.scale, v.target), light = M4.basis(v.sun, 1, v.target), eye = unit(v.eye), sun = unit(v.sun);
      const base = (k, m, hx, hy, d) => { const { p, u } = this.pr[k]; gl.useProgram(p); gl.uniformMatrix4fv(u.M, false, this.M); gl.uniformMatrix4fv(u.V, false, m); gl.uniform2f(u.half_, hx, hy); gl.uniform1f(u.deep, d); return u; };
      const solids = () => this.sets.forEach(s => { if (s.nt && !s.off) { gl.bindVertexArray(s.solid); gl.drawArrays(gl.TRIANGLES, 0, s.nt); } });
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.f); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); if (v.lit[0] > .001 && !v.flat) { base('depth', light, reach, reach, reach); solids(); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.z.f); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); base('depth', cam, v.w / 2, v.h / 2, deep); solids();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      let u = base('solid', cam, v.w / 2, v.h / 2, deep); gl.uniformMatrix4fv(u.S, false, light); gl.uniform1f(u.reach, reach); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.lamp, v.lamp || [0, 0, 0]); gl.uniform4fv(u.lit, v.lit); gl.uniform4fv(u.tint, this.tint); for (const k in v.colors) if (u[k]) gl.uniform3fv(u[k], v.colors[k]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadow.t); gl.uniform1i(u.sm, 0); solids();
      u = base('line', cam, v.w / 2, v.h / 2, deep); gl.uniform3fv(u.eye, eye); gl.uniform1f(u.px, v.dpr); gl.uniform1f(u.wide, v.wide || 1.4); gl.uniform1f(u.slack, .055 / deep * .5 + 2e-5); gl.bindTexture(gl.TEXTURE_2D, this.z.t); gl.uniform1i(u.zb, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.l.f); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX); this.sets.forEach(s => { if (s.ne && !s.off) { gl.bindVertexArray(s.line); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.ne); } });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); { const { p, u } = this.pr.ink; gl.useProgram(p); gl.uniform4fv(u.ink, v.ink); gl.bindTexture(gl.TEXTURE_2D, this.l.t); gl.uniform1i(u.lines, 0); gl.bindVertexArray(this.sets[0].line); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.bindVertexArray(null); this.cam = cam;
    }
    see(p) { const q = M4.at(this.cam, p); return [q[0], -q[1], q[2]]; }     // where a point lands, in px from the centre
  }
  window.Solid = { M4, Model, Pen3D, unit, dot, cross, sub };
})();
