import React from 'react';
import { MessageCircle, ArrowUpRight } from 'lucide-react';

interface WhatsAppGroupCardProps {
  isNightMode?: boolean;
  isEnglish?: boolean;
  className?: string;
}

export const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/B8YkyKSTKkrADIUBBjzWws';

export const WhatsAppGroupCard: React.FC<WhatsAppGroupCardProps> = ({
  isEnglish = false,
  className = ''
}) => {
  return (
    <div
      id="whatsapp-community-group-card"
      className={`rounded-3xl border p-6 space-y-4 transition-colors ${className}`}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-muted)'
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center border shrink-0"
          style={{
            backgroundColor: 'var(--emerald-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--emerald-text)'
          }}
        >
          <MessageCircle className="w-4 h-4" />
        </div>
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {isEnglish ? 'WhatsApp Community' : 'വാട്സ്ആപ്പ് കമ്മ്യൂണിറ്റി'}
        </span>
      </div>

      <div className="space-y-1.5">
        <h3
          className="font-display text-xl font-semibold leading-snug text-balance"
          style={{ color: 'var(--text-primary)' }}
        >
          {isEnglish
            ? 'Join the Madh Madeena Listeners Circle'
            : 'മദ്ഹ് ഗാനങ്ങൾക്കായി വാട്സ്ആപ്പ് ഗ്രൂപ്പിൽ ചേരൂ'}
        </h3>
        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {isEnglish
            ? 'Receive daily new releases, Qasida lyrics, and live broadcast updates.'
            : 'പുതിയ മദ്ഹ് ഗാനങ്ങൾ, വരികൾ, തത്സമയ അപ്‌ഡേറ്റുകൾ എന്നിവ നേരിട്ട് ലഭിക്കാൻ.'}
        </p>
      </div>

      <a
        id="btn-join-whatsapp-group"
        href={WHATSAPP_GROUP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full text-sm font-semibold border transition-colors hover:bg-[var(--bg-hover)] min-h-[44px]"
        style={{
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
          backgroundColor: 'var(--bg-elevated)'
        }}
      >
        <span>{isEnglish ? 'Join Community' : 'ഗ്രൂപ്പിൽ ജോയിൻ ചെയ്യുക'}</span>
        <ArrowUpRight className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
      </a>
    </div>
  );
};
