import { CalendarDays, Sparkles } from 'lucide-react'
import { getWelcomeMessage } from '../../utils/format'

export default function WelcomeBanner({ role, subtitle, date, actions }) {
  const firstName = role.name.split(' ')[0]

  return (
    <section className="welcome-banner" aria-labelledby="welcome-banner-title">
      <div className="welcome-banner-art" aria-hidden="true">
        <span className="welcome-banner-glow" />
        <svg viewBox="0 0 480 230" preserveAspectRatio="xMidYMid slice">
          <circle cx="366" cy="48" r="115" />
          <circle cx="366" cy="48" r="77" />
          <path d="M183 230c48-55 99-82 153-82s103 27 144 82" />
          <path d="M260 230c35-34 75-51 122-51s84 17 111 51" />
          <path d="M316 0c-27 53-34 102-21 149s42 73 88 81" />
        </svg>
      </div>
      <div className="welcome-banner-copy">
        <span className="welcome-banner-eyebrow"><Sparkles size={13} /> GPI ONBOARDING · {role.short || role.label}</span>
        <h1 id="welcome-banner-title">{getWelcomeMessage()}, {firstName}</h1>
        <p>{subtitle}</p>
        <div className="welcome-banner-meta">
          <span><CalendarDays size={14} />{date}</span>
          {role.department && <span>{role.department}</span>}
        </div>
      </div>
      {actions && <div className="welcome-banner-actions">{actions}</div>}
    </section>
  )
}
