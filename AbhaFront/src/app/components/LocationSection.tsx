import { QattDivider } from './HeritagePattern';
import { useLanguage } from '../context/LanguageContext';

export function LocationSection() {
  const { t } = useLanguage();

  return (
    <>
      <section className="py-16 md:py-20" style={{ backgroundColor: '#fff' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2
              className="mb-4 text-4xl md:text-5xl"
              style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
            >
              {t('location.title')}
            </h2>
          </div>

          <div 
            className="relative w-full h-[350px] md:h-[450px] overflow-hidden shadow-2xl"
            style={{ 
              borderRadius: '24px',
              border: '4px solid #94a3b8'
            }}
          >
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60566.25597970425!2d42.4578130836104!3d18.235948332997193!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x15e84f7065997237%3A0x673946001047190e!2sAbha%20Saudi%20Arabia!5e0!3m2!1sen!2sus!4v1712534400000!5m2!1sen!2sus"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Abha Location Map"
            />
          </div>
        </div>
      </section>
      <QattDivider />
    </>
  );
}
