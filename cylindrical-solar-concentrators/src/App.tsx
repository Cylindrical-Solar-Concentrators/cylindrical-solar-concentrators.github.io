import { useEffect, useRef, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import './App.css'

const currentYear = new Date().getFullYear()

function SolarScene() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x071210, 0.035)

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(6, 4.2, 8)
    camera.lookAt(0, 0.3, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    mount.appendChild(renderer.domElement)

    const controls = new TransformControls(camera, renderer.domElement)
    controls.setMode('rotate')

    const loader = new GLTFLoader();

    const world = new THREE.Group()
    world.rotation.x = 90
    world.rotation.z=45
    world.position.z = -2
    scene.add(world)

    loader.load(
  './leftPanel_Wedge.gltf', // Path relative to your public/static folder
  (gltf) => {
    const leftPanel = gltf.scene;
    leftPanel.scale.set(20, 20, 20);
    leftPanel.position.set(0, -2, 0)
    leftPanel.rotation.set(0,0,0)
    world.add(leftPanel);
  },
(progress) => {
    console.log(`Loading: ${(progress.loaded / progress.total) * 100}%`);
  },
  (error) => {
    console.error('Error loading model:', error);
  }
)

loader.load(
  './rightPanel_Wedge.gltf', // Path relative to your public/static folder
  (gltf) => {
    const leftPanel = gltf.scene;
    leftPanel.scale.set(20, 20, 20);
    leftPanel.position.set(0, -2, 0)
    leftPanel.rotation.set(0,0,0)
    world.add(leftPanel);
  },
(progress) => {
    console.log(`Loading: ${(progress.loaded / progress.total) * 100}%`);
  },
  (error) => {
    console.error('Error loading model:', error);
  }
)

loader.load(
  './MainArm-Body.gltf', // Path relative to your public/static folder
  (gltf) => {
    const leftPanel = gltf.scene;
    leftPanel.scale.set(20, 20, 20);
    leftPanel.position.set(0, -2, 0)
    leftPanel.rotation.set(0,0,0)
    world.add(leftPanel);
  },
(progress) => {
    console.log(`Loading: ${(progress.loaded / progress.total) * 100}%`);
  },
  (error) => {
    console.error('Error loading model:', error);
  }
)

    let isDragging = false
    let isDirectDragging = false
    let directPointerId: number | null = null
    let lastPointerX = 0
    let lastPointerY = 0
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const onDraggingChanged = (event: { value: unknown }) => {
      isDragging = event.value === true
    }

    const onWorldPointerDown = (event: PointerEvent) => {
      if (controls.dragging) return

      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
      )
      raycaster.setFromCamera(pointer, camera)

      if (raycaster.intersectObject(world, true).length === 0) return

      event.preventDefault()
      isDragging = true
      isDirectDragging = true
      directPointerId = event.pointerId
      lastPointerX = event.clientX
      lastPointerY = event.clientY
      renderer.domElement.setPointerCapture(event.pointerId)
    }

    const onWorldPointerMove = (event: PointerEvent) => {
      if (!isDirectDragging || event.pointerId !== directPointerId) return

      event.preventDefault()
      world.rotation.y += (event.clientX - lastPointerX) * 0.01
      world.rotation.x += (event.clientY - lastPointerY) * 0.01
      lastPointerX = event.clientX
      lastPointerY = event.clientY
    }

    const onWorldPointerUp = (event: PointerEvent) => {
      if (!isDirectDragging || event.pointerId !== directPointerId) return

      isDragging = false
      isDirectDragging = false
      directPointerId = null
      renderer.domElement.releasePointerCapture(event.pointerId)
    }

    controls.addEventListener('dragging-changed', onDraggingChanged)
    renderer.domElement.addEventListener('pointerdown', onWorldPointerDown)
    renderer.domElement.addEventListener('pointermove', onWorldPointerMove)
    renderer.domElement.addEventListener('pointerup', onWorldPointerUp)
    renderer.domElement.addEventListener('pointercancel', onWorldPointerUp)
    controls.attach(world)

    scene.add(new THREE.HemisphereLight(0xf3a04c, 0x913b13, 2.2))
    const sun = new THREE.DirectionalLight(0xfffff, 4)
    sun.position.set(4, 7, 5)
    scene.add(sun)

    const resize = () => {
      const width = mount.clientWidth
      const height = mount.clientHeight
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(mount)

    let frame = 0
    const animate = () => {
      frame = requestAnimationFrame(animate)
      if (!isDragging) {
        world.rotation.y += 0.002
      }
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.removeEventListener('dragging-changed', onDraggingChanged)
      renderer.domElement.removeEventListener('pointerdown', onWorldPointerDown)
      renderer.domElement.removeEventListener('pointermove', onWorldPointerMove)
      renderer.domElement.removeEventListener('pointerup', onWorldPointerUp)
      renderer.domElement.removeEventListener('pointercancel', onWorldPointerUp)
      controls.detach()
      controls.dispose()
      mount.removeChild(renderer.domElement)
      renderer.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
    }
  }, [])

  

  return <div className="solar-scene" ref={mountRef} aria-hidden="true" />
}

function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="site-header">
      <NavLink className="brand" to="/" aria-label="Cylindrical Solar Concentrators">
        <img src='/CSC.png' className="brand-mark"></img>
        <span>Cylindrical <strong>Solar</strong> Concentrators</span>
      </NavLink>
      <button
        className="menu-button"
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span /><span /><span />
      </button>
      <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
        <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
        <NavLink to="https://drive.google.com/file/d/1Y9bcsmEkTk676KCZyyaMlpEcNmHMcyqR/view?usp=drivesdk" onClick={() => setOpen(false)}>Our Report</NavLink>
        {/* <NavLink to="/about" onClick={() => setOpen(false)}>About</NavLink> */}
        <NavLink className="nav-cta" to="/contact" onClick={() => setOpen(false)}>I am Interested</NavLink>
      </nav>
    </header>
  )
}

function Footer() {
  return (
    <footer>
      <div className="footer-brand">
        <img src='/CSC.png' className="brand-mark"></img>
        <div><strong>Cylindrical Solar Concentrators</strong><small>Let's concentrate on building a brigher future.</small></div>
      </div>
      <p>© {currentYear} Cylindrical Solar Concentrators Incorporated</p>
    </footer>
  )
}

function Home() {
  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Solar, re-engineered</p>
          <h1>More sunlight.<br /><em>Less cost.</em></h1>
          <p className="hero-lede">
            Our cylindrical concentrators capture and focus sunlight,
            helping solar systems produce more energy with fewer panels.
          </p>
          <div className="hero-actions">
            <NavLink className="button primary" to="https://drive.google.com/file/d/1Y9bcsmEkTk676KCZyyaMlpEcNmHMcyqR/view?usp=drivesdk">Explore the science behind our product <span>→</span></NavLink>
            <NavLink className="button text-button" to="/contact">Talk to an expert</NavLink>
          </div>
          <div className="hero-stats">
            <div><span>Up to</span><strong>6×</strong><span>Power Gain</span></div>
            <div><span>Save more than</span><strong>30%</strong><span>of costs from solar panels</span></div>
          </div>
        </div>
        <div className="hero-visual">
          <SolarScene />
          <div className="scene-label"><span className="live-dot" /></div>
        </div>
      </section>

      <section className="proof-strip">
        <p>Designed for the next generation of solar energy</p>
        <div><span>Affordable</span><span>Efficient</span><span>Scalable</span></div>
      </section>

      <section className="section intro-section">
        <div>
          <p className="eyebrow"><span /> The opportunity</p>
          <h2>Solar Energy is Free.<br /><em>Solar Panels Are Not.</em></h2>
        </div>
        <div className="intro-copy">
          <p>Traditional solar panels are limited by surface area and material costs. A Cylindrical Solar Concentrator uses reflective panels, curved into a cylindrical shape, which concentrates lights at a focal area to produce a power gain for a set of solar panels.</p>
          <NavLink className="arrow-link" to="https://drive.google.com/file/d/1Y9bcsmEkTk676KCZyyaMlpEcNmHMcyqR/view?usp=drivesdk">See how it works <span>→</span></NavLink>
        </div>
      </section>

      <section className="feature-grid">
        <article>
          <span className="feature-number">01</span>
          <div className="feature-icon">◉</div>
          <h3>Concentrate</h3>
          <p>Cylindrical Mirrors can concentrate light over an area, providing a power gain with a given set of solar panels, while not being deadly enough to blind or cause irreversible damage to the average consumer.</p>
        </article>
        <article>
          <span className="feature-number">02</span>
          <div className="feature-icon">↗</div>
          <h3>Practical</h3>
          <p>Cylindrical mirrors concentrate light over an area with a greater tolerance for misalignment or defects. This allows operation in a practical environment, and increases the CSC's reliability and consistency overtime.</p>
        </article>
        <article>
          <span className="feature-number">03</span>
          <div className="feature-icon">◎</div>
          <h3>Reduce</h3>
          <p>Not only do the consumers save costs on buying solar panels, energy needed to track the sun and turn motors to position solar panels are reduced, increasing the overall efficiency of the system. </p>
        </article>
      </section>

      <section className="cta-section">
        <p className="eyebrow"><span /> Build with us</p>
        <h2>Ready to harness the<br /><em>full power</em> of the sun?</h2>
        <p>We are too.</p>
        <NavLink className="button primary" to="/contact">Start a conversation <span>→</span></NavLink>
      </section>
    </>
  )
}

function PageHero({ label, title, accent, children }: {
  label: string
  title: string
  accent: string
  children: React.ReactNode
}) {
  return (
    <section className="page-hero">
      <p className="eyebrow"><span /> {label}</p>
      <h1>{title}<br /><em>{accent}</em></h1>
      <p>{children}</p>
    </section>
  )
}

// function Technology() {
//   return (
//     <>
//       <PageHero label="Our technology" title="Precision optics." accent="Powerful results.">
//         A compact cylindrical system that turns the same patch of sunlight into more usable energy.
//       </PageHero>
//       <section className="detail-section">
//         <div className="detail-card">
//           <span>01</span><h2>Light collection</h2>
//           <p>Our curved concentrator captures sunlight across a wide surface and directs it toward a small receiver.</p>
//         </div>
//         <div className="detail-card">
//           <span>02</span><h2>Active focusing</h2>
//           <p>Precision geometry maintains consistent concentration across changing sun angles and operating conditions.</p>
//         </div>
//         <div className="detail-card">
//           <span>03</span><h2>Efficient conversion</h2>
//           <p>A smaller, high-performance photovoltaic cell converts concentrated light with excellent efficiency.</p>
//         </div>
//       </section>
//       <section className="cta-section compact">
//         <h2>Smaller footprint.<br /><em>Bigger impact.</em></h2>
//         <NavLink className="button primary" to="/contact">Discuss your system <span>→</span></NavLink>
//       </section>
//     </>
//   )
// }

function About() {
  return (
    <>
      <PageHero label="About us" title="Built for a solar" accent="future that costs less.">
        We believe clean energy should be accessible and practical first and foremost.
      </PageHero>
      <section className="about-layout">
        <div className="about-symbol">CSC</div>
        <div>
          <p className="eyebrow"><span /> Our mission</p>
          <h2>Make every ray count.</h2>
          <p>Cylindrical Solar Concentrators was founded to increase the accessibility of solar energy for more people </p>
          <p>We are focused on practical systems that can scale from ad-hoc installations on-the-go to upgrades for existing solar infrastructure.</p>
        </div>
      </section>
    </>
  )
}

function Contact() {
  const [sent, setSent] = useState(false)

  return (
    <>
      <section>
      <PageHero label="Start a project" title="Let’s build a brighter" accent="energy future.">
      Watch This Space For More Updates! Our Engineers Are Hard At Work Developing Something...
      </PageHero>
      {/* <section className="contact-layout">
        <div>
          <h2>What can we help with?</h2>
          <ul>
            <li><span>✓</span> New solar system development</li>
            <li><span>✓</span> Existing system optimization</li>
            <li><span>✓</span> Pilot and prototype projects</li>
            <li><span>✓</span> Manufacturing partnerships</li>
          </ul>
        </div> */}
        {sent ? (
          <div className="success-message" role="status">
            <span>✓</span><h2>Message received.</h2>
            <p>Thank you for reaching out. Our team will be in touch soon.</p>
            <button type="button" className="button text-button" onClick={() => setSent(false)}>Send another message</button>
          </div>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); setSent(true) }}>
            <label>Name<input name="name" required placeholder="Your name" /></label>
            <label>Email<input name="email" type="email" required placeholder="cylindricalsolarconcentrators@gmail.com" /></label>
            <label>Project type
              <select name="project" defaultValue="">
                <option value="" disabled>What are you emailing us about?</option>
                <option>Inquiries on our product</option>
                <option>Feedback on our Product</option>
                <option>Interest in joining our team</option>
                <option>Manufacturing partnership</option>
                <option>Others</option>
              </select>
            </label>
            <label>Tell us about your project<textarea name="message" required placeholder="Goals, timeline, or technical requirements..." /></label>
            <button className="button primary" type="submit">Send <span>→</span></button>
          </form>
        )}
        </section>
    </>
  )
}

function App() {
  return (
    <div className="app-shell">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
