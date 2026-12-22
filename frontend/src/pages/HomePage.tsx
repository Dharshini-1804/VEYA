import {
  ArrowDownRight,
  ArrowRight,
  BrainCircuit,
  ChartNoAxesCombined,
  HandCoins,
  Leaf,
  MapPin,
  PackageCheck,
  Sprout,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import FarmerCard from '../components/FarmerCard'
import ProductCard from '../components/ProductCard'
import { demoFarmers, demoProducts } from '../data/demoCatalog'
import { useLanguage } from '../i18n/useLanguage'

function HomePage() {
  const { t } = useLanguage()
  const featuredProducts = demoProducts.filter((product) => product.featured)
  const featuredFarmers = demoFarmers.filter((farmer) => farmer.featured)

  return (
    <>
      <section className="home-hero">
        <div className="home-hero__content">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            {t('heroLabel')}
          </p>
          <h1>{t('heroTitle')}</h1>
          <p className="home-hero__description">{t('heroDescription')}</p>
          <div className="home-hero__actions">
            <Link className="button button--primary button--large" to="/products">
              {t('browseProduce')}
              <ArrowRight aria-hidden="true" size={17} />
            </Link>
            <Link className="button button--outline button--large" to="/register/farmer">
              {t('joinFarmer')}
            </Link>
          </div>
          <div className="home-hero__assurance">
            <span>
              <MapPin aria-hidden="true" size={16} />
              Made for local connections
            </span>
            <span>
              <Leaf aria-hidden="true" size={16} />
              Demo listings are labelled
            </span>
          </div>
        </div>
        <div className="home-hero__visual">
          <img
            alt="Freshly harvested produce arranged at a local market"
            className="home-hero__image"
            decoding="async"
            fetchPriority="high"
            height="1200"
            sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1100px) 46vw, 600px"
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=78"
            srcSet="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=480&q=72 480w, https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=76 800w, https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=78 1200w"
            width="1200"
          />
          <div aria-hidden="true" className="home-hero__shade" />
          <div className="home-hero__image-caption">
            <span className="home-hero__caption-mark">
              <Sprout aria-hidden="true" size={19} />
            </span>
            <span>
              <strong>Good food, closer.</strong>
              <small>From local growers to your table</small>
            </span>
          </div>
          <span className="home-hero__image-note">Fresh looks good on you.</span>
        </div>
      </section>

      <div className="trust-strip" aria-label="VEYA marketplace principles">
        <span>Direct farmer-to-customer</span>
        <i />
        <span>Clear seller-set prices</span>
        <i />
        <span>Built to help reduce waste</span>
      </div>

      <section aria-labelledby="featured-products" className="content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A little closer to home</p>
            <h2 id="featured-products">{t('featuredProducts')}</h2>
          </div>
          <Link className="text-link" to="/products">
            {t('viewAll')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="product-grid">
          {featuredProducts.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section aria-labelledby="featured-farmers" className="content-section content-section--tint">
        <div className="section-heading">
          <div>
            <p className="eyebrow">People and places behind the produce</p>
            <h2 id="featured-farmers">{t('featuredFarmers')}</h2>
          </div>
          <Link className="text-link" to="/how-it-works">
            {t('howItWorks')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <p className="section-intro">
          Sample farm profiles show how local producers will introduce their
          products. These names and locations are fictional demo information.
        </p>
        <div className="farmer-grid">
          {featuredFarmers.map((farmer) => (
            <FarmerCard farmer={farmer} key={farmer.slug} />
          ))}
        </div>
      </section>

      <section className="benefit-section">
        <div className="benefit-section__intro">
          <p className="eyebrow">A marketplace with everyone in mind</p>
          <h2>Closer for customers. Fairer for farmers.</h2>
          <p>
            VEYA makes local food easier to find and direct selling simpler
            to manage.
          </p>
        </div>
        <div className="benefit-grid">
          <article className="benefit-card">
            <span className="benefit-card__icon">
              <PackageCheck aria-hidden="true" size={22} />
            </span>
            <h3>For customers</h3>
            <p>
              Find nearby produce, see seller-set prices, and know where your
              food comes from.
            </p>
            <Link className="text-link" to="/products">
              Start exploring <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </article>
          <article className="benefit-card benefit-card--gold">
            <span className="benefit-card__icon">
              <HandCoins aria-hidden="true" size={22} />
            </span>
            <h3>For farmers</h3>
            <p>
              Share what is ready to harvest and build a direct connection with
              local customers.
            </p>
            <Link className="text-link" to="/register/farmer">
              {t('joinFarmer')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </article>
        </div>
      </section>

      <section aria-labelledby="steps-title" className="content-section steps-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Simple by nature</p>
            <h2 id="steps-title">A shorter journey from farm to home.</h2>
          </div>
          <Link className="text-link" to="/how-it-works">
            See how VEYA works <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="steps-grid">
          <article className="step-card">
            <span className="step-card__number">01</span>
            <h3>Farmers share what is fresh</h3>
            <p>Products, quantities, and prices come directly from the farm.</p>
          </article>
          <article className="step-card">
            <span className="step-card__number">02</span>
            <h3>Customers discover nearby</h3>
            <p>Explore seasonal produce and learn where it was grown.</p>
          </article>
          <article className="step-card">
            <span className="step-card__number">03</span>
            <h3>Good food finds a table</h3>
            <p>Direct connections can make local food simpler for everyone.</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="ai-title" className="ai-section">
        <div className="ai-section__copy">
          <p className="eyebrow">Thoughtful tools for better decisions</p>
          <h2 id="ai-title">AI that works with real farm data.</h2>
          <p>
            Decision-support tools are available to signed-in customers and
            farmers. They use VEYA listing, stock, and completed order data;
            they do not claim a live external market feed.
          </p>
          <Link className="button button--light" to="/about">
            Learn about our approach <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="ai-card-list">
          <article className="ai-card">
            <span className="ai-card__icon">
              <HandCoins aria-hidden="true" size={20} />
            </span>
            <div>
              <h3>Fair price guidance</h3>
              <p>Compares VEYA listings and paid, delivered order records; insufficient data means no price is suggested.</p>
            </div>
            <span className="ai-card__status">Farmer tool</span>
          </article>
          <article className="ai-card">
            <span className="ai-card__icon">
              <ChartNoAxesCombined aria-hidden="true" size={20} />
            </span>
            <div>
              <h3>Demand and surplus insights</h3>
              <p>Uses paid, delivered sales and current stock, with minimum-data checks.</p>
            </div>
            <span className="ai-card__status">Farmer tools</span>
          </article>
          <article className="ai-card">
            <span className="ai-card__icon">
              <BrainCircuit aria-hidden="true" size={20} />
            </span>
            <div>
              <h3>Nearby farmer matches</h3>
              <p>Ranks active listings by location text, price, stock, and ratings when available.</p>
            </div>
            <span className="ai-card__status">Customer tool</span>
          </article>
        </div>
        <ArrowDownRight aria-hidden="true" className="ai-section__decoration" size={62} />
      </section>

      <section className="join-banner">
        <div>
          <p className="eyebrow">A better connection starts here</p>
          <h2>Bring your local harvest closer.</h2>
          <p>Join the VEYA community as a customer or a farmer.</p>
        </div>
        <div className="join-banner__actions">
          <Link className="button button--light" to="/register/customer">
            {t('joinCustomer')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
          <Link className="button button--outline-light" to="/register/farmer">
            {t('joinFarmer')}
          </Link>
        </div>
      </section>
    </>
  )
}

export default HomePage
