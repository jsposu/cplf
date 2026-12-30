import React from 'react';
import { Code2, Globe, MessageCircle, Send } from 'lucide-react';
import { TuxLogo } from './TuxLogo.jsx';

export function Footer({ t, onNavigate }) {
  const nav = (e, id) => {
    e.preventDefault();
    onNavigate(id);
  };

  return (
    <footer className="landing-footer">
      <div className="landing-sitemap">
        <div className="sitemap-col">
          <h4>{t.footer.col1Title}</h4>
          <a href="#noticias" onClick={(e) => nav(e, 'noticias')}>
            {t.nav.cyber}
          </a>
          <a href="#mapa" onClick={(e) => nav(e, 'mapa')}>
            {t.nav.map}
          </a>
          <a href="#tech" onClick={(e) => nav(e, 'tech')}>
            {t.nav.tech}
          </a>
          <a href="#podcasts" onClick={(e) => nav(e, 'podcasts')}>
            {t.nav.podcasts}
          </a>
        </div>

        <div className="sitemap-col">
          <h4>{t.footer.col2Title}</h4>
          <a href="#vulnerabilidades" onClick={(e) => nav(e, 'vulnerabilidades')}>
            CISA KEV
          </a>
          <a href="https://nvd.nist.gov/" target="_blank" rel="noopener noreferrer">
            NIST NVD
          </a>
          <a href="https://www.first.org/epss/" target="_blank" rel="noopener noreferrer">
            FIRST EPSS
          </a>
          <a href="https://landing.ciac.lat/" target="_blank" rel="noopener noreferrer">
            CIAC · landing.ciac.lat
          </a>
        </div>

        <div className="sitemap-col">
          <h4>{t.footer.col3Title}</h4>
          <a href="https://www.phoronix.com/" target="_blank" rel="noopener noreferrer">
            Phoronix (Linux)
          </a>
          <a href="https://www.tomshardware.com/" target="_blank" rel="noopener noreferrer">
            Tom&apos;s Hardware
          </a>
          <a href="https://t.me/ciberciac" target="_blank" rel="noopener noreferrer">
            Telegram @ciberciac
          </a>
          <a
            href="https://whatsapp.com/channel/0029Va6OjVKA89Mj7w8xde06"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp CIAC
          </a>
        </div>
      </div>

      <div className="landing-footer-social">
        <a href="https://t.me/ciberciac" target="_blank" rel="noopener noreferrer" className="social-circle" aria-label="Telegram CIAC">
          <Send size={16} />
        </a>
        <a href="https://whatsapp.com/channel/0029Va6OjVKA89Mj7w8xde06" target="_blank" rel="noopener noreferrer" className="social-circle" aria-label="WhatsApp CIAC">
          <MessageCircle size={16} />
        </a>
        <a href="https://github.com/ciberciac" target="_blank" rel="noopener noreferrer" className="social-circle" aria-label="GitHub CIAC">
          <Code2 size={16} />
        </a>
        <a href="https://landing.ciac.lat/" target="_blank" rel="noopener noreferrer" className="social-circle" aria-label="CIAC Web">
          <Globe size={16} />
        </a>
      </div>

      <div className="footer-bottom" style={{ gap: 10 }}>
        <TuxLogo size={24} />
        <span>{t.footer.bottom}</span>
      </div>
    </footer>
  );
}
