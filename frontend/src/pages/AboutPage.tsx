import { ArrowRight, HeartHandshake, Leaf, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'

function AboutPage() {
  return (
    <div className="page-content">
      <PageIntro
        description="VEYA connects the people who grow fresh food with the people who enjoy it, with account-backed tools for customers and farmers."
        eyebrow="Why VEYA"
        title="A little less distance between farm and table."
      />

      <section className="about-story">
        <div className="about-story__image">
          <img
            alt="Rows of crops growing in a sunlit field"
            decoding="async"
            height="900"
            loading="lazy"
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=75"
            width="1200"
          />
          <span className="demo-badge">Illustrative photo</span>
        </div>
        <div className="about-story__copy">
          <p className="eyebrow">Our starting point</p>
          <h2>Make direct connections easier to find.</h2>
          <p>
            Farmers do the hard work of growing food. Customers want fresh
            choices they can understand. VEYA brings those needs together with
            clear listings, seller-set prices, and simple tools.
          </p>
          <p>
            The public catalog uses clearly labelled demo listings.
            Authenticated customer, farmer, and admin workspaces use the VEYA
            API. Payment processing and identity verification are not configured.
          </p>
          <Link className="text-link" to="/how-it-works">
            See how VEYA works <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>

      <section aria-label="VEYA principles" className="about-values">
        <article className="about-value">
          <span className="about-value__icon">
            <HeartHandshake aria-hidden="true" size={22} />
          </span>
          <h2>People before middle steps</h2>
          <p>Keep the farmer-customer relationship clear and direct.</p>
        </article>
        <article className="about-value">
          <span className="about-value__icon">
            <Scale aria-hidden="true" size={22} />
          </span>
          <h2>Clarity around price</h2>
          <p>Show seller-set prices, and explain when data is only a demo.</p>
        </article>
        <article className="about-value">
          <span className="about-value__icon">
            <Leaf aria-hidden="true" size={22} />
          </span>
          <h2>Less good food wasted</h2>
          <p>Build useful tools that help farmers plan with better information.</p>
        </article>
      </section>

      <section className="about-cta">
        <p className="eyebrow">Help shape a closer marketplace</p>
        <h2>Grow with VEYA.</h2>
        <div className="about-cta__actions">
          <Link className="button button--primary" to="/register/farmer">
            Join as a farmer <ArrowRight aria-hidden="true" size={16} />
          </Link>
          <Link className="button button--outline" to="/products">
            Explore sample produce
          </Link>
        </div>
      </section>
    </div>
  )
}

export default AboutPage
