import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { downloadUrl } from '../api'

interface Props {
  url: string
  expiresAt?: string | null
}

export function PurchaseDownload({ url, expiresAt }: Props) {
  const { t, i18n } = useTranslation()
  const [now, setNow] = useState(Date.now)
  const deadline = expiresAt ? Date.parse(expiresAt) : NaN

  useEffect(() => {
    const remaining = deadline - Date.now()
    if (remaining <= 0) setNow(Date.now())
    if (!Number.isFinite(remaining) || remaining <= 0) return

    const timer = window.setTimeout(() => setNow(Date.now()), remaining)
    return () => window.clearTimeout(timer)
  }, [deadline])

  if (!Number.isFinite(deadline)) {
    return <p className="muted">{t('purchases.downloadUnavailable')}</p>
  }

  if (deadline <= now) {
    return <p className="muted">{t('purchases.downloadExpired')}</p>
  }

  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(deadline)

  return (
    <div>
      <a className="download" href={downloadUrl(url)} target="_blank" rel="noreferrer">
        {t('purchases.download')}
      </a>
      <p className="muted">{t('purchases.downloadUntil', { date })}</p>
    </div>
  )
}
