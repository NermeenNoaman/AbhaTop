import { Helmet } from 'react-helmet-async';
import { useLanguage } from '../context/LanguageContext';

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
}

export default function SEO({ title, description, image, url }: SEOProps) {
  const { isRTL } = useLanguage();
  
  const defaultTitle = isRTL ? 'أبها توب للسياحة | Abha Top Tourism' : 'Abha Top Tourism';
  const defaultDescription = isRTL 
    ? 'أفضل الوجهات والمهرجانات والنزل الريفية في منطقة عسير.' 
    : 'Discover the best destinations, festivals, and heritage stays in the Aseer region.';
  const defaultImage = 'https://abhatoptou.com/images/logo_hero.webp'; // Update with absolute URL
  
  const finalTitle = title ? `${title} | Abha Top` : defaultTitle;
  const finalDescription = description || defaultDescription;
  const finalImage = image || defaultImage;

  return (
    <Helmet>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content="website" />
      {url && <meta property="og:url" content={url} />}
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={finalImage} />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      {url && <meta property="twitter:url" content={url} />}
      <meta property="twitter:title" content={finalTitle} />
      <meta property="twitter:description" content={finalDescription} />
      <meta property="twitter:image" content={finalImage} />
    </Helmet>
  );
}
