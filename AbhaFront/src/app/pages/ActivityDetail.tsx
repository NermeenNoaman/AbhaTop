import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { LocationSection } from '../components/LocationSection';
import { MapPin, ArrowLeft, ArrowRight, Play, X } from 'lucide-react';
import { TripRequestForm } from '../components/TripRequestForm';
import { useLanguage } from '../context/LanguageContext';

export default function ActivityDetail() {
  const { id } = useParams();
  const { isRTL, t } = useLanguage();
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const activitiesData: Record<string, any> = {
    '1': {
      id: 1,
      name: 'Mountain Hiking Adventure',
      nameAr: 'مغامرة التنزه الجبلي',
      location: 'Abha | Mountains',
      locationAr: 'أبها | جبال',
      type: 'Hiking',
      price: 200,
      image: 'https://images.unsplash.com/photo-1551632811-561732d1e306?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb3VudGFpbiUyMGhpa2luZyUyMHRyYWlsJTIwc2NlbmljfGVufDF8fHx8MTc0NDEyMjAwMHww&ixlib=rb-4.1.0&q=80&w=1080',
      description: 'Experience breathtaking trails through the Asir mountains with certified local guides. Discover hidden valleys, traditional villages, and panoramic views of the stunning landscape. This full-day adventure takes you through ancient mountain paths where Asiri communities have lived for centuries. You\'ll learn about local flora, fauna, and the geological wonders that make this region unique. Perfect for both beginners and experienced hikers, with multiple difficulty levels available. All safety equipment is provided, and our expert guides ensure you have an unforgettable and safe experience.',
      descriptionAr: 'استمتع بمسارات تحبس الأنفاس عبر جبال عسير مع مرشدين محليين معتمدين. استكشف الوديان المخفية، والقرى التقليدية، والمناظر البانورامية للمناظر الطبيعية الخلابة. تأخذك هذه المغامرة التي تستغرق يوماً كاملاً عبر مسارات جبلية قديمة حيث عاشت مجتمعات عسير لعدة قرون. سوف تتعرف على النباتات والحيوانات المحلية، والعجائب الجيولوجية التي تجعل هذه المنطقة فريدة من نوعها. مثالي للمبتدئين والمتنزهين ذوي الخبرة، مع توفر مستويات صعوبة متعددة. يتم توفير كافة معدات السلامة، ويضمن مرشدونا الخبراء حصولك على تجربة لا تُنسى وآمنة.',
      hasVideo: true,
      videoUrl: '/activity1.mp4',
      gallery: [
        'https://images.unsplash.com/photo-1551632811-561732d1e306?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb3VudGFpbiUyMGhpa2luZyUyMHRyYWlsJTIwc2NlbmljfGVufDF8fHx8MTc0NDEyMjAwMHww&ixlib=rb-4.1.0&q=80&w=1080',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb3VudGFpbiUyMGNhbnlvbiUyMHZhbGxleXxlbnwxfHx8fDE3NzU1NTk4Nzh8MA&ixlib=rb-4.1.0&q=80&w=1080'
      ]
    },
    '2': {
      id: 2,
      name: 'Traditional Camping Experience',
      nameAr: 'تجربة التخييم التقليدية',
      location: 'Najran | Desert',
      locationAr: 'نجران | صحراء',
      type: 'Camping',
      price: 250,
      image: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYW1waW5nJTIwdGVudCUyMHN0YXJzJTIwbmlnaHQlMjBkZXNlcnR8ZW58MXx8fHwxNzQ0MTIyMDAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
      description: 'Immerse yourself in authentic Bedouin camping under the stars. Enjoy traditional Saudi cuisine, storytelling around the campfire, and experience the timeless beauty of the desert. Sleep in comfortable traditional tents equipped with modern amenities while maintaining the authentic atmosphere. Wake up to stunning desert sunrise, enjoy freshly prepared Arabic coffee, and participate in traditional activities like sand surfing and camel rides. Our experienced Bedouin hosts share their rich cultural heritage, stories passed down through generations, and teach you about desert survival techniques.',
      descriptionAr: 'انغمس في تجربة تخييم بدوية أصيلة تحت النجوم. استمتع بالمأكولات السعودية التقليدية، ورواية القصص حول نار المخيم، واختبر الجمال الخالد للصحراء. نم في خيام تقليدية مريحة مجهزة بوسائل الراحة الحديثة مع الحفاظ على الأجواء الأصيلة. استيقظ على شروق الشمس الصحراوي المذهل، واستمتع بالقهوة العربية المعدة طازجاً، وشارك في الأنشطة التقليدية مثل التزلج على الرمال وركوب الجمال. يشارك مضيفونا البدو ذوو الخبرة تراثهم الثقافي الغني، والقصص المتوارثة عبر الأجيال، ويعلمونك تقنيات البقاء في الصحراء.',
      hasVideo: false,
      gallery: [
        'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYW1waW5nJTIwdGVudCUyMHN0YXJzJTIwbmlnaHQlMjBkZXNlcnR8ZW58MXx8fHwxNzQ0MTIyMDAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
        'https://images.unsplash.com/photo-1511497584788-876760111969?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmb3Jlc3QlMjBtb3VudGFpbiUyMHRyZWVzfGVufDF8fHx8MTc3NTU1OTg3OHww&ixlib=rb-4.1.0&q=80&w=1080'
      ]
    },
    '3': {
      id: 3,
      name: 'Heritage Museum Tour',
      nameAr: 'جولة في المتحف التراثي',
      location: 'Rijal Almaa | Village',
      locationAr: 'رجال ألمع | قرية',
      type: 'Museum Visit',
      price: 120,
      image: 'https://images.unsplash.com/photo-1566127444979-b3d2b3dbb315?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtdXNldW0lMjBoZXJpdGFnZSUyMGV4aGliaXQlMjBhcnRpZmFjdHN8ZW58MXx8fHwxNzQ0MTIyMDAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
      description: 'Explore the rich cultural heritage of the Asir region through carefully curated exhibits. Learn about traditional crafts, ancient artifacts, and the fascinating history of Southern Saudi Arabia. This guided tour takes you through multiple floors of exhibitions showcasing everything from traditional clothing and jewelry to ancient manuscripts and agricultural tools. Discover the UNESCO-recognized Qatt Al-Asiri wall painting tradition, see demonstrations of traditional crafts, and visit the reconstructed traditional Asiri house. Your knowledgeable guide will provide insights into the daily life, customs, and evolution of the region.',
      descriptionAr: 'استكشف التراث الثقافي الغني لمنطقة عسير من خلال معروضات مختارة بعناية. تعرف على الحرف التقليدية، والقطع الأثرية القديمة، والتاريخ المذهل لجنوب المملكة العربية السعودية. تأخذك هذه الجولة المصحوبة بمرشدين عبر عدة طوابق من المعارض التي تعرض كل شيء من الملابس التقليدية والمجوهرات إلى المخطوطات القديمة والأدوات الزراعية. اكتشف تقاليد فن القط العسيري المعترف به من قبل اليونسكو، وشاهد عروضاً للحرف التقليدية، وقم بزيارة البيت العسيري التقليدي المعاد بناؤه. سيقدم لك مرشدك المطلع رؤى حول الحياة اليومية والعادات وتطور المنطقة.',
      hasVideo: true,
      videoUrl: '/activity2.mp4',
      gallery: [
        'https://images.unsplash.com/photo-1566127444979-b3d2b3dbb315?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtdXNldW0lMjBoZXJpdGFnZSUyMGV4aGliaXQlMjBhcnRpZmFjdHN8ZW58MXx8fHwxNzQ0MTIyMDAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
        'https://images.unsplash.com/photo-1634595773559-a604634663b4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxOYWpyYW4lMjBTYXVkaSUyMGhlcml0YWdlJTIwYXJjaGl0ZWN0dXJlfGVufDF8fHx8MTc3NTQ2MjE5MHww&ixlib=rb-4.1.0&q=80&w=1080'
      ]
    }
  };

  const activity = activitiesData[id || '1'] || activitiesData['1'];

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <Header />

      {/* Hero Image/Video Section */}
      <section className="relative">
        <div
          className="w-full h-[400px] md:h-[600px] relative overflow-hidden"
          style={{ border: '0' }}
        >
          {activity.hasVideo && activity.videoUrl ? (
            <video
              src={activity.videoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <img
              src={activity.image}
              alt={activity.name}
              className="w-full h-full object-cover"
            />
          )}

          {/* Interactive Play Icon Overlay (Optional) */}
          {activity.hasVideo && !activity.videoUrl && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center backdrop-blur-sm cursor-pointer hover:scale-110 transition-transform"
                style={{ backgroundColor: 'rgba(217, 175, 55, 0.9)' }}
              >
                <Play className="w-12 h-12 text-white fill-white ml-1" />
              </div>
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-transparent"></div>

          {/* Back Button */}
          <div className={`absolute top-8 ${isRTL ? 'right-8' : 'left-8'} z-10`}>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-white hover:opacity-80 transition-opacity px-4 py-2 rounded-lg backdrop-blur-sm"
              style={{
                backgroundColor: 'rgba(45, 80, 22, 0.8)',
                fontFamily: 'var(--font-sans)'
              }}
            >
              {isRTL ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
              <span>{isRTL ? 'العودة للرئيسية' : 'Back to Home'}</span>
            </Link>
          </div>
        </div>
      </section>

      <QattDivider />

      {/* Section 1: About - Full Width */}
      <section className="py-12 md:py-16 bg-[#faf8f3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`${isRTL ? 'text-right' : 'text-left'} mb-8`}>
            <h2
              className="text-3xl md:text-4xl mb-4 font-bold"
              style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
            >
              {isRTL ? 'عن هذا النشاط' : 'About this activity'}
            </h2>
          </div>

          <div className="prose max-w-none">
            <p
              className={`text-gray-700 text-lg leading-relaxed ${isRTL ? 'text-right' : 'text-left'}`}
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {isRTL ? activity.descriptionAr : activity.description}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Unified Gallery & Booking Form */}
      <section className="py-12 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            
            {/* Left Column: Gallery */}
            <div className="space-y-8">
              <div className={`${isRTL ? 'text-right' : 'text-left'} lg:text-center`}>
                <h2
                  className="text-3xl md:text-4xl mb-4"
                  style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
                >
                  {isRTL ? 'معرض الصور' : 'Image Gallery'}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {activity.gallery.map((image: string, index: number) => (
                  <div
                    key={index}
                    className="aspect-[4/3] overflow-hidden cursor-pointer group shadow-md"
                    style={{ borderRadius: '16px', border: '2px solid #faf8f3' }}
                    onClick={() => {
                      setSelectedImage(index);
                      setLightboxOpen(true);
                    }}
                  >
                    <img
                      src={image}
                      alt={`Gallery ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Trip Request Form */}
            <div>
              <TripRequestForm itemName={isRTL ? activity.nameAr : activity.name} embedded={true} />
            </div>

          </div>
        </div>
      </section>

      <LocationSection />
      <Footer />

      {/* Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[200] p-4">
          <div className="relative max-w-6xl max-h-[90vh]">
            <img
              src={activity.gallery[selectedImage]}
              alt="Full size"
              className="max-w-full max-h-full object-contain"
              style={{ borderRadius: '20px' }}
            />
            <button
              className="absolute top-4 right-4 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-colors"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-6 h-6 text-gray-700" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}