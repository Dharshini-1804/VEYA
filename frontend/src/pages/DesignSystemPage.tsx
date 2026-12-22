import {
  ArrowDown,
  ArrowRight,
  HeartHandshake,
  Leaf,
  MapPin,
  Sprout,
} from 'lucide-react'
import BrandMark from '../components/BrandMark'
import ButtonLink from '../components/ui/ButtonLink'
import SurfaceCard from '../components/ui/SurfaceCard'
import '../App.css'

const colors = [
  { name: 'Forest green', value: '#315C38', color: 'var(--color-forest)' },
  { name: 'Sage green', value: '#A9BD91', color: 'var(--color-sage)' },
  { name: 'Ivory', value: '#F7F8F2', color: 'var(--color-ivory)' },
  { name: 'Harvest gold', value: '#DDA66A', color: 'var(--color-harvest)' },
  { name: 'Dark green text', value: '#253D2B', color: 'var(--color-ink)' },
  { name: 'Secondary text', value: '#657467', color: 'var(--color-secondary)' },
]

function DesignSystemPage() {
  return (
    <div className="app-shell">
      <div className="announcement">
        <div className="announcement__inner">
          <p>Naduvula Yaarum Illa, Freshness-ku Ellai Illa!</p>
          <p className="announcement__stage">VEYA · Design system / 01</p>
        </div>
      </div>

      <header className="site-header">
        <a aria-label="VEYA design system home" className="brand" href="/">
          <BrandMark className="brand__mark" />
          <span className="brand__name">VEYA</span>
        </a>

        <nav aria-label="Design system sections" className="site-nav">
          <a href="#principles">Principles</a>
          <a href="#color-tokens">Colour & type</a>
          <a href="#components">Components</a>
        </nav>

        <ButtonLink href="#components">
          Explore the system <ArrowRight aria-hidden="true" size={16} />
        </ButtonLink>
      </header>

      <main>
        <section aria-labelledby="hero-title" className="hero">
          <div className="hero__copy">
            <p className="eyebrow">
              <span aria-hidden="true" className="eyebrow__dot" />
              Fresh from the farm. Closer to you.
            </p>
            <h1 id="hero-title">A closer connection to the food we share.</h1>
            <p className="hero__description">
              VEYA brings growers and their neighbours together. This is the
              design foundation for a marketplace rooted in freshness, trust,
              and a fairer way to buy.
            </p>
            <div className="hero__actions">
              <ButtonLink href="#components">
                See the design system <ArrowDown aria-hidden="true" size={16} />
              </ButtonLink>
              <ButtonLink href="#principles" variant="outline">
                Our design principles
              </ButtonLink>
            </div>
          </div>

          <div className="hero__aside">
            <img
              alt="A colourful selection of fresh fruit and vegetables"
              className="hero__image"
              height="1200"
              loading="eager"
              sizes="(max-width: 640px) calc(100vw - 32px), (max-width: 900px) 42vw, 560px"
              src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=78"
              srcSet="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=480&q=72 480w, https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=76 800w, https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=78 1200w"
              width="1200"
            />
            <div aria-hidden="true" className="hero__image-shade" />
            <div className="hero__photo-label">
              <p>
                <span className="hero__photo-title">Grown with care.</span>
                <span className="hero__photo-caption">
                  A more direct path from field to table.
                </span>
              </p>
              <span className="hero__photo-icon">
                <Leaf aria-hidden="true" size={20} />
              </span>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="principles-title"
          className="section"
          id="principles"
        >
          <div className="section__heading">
            <div>
              <p className="eyebrow">The way we grow</p>
              <h2 id="principles-title">Designed around people.</h2>
            </div>
            <p className="section__intro">
              Every detail should make local food easier to find and selling
              simpler for the people who grow it.
            </p>
          </div>

          <div className="principles">
            <article className="principle-card">
              <span className="principle-card__icon">
                <HeartHandshake aria-hidden="true" size={20} />
              </span>
              <h3>Direct by design</h3>
              <p>Clear, welcoming experiences that bring both sides closer.</p>
            </article>
            <article className="principle-card">
              <span className="principle-card__icon">
                <MapPin aria-hidden="true" size={20} />
              </span>
              <h3>Local feels simple</h3>
              <p>Friendly language and thoughtful layouts for every screen.</p>
            </article>
            <article className="principle-card">
              <span className="principle-card__icon">
                <Sprout aria-hidden="true" size={20} />
              </span>
              <h3>Fresh, not wasteful</h3>
              <p>Calm, purposeful UI that keeps good food in focus.</p>
            </article>
          </div>
        </section>

        <section
          aria-labelledby="tokens-title"
          className="section"
          id="color-tokens"
        >
          <div className="section__heading">
            <div>
              <p className="eyebrow">01 / Colour palette</p>
              <h2 id="tokens-title">Grounded in the harvest.</h2>
            </div>
            <p className="section__intro">
              Warm neutrals, leafy greens, and a little harvest gold bring
              clarity and character to the experience.
            </p>
          </div>

          <div className="token-grid">
            {colors.map((color) => (
              <article className="token-card" key={color.name}>
                <div
                  aria-label={`${color.name}, ${color.value}`}
                  className="token-card__swatch"
                  role="img"
                  style={{ backgroundColor: color.color }}
                />
                <div className="token-card__meta">
                  <strong>{color.name}</strong>
                  <span>{color.value}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="components-title"
          className="section"
          id="components"
        >
          <div className="section__heading">
            <div>
              <p className="eyebrow">02 / Type & components</p>
              <h2 id="components-title">Clear at every size.</h2>
            </div>
            <p className="section__intro">
              A calm type scale and reusable pieces make the next stages feel
              consistent from the first tap.
            </p>
          </div>

          <div className="specimen-grid">
            <SurfaceCard>
              <p className="specimen-card__label">Manrope · Display / 32</p>
              <p className="type-sample">Fresh from the farm.</p>
              <p className="type-sample__body">
                Simple words, generous spacing, and strong contrast help
                everyone find their way.
              </p>
            </SurfaceCard>
            <SurfaceCard>
              <p className="specimen-card__label">Actions · touch-friendly</p>
              <div className="button-showcase">
                <ButtonLink href="#principles">
                  Primary action <ArrowRight aria-hidden="true" size={15} />
                </ButtonLink>
                <ButtonLink href="#color-tokens" variant="outline">
                  Secondary
                </ButtonLink>
              </div>
              <p className="type-sample__body">
                Rounded, high-contrast actions with a comfortable tap target.
              </p>
            </SurfaceCard>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <a aria-label="VEYA home" className="brand" href="/">
            <BrandMark className="brand__mark" />
            <span className="brand__name">VEYA</span>
          </a>
          <p>Fresh from the farm. Closer to you.</p>
        </div>
        <div aria-label="Footer navigation" className="site-footer__links">
          <a className="footer-link" href="#principles">
            Our principles
          </a>
          <a className="footer-link" href="#color-tokens">
            Brand colours
          </a>
          <a className="footer-link" href="#components">
            Design components
          </a>
        </div>
      </footer>
    </div>
  )
}

export default DesignSystemPage
