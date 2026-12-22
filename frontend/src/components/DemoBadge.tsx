import { useLanguage } from '../i18n/useLanguage'

function DemoBadge() {
  const { t } = useLanguage()

  return <span className="demo-badge">{t('demoData')}</span>
}

export default DemoBadge
