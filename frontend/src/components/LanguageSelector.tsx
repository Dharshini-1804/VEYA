import { useLanguage } from '../i18n/useLanguage'
import { isLanguage } from '../i18n/translations'

function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <label className="language-select">
      <span className="sr-only">{t('chooseLanguage')}</span>
      <select
        aria-label={t('chooseLanguage')}
        onChange={(event) => {
          if (isLanguage(event.target.value)) {
            setLanguage(event.target.value)
          }
        }}
        value={language}
      >
        <option value="en">{t('languageEnglish')}</option>
        <option value="ta">{t('languageTamil')}</option>
        <option value="hi">{t('languageHindi')}</option>
      </select>
    </label>
  )
}

export default LanguageSelector
