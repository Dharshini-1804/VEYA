import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/useLanguage'

function NotFoundPage() {
  const { t } = useLanguage()

  return (
    <div className="page-content not-found-page">
      <p className="eyebrow">VEYA · 404</p>
      <h1>{t('notFound')}</h1>
      <Link className="button button--primary" to="/">
        {t('backHome')}
      </Link>
    </div>
  )
}

export default NotFoundPage
