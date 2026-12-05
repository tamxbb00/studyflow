import { useEffect, useRef, useState } from 'react'

/* Liquid background, ported from the TAMX Vault site (fluid.js).
   A small WebGL fluid drifts by itself and is stirred by the pointer.
   Visual only. Without WebGL, soft drifting blobs (CSS) are shown instead. */

type Palette = { base: number[]; c: number[]; k: number; glow: number; blobs: string[] }
type Mode = 'dark' | 'light'

const PALETTES: Record<'vault' | 'red', Record<Mode, Palette>> = {
  // exactly the colours of TAMX Vault (purple / blue / teal / magenta)
  vault: {
    dark: {
      base: [0.01, 0.01, 0.028],
      c: [0.43, 0.16, 0.85, 0.15, 0.39, 0.92, 0.03, 0.57, 0.7, 0.75, 0.15, 0.83],
      k: 0.64,
      glow: 1.1,
      blobs: ['#43159a', '#1d4ed8', '#0e7490', '#86198f'],
    },
    light: {
      base: [0.925, 0.937, 0.98],
      c: [0.73, 0.65, 1.0, 0.61, 0.78, 1.0, 0.66, 0.93, 0.84, 1.0, 0.7, 0.84],
      k: 0.82,
      glow: 1.0,
      blobs: ['#b9a7ff', '#9cc8ff', '#a8ecd6', '#ffb3d6'],
    },
  },
  // red, like your portfolio (a first guess, tune the numbers to taste)
  red: {
    dark: {
      base: [0.02, 0.006, 0.01],
      c: [0.8, 0.07, 0.16, 0.55, 0.05, 0.25, 0.3, 0.03, 0.12, 0.95, 0.3, 0.18],
      k: 0.64,
      glow: 1.1,
      blobs: ['#7f1020', '#9f1239', '#4c0519', '#c2410c'],
    },
    light: {
      base: [0.98, 0.93, 0.935],
      c: [1.0, 0.7, 0.74, 1.0, 0.8, 0.68, 0.95, 0.72, 0.8, 1.0, 0.64, 0.58],
      k: 0.82,
      glow: 1.0,
      blobs: ['#ffb3bd', '#ffc9a8', '#f5a3c0', '#ffa59a'],
    },
  },
}

const VARIANT: 'vault' | 'red' = 'vault' // change to 'red' for the red version

const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
const HEAD =
  '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
  'varying vec2 vUv;uniform vec2 uRes;uniform float uT;uniform vec3 uC1,uC2,uC3,uC4;\n'

/* pass 1: move the dye along the flow, fade it, add new dye where the pointer is */
const FS_DYE =
  HEAD +
  `
 uniform sampler2D uPrev;uniform vec4 uM0,uM1;
 vec3 pal(float s){
  s=fract(s)*4.;
  vec3 c=mix(uC1,uC2,clamp(s,0.,1.));
  c=mix(c,uC3,clamp(s-1.,0.,1.));
  c=mix(c,uC4,clamp(s-2.,0.,1.));
  return mix(c,uC1,clamp(s-3.,0.,1.));
 }
 void main(){
  float ar=uRes.x/uRes.y;vec2 uv=vUv;
  vec2 fl=vec2(sin(uv.y*7.+uT*.35)+.6*sin(uv.y*17.-uT*.5),cos(uv.x*6.-uT*.3)+.6*cos(uv.x*15.+uT*.45))*.0011;
  vec2 d0=(uv-uM0.xy)*vec2(ar,1.);float g0=exp(-dot(d0,d0)/.010);
  vec2 d1=(uv-uM1.xy)*vec2(ar,1.);float g1=exp(-dot(d1,d1)/.022);
  float s0=min(length(uM0.zw)*70.,1.);
  vec2 vel=fl+uM0.zw*g0*1.5+vec2(-d0.y,d0.x)*g0*s0*.03+uM1.zw*g1*1.2;
  vec4 c=texture2D(uPrev,uv-vel);
  c=max(c*.985-.0014,0.);
  float a0=g0*(.03+s0*.5),a1=g1*.07;
  c+=vec4(pal(uT*.04+uv.x*.8)*a0,a0);
  c+=vec4(pal(uT*.05+.5+uv.y*.6)*a1,a1);
  /* keep colour and opacity in proportion and cap the density, so dye never piles up into white */
  float k=max(c.a/.72,1.);
  gl_FragColor=vec4(c.rgb/k,c.a/k);
 }`

/* pass 2: slow colour blobs + the dye on top, with a soft liquid sheen */
const FS_SHOW =
  HEAD +
  `
 uniform sampler2D uDye;uniform vec3 uBase;uniform float uK,uGlow;
 vec3 blob(vec3 col,vec3 C,vec2 q,float ar,float f,float ph,float r){
  vec2 c=vec2(.5+.42*sin(uT*.11*f+ph),.5+.38*cos(uT*.135*f+ph*1.7));
  vec2 d=(q-c)*vec2(ar,1.);
  return mix(col,C,exp(-dot(d,d)/(r*r))*uK);
 }
 void main(){
  float ar=uRes.x/uRes.y;vec2 uv=vUv;
  vec2 q=uv+vec2(sin(uv.y*3.+uT*.25)+.5*sin(uv.y*7.-uT*.34),cos(uv.x*3.5-uT*.2)+.5*cos(uv.x*6.+uT*.3))*.055;
  vec3 col=uBase;
  col=blob(col,uC1,q,ar,1.0,0.0,.42);
  col=blob(col,uC2,q,ar,1.3,2.1,.38);
  col=blob(col,uC3,q,ar,.8,4.0,.40);
  col=blob(col,uC4,q,ar,1.1,5.3,.34);
  vec2 px=2./uRes;
  vec4 dye=texture2D(uDye,uv);
  float ax=texture2D(uDye,uv+vec2(px.x,0.)).a-texture2D(uDye,uv-vec2(px.x,0.)).a;
  float ay=texture2D(uDye,uv+vec2(0.,px.y)).a-texture2D(uDye,uv-vec2(0.,px.y)).a;
  vec3 n=normalize(vec3(-ax*6.,-ay*6.,1.));
  float spec=pow(max(dot(n,normalize(vec3(-.4,.6,.7))),0.),24.)*smoothstep(.02,.3,dye.a);
  col=col*(1.-dye.a*.85)+dye.rgb*uGlow;
  col+=spec*.22;
  col*=1.-.28*length(uv-.5);
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  gl_FragColor=vec4(col,1.);
 }`

const UNIFORMS = ['uRes', 'uT', 'uC1', 'uC2', 'uC3', 'uC4', 'uPrev', 'uM0', 'uM1', 'uDye', 'uBase', 'uK', 'uGlow']

type Prog = { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

export default function FluidBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [glOn, setGlOn] = useState(false)
  const [mode, setMode] = useState<Mode>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  )

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let ctx: WebGLRenderingContext | null = null
    try {
      ctx = cv.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      })
    } catch {
      /* no WebGL: the CSS blobs stay as the fallback */
    }
    if (!ctx) return
    const gl: WebGLRenderingContext = ctx

    const compile = (type: number, source: string) => {
      const s = gl.createShader(type)
      if (!s) return null
      gl.shaderSource(s, source)
      gl.compileShader(s)
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
    }
    const makeProgram = (fs: string): Prog | null => {
      const v = compile(gl.VERTEX_SHADER, VS)
      const f = compile(gl.FRAGMENT_SHADER, fs)
      if (!v || !f) return null
      const prog = gl.createProgram()
      if (!prog) return null
      gl.attachShader(prog, v)
      gl.attachShader(prog, f)
      gl.bindAttribLocation(prog, 0, 'p')
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
      const u: Prog['u'] = {}
      UNIFORMS.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)))
      return { prog, u }
    }

    const pDye = makeProgram(FS_DYE)
    const pShow = makeProgram(FS_SHOW)
    if (!pDye || !pShow) return // keep the CSS fallback

    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    /* two dye textures that take turns being read and written */
    let W = 2
    let H = 2
    let tex: WebGLTexture[] = []
    let fbo: WebGLFramebuffer[] = []
    let cur = 0

    const makeTarget = (): [WebGLTexture, WebGLFramebuffer] => {
      const t = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      const f = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
      return [t, f]
    }

    const readMode = (): Mode => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
    const target = () => PALETTES[VARIANT][readMode()]
    // current colours: they glide toward the target colours when the theme is switched
    const live = { base: target().base.slice(), c: target().c.slice(), k: target().k, glow: target().glow }
    const ease = (rate: number) => {
      const tg = target()
      const go = (a: number[], b: number[]) => {
        for (let i = 0; i < a.length; i++) {
          const d = b[i] - a[i]
          a[i] = Math.abs(d) > 0.002 ? a[i] + d * rate : b[i]
        }
      }
      go(live.base, tg.base)
      go(live.c, tg.c)
      live.k += (tg.k - live.k) * rate
      live.glow += (tg.glow - live.glow) * rate
    }
    const setCommon = (p: Prog, t: number) => {
      gl.uniform2f(p.u.uRes, W, H)
      gl.uniform1f(p.u.uT, t)
      const c = live.c
      gl.uniform3f(p.u.uC1, c[0], c[1], c[2])
      gl.uniform3f(p.u.uC2, c[3], c[4], c[5])
      gl.uniform3f(p.u.uC3, c[6], c[7], c[8])
      gl.uniform3f(p.u.uC4, c[9], c[10], c[11])
    }

    /* pointer + an invisible "ghost" cursor that keeps the liquid moving on its own */
    const m = { x: -5, y: -5, tx: -5, ty: -5, vx: 0, vy: 0, on: false }
    const ghost = { x: 0.5, y: 0.5, vx: 0, vy: 0 }

    const paint = (t: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, W, H)
      gl.useProgram(pShow.prog)
      setCommon(pShow, t)
      gl.uniform3f(pShow.u.uBase, live.base[0], live.base[1], live.base[2])
      gl.uniform1f(pShow.u.uK, live.k)
      gl.uniform1f(pShow.u.uGlow, live.glow)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[cur])
      gl.uniform1i(pShow.u.uDye, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const step = (t: number) => {
      const src = cur
      const dst = 1 - cur
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[dst])
      gl.viewport(0, 0, W, H)
      gl.useProgram(pDye.prog)
      setCommon(pDye, t)
      gl.uniform4f(pDye.u.uM0, m.x, m.y, m.vx, m.vy)
      gl.uniform4f(pDye.u.uM1, ghost.x, ghost.y, ghost.vx, ghost.vy)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[src])
      gl.uniform1i(pDye.u.uPrev, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      cur = dst
    }

    const resize = () => {
      // soft by design: cheap to run on phones
      const s = Math.min(window.devicePixelRatio || 1, 1.5) * (window.innerWidth < 720 ? 0.4 : 0.5)
      W = Math.max(64, Math.round(window.innerWidth * s))
      H = Math.max(64, Math.round(window.innerHeight * s))
      cv.width = W
      cv.height = H
      tex.forEach((t) => gl.deleteTexture(t))
      fbo.forEach((f) => gl.deleteFramebuffer(f))
      tex = []
      fbo = []
      for (let i = 0; i < 2; i++) {
        const [t, f] = makeTarget()
        tex.push(t)
        fbo.push(f)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      if (still) paint(3)
    }

    let t = 0
    let last = performance.now()
    let raf = 0

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      ease(0.06)
      if (m.on) {
        const px = m.x
        const py = m.y
        m.x += (m.tx - m.x) * 0.35
        m.y += (m.ty - m.y) * 0.35
        m.vx = m.vx * 0.55 + (m.x - px) * 0.45
        m.vy = m.vy * 0.55 + (m.y - py) * 0.45
      }
      const gx = 0.5 + 0.36 * Math.sin(t * 0.23) + 0.12 * Math.sin(t * 0.61)
      const gy = 0.5 + 0.3 * Math.cos(t * 0.19) + 0.1 * Math.cos(t * 0.53)
      ghost.vx = (gx - ghost.x) * 8
      ghost.vy = (gy - ghost.y) * 8
      ghost.x = gx
      ghost.y = gy
      step(t)
      paint(t)
      raf = requestAnimationFrame(frame)
    }

    const onMove = (e: PointerEvent) => {
      m.tx = e.clientX / window.innerWidth
      m.ty = 1 - e.clientY / window.innerHeight
      if (!m.on) {
        m.on = true
        m.x = m.tx
        m.y = m.ty
      }
    }
    const onLeave = () => {
      m.on = false
      m.x = m.y = m.tx = m.ty = -5
      m.vx = m.vy = 0
    }
    let rt = 0
    const onResize = () => {
      window.clearTimeout(rt)
      rt = window.setTimeout(resize, 150)
    }
    const onVisibility = () => {
      if (still) return
      if (document.hidden) cancelAnimationFrame(raf) // save battery in a hidden tab
      else {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(raf)
      setGlOn(false)
    }

    const themeObserver = new MutationObserver(() => {
      setMode(readMode())
      if (still) {
        const tg = target()
        live.base = tg.base.slice()
        live.c = tg.c.slice()
        live.k = tg.k
        live.glow = tg.glow
        paint(3)
      }
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    resize()
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    cv.addEventListener('webglcontextlost', onLost)

    setGlOn(true)
    if (still) paint(3)
    else raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      themeObserver.disconnect()
      window.clearTimeout(rt)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      cv.removeEventListener('webglcontextlost', onLost)
      tex.forEach((x) => gl.deleteTexture(x))
      fbo.forEach((x) => gl.deleteFramebuffer(x))
      gl.deleteProgram(pDye.prog)
      gl.deleteProgram(pShow.prog)
    }
  }, [])

  const blobs = PALETTES[VARIANT][mode].blobs
  return (
    <div className={`fluid${glOn ? ' gl' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} />
      {blobs.map((color, i) => (
        <i key={i} style={{ background: color }} />
      ))}
    </div>
  )
}