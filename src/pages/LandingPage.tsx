import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Mail,
  Menu,
  MessageSquare,
  Phone,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { MessChatbot } from '../components/MessChatbot';
import { useToast } from '../components/Toast';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useLanguage } from '../lib/i18n';
import { createOrLoginDemoUser } from '../lib/seed';

const CONTACT_EMAIL = 'ayush.sahu3226@gmail.com';
const CONTACT_PHONE = '9343079357';
const WHATSAPP_BASE_URL = `https://wa.me/91${CONTACT_PHONE}`;

export default function LandingPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderMess, setSenderMess] = useState('');
  const [messageText, setMessageText] = useState('');

  function handleTryDemo() {
    const demo = createOrLoginDemoUser();
    showToast(
      t(
        'Demo canteen loaded! 30 days of data is ready.',
        'डेमो कैंटीन लोड हो गई! 30 दिनों का डेटा तैयार है।'
      ),
      'success'
    );
    navigate(`/m/${demo.mess_id}`);
  }

  function buildWhatsAppUrl(customMsg?: string) {
    const defaultMsg = t(
      'Hello, I want to know about MessPredict AI packages and account activation.',
      'नमस्ते, मुझे MessPredict AI पैकेज और खाता सक्रिय करने के बारे में जानकारी चाहिए।'
    );

    if (customMsg) {
      return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(customMsg)}`;
    }

    const parts: string[] = [];
    if (senderName.trim()) {
      parts.push(`${t('Name', 'नाम')}: ${senderName.trim()}`);
    }
    if (senderMess.trim()) {
      parts.push(`${t('Mess / Canteen', 'मेस / कैंटीन')}: ${senderMess.trim()}`);
    }
    parts.push(messageText.trim() || defaultMsg);
    return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(parts.join('\n'))}`;
  }

  const features = [
    {
      title: t('Daily Headcount Entry', 'दैनिक लोगों की एंट्री'),
      subtitle: t('Pick date & enter people count', 'तारीख चुनें और संख्या भरें'),
      desc: t(
        'Just select the date and enter how many people ate — no complicated kitchen weights needed.',
        'बस तारीख चुनें और बताएं कितने लोग खाना खाने आए — कोई जटिल वजन या बर्बादी दर्ज करने की ज़रूरत नहीं।'
      ),
      icon: ClipboardCheck,
    },
    {
      title: t('AI Prediction', 'AI अनुमान'),
      subtitle: t('Know what & how much to cook tomorrow', 'कल क्या और कितना बनाना है'),
      desc: t(
        'Get exact rice, roti, sabzi, and dal quantities for tomorrow based on day, peak week, and holiday patterns.',
        'दिन, भीड़ सप्ताह और छुट्टियों के पैटर्न से कल के लिए चावल, रोटी, सब्जी और दाल की सटीक मात्रा पाएं।'
      ),
      icon: Sparkles,
    },
    {
      title: t('Real-Time AI Chatbot', 'रियल-टाइम AI चैटबॉट'),
      subtitle: t('Ask questions anytime', 'कभी भी तुरंत सवाल पूछें'),
      desc: t(
        'Chat live with the built-in AI assistant to plan tomorrow’s menu, check rush patterns, or calculate quantities.',
        'बिल्ट-इन AI असिस्टेंट से लाइव चैट करके कल का मेन्यू, भीड़ के पैटर्न और खाने की मात्रा तुरंत पूछें।'
      ),
      icon: BarChart3,
    },
  ];

  const packages = [
    {
      id: 'basic',
      name: t('Basic Package', 'बेसिक पैकेज'),
      price: '₹999',
      period: t('/ month', '/ माह'),
      desc: t(
        'Ideal for single mess, bhojnalaya, or tiffin center owners.',
        'एकल मेस, भोजनालय या टिफिन सेंटर संचालकों के लिए उपयुक्त।'
      ),
      items: [
        t('Daily headcount entry', 'दैनिक लोगों की एंट्री'),
        t('Tomorrow’s cooking quantity plan', 'कल के खाने की मात्रा का सटीक प्लान'),
        t('Accuracy & 7-day trend dashboard', 'सटीकता और 7-दिन ट्रेंड डैशबोर्ड'),
      ],
      waMsg: t(
        'Hello, I want to activate the Basic Package (₹999/mo) on MessPredict AI.',
        'नमस्ते, मैं MessPredict AI पर बेसिक पैकेज (₹999/माह) सक्रिय कराना चाहता हूँ।'
      ),
      highlight: false,
    },
    {
      id: 'pro',
      name: t('Pro Package', 'प्रो पैकेज'),
      price: '₹2,999',
      period: t('/ month', '/ माह'),
      desc: t(
        'Full prediction insights, pattern analysis, and priority WhatsApp support.',
        'पूर्ण अनुमान विश्लेषण, दिन-वार पैटर्न और प्राथमिकता व्हाट्सएप सहायता।'
      ),
      items: [
        t('Everything in Basic Package', 'बेसिक पैकेज की सभी सुविधाएं'),
        t('Holiday & peak-week pattern insights', 'छुट्टी और भीड़ सप्ताह के पैटर्न सुझाव'),
        t('Real-time AI kitchen assistant chatbot', 'रियल-टाइम AI रसोई सहायक चैटबॉट'),
      ],
      waMsg: t(
        'Hello, I want to activate the Pro Package (₹2,999/mo) on MessPredict AI.',
        'नमस्ते, मैं MessPredict AI पर प्रो पैकेज (₹2,999/माह) सक्रिय कराना चाहता हूँ।'
      ),
      highlight: true,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="w-full bg-indigo-950/40 backdrop-blur-md border-b border-white/10 fixed top-0 left-0 right-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <UtensilsCrossed className="w-5 h-5 text-indigo-200" />
            <span>MessPredict AI</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-indigo-100">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t('Features', 'सुविधाएं')}
            </a>
            <a href="#plans" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t('Packages', 'पैकेज')}
            </a>
            <a href="#contact" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t('Contact', 'संपर्क')}
            </a>
            <Link to="/login" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t('Login', 'लॉगिन')}
            </Link>
            <Link to="/register" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              {t('Request Access', 'एक्सेस मांगें')}
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher variant="dark" />
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-lg bg-white text-indigo-950 text-xs sm:text-sm font-semibold hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0"
            >
              {t('Login', 'लॉगिन')}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={t('Toggle menu', 'मेनू खोलें / बंद करें')}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-indigo-950/95 border-t border-white/10 px-4 py-4 space-y-2 text-sm font-medium text-indigo-100">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-lg hover:bg-white/10 hover:text-white"
            >
              {t('Features', 'सुविधाएं')}
            </a>
            <a
              href="#plans"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-lg hover:bg-white/10 hover:text-white"
            >
              {t('Packages', 'पैकेज')}
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-lg hover:bg-white/10 hover:text-white"
            >
              {t('Contact & WhatsApp', 'संपर्क और व्हाट्सएप')}
            </a>
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-lg hover:bg-white/10 hover:text-white"
            >
              {t('Login', 'लॉगिन')}
            </Link>
            <Link
              to="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-lg bg-white text-indigo-950 font-semibold text-center"
            >
              {t('Request Access', 'एक्सेस मांगें')}
            </Link>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 bg-gradient-to-br from-indigo-700 via-purple-700 to-indigo-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-200 tracking-wide mb-4">
            <span>{t('Mess & Bhojnalaya', 'मेस और भोजनालय')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('Tiffin Center', 'टिफिन सेंटर')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('Canteen SaaS', 'कैंटीन SaaS')}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-balance leading-[1.1]">
            MessPredict AI
          </h1>
          <p className="mt-4 text-xl sm:text-2xl font-semibold text-indigo-100 text-balance max-w-2xl mx-auto">
            {t('Smart assistant for every canteen', 'हर कैंटीन का स्मार्ट असिस्टेंट')}
          </p>
          <p className="mt-3 text-base sm:text-lg text-indigo-200 max-w-xl mx-auto">
            {t(
              '2 minutes of daily entry — get tomorrow’s exact cooking plan',
              'रोज 2 मिनट का डेटा एंट्री — कल का सटीक प्लान मिलता है'
            )}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3.5 rounded-xl bg-white text-indigo-900 font-bold text-base shadow-lg hover:bg-indigo-50 transition-colors whitespace-nowrap"
            >
              <span>{t('Login', 'लॉगिन करें')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3.5 rounded-xl bg-indigo-950/40 border border-white/25 text-white font-semibold text-base hover:bg-indigo-950/60 transition-colors whitespace-nowrap"
            >
              <span>{t('Create Account', 'नया खाता बनाएं')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <main className="flex-1">
        <section id="features" className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono-num text-slate-400">
                        0{idx + 1}
                      </span>
                    </div>
                    <h2 className="mt-5 text-lg font-bold text-slate-900">{f.title}</h2>
                    <p className="mt-1 text-sm font-semibold text-indigo-700">{f.subtitle}</p>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                  </div>
                  {idx === 2 && (
                    <button
                      type="button"
                      onClick={() => setChatOpen(true)}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer self-start"
                    >
                      <span>{t('Ask AI Assistant Now', 'AI सहायक से अभी पूछें')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Paid Packages Section */}
        <section id="plans" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
                {t('Subscription Packages', 'सदस्यता पैकेज')}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">
                {t('Choose a Package to Get Approved', 'खाता सक्रिय करने के लिए पैकेज चुनें')}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {t(
                  'Account approval is exclusively available for active package holders. Request access or message us directly on WhatsApp.',
                  'खाता स्वीकृति केवल पेड पैकेज धारकों के लिए ही उपलब्ध है। एक्सेस अनुरोध भेजें या सीधे व्हाट्सएप पर संदेश भेजें।'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`rounded-2xl border p-6 sm:p-8 flex flex-col justify-between ${
                    pkg.highlight
                      ? 'bg-indigo-950 text-white border-indigo-900 shadow-lg'
                      : 'bg-slate-50 text-slate-900 border-slate-200'
                  }`}
                >
                  <div>
                    <h3 className="text-lg font-bold">{pkg.name}</h3>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-extrabold font-mono-num">
                        {pkg.price}
                      </span>
                      <span
                        className={`text-sm ${
                          pkg.highlight ? 'text-indigo-200' : 'text-slate-500'
                        }`}
                      >
                        {pkg.period}
                      </span>
                    </div>
                    <p
                      className={`mt-2 text-sm ${
                        pkg.highlight ? 'text-indigo-200' : 'text-slate-600'
                      }`}
                    >
                      {pkg.desc}
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm">
                      {pkg.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              pkg.highlight ? 'text-emerald-400' : 'text-indigo-700'
                            }`}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 flex flex-col sm:flex-row gap-2.5">
                    <Link
                      to="/register"
                      className={`flex-1 inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        pkg.highlight
                          ? 'bg-white text-indigo-950 hover:bg-indigo-50'
                          : 'bg-indigo-700 text-white hover:bg-indigo-800'
                      }`}
                    >
                      {t('Request Access', 'एक्सेस मांगें')}
                    </Link>
                    <a
                      href={buildWhatsAppUrl(pkg.waMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>{t('WhatsApp', 'व्हाट्सएप')}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Direct WhatsApp Message Section */}
        <section id="contact" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Contact Details Card */}
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-700 uppercase">
                  {t('Contact Us', 'संपर्क करें')}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">
                  {t('Direct Support & Package Activation', 'सीधा संपर्क और पैकेज सक्रियण')}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {t(
                    'Have questions about a mess package or need quick account activation? Reach out directly via Email, Call, or WhatsApp chat.',
                    'पैकेज के बारे में जानकारी चाहिए या खाता तुरंत सक्रिय कराना चाहते हैं? सीधे ईमेल, कॉल या व्हाट्सएप चैट से संपर्क करें।'
                  )}
                </p>
              </div>

              <div className="space-y-4">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      {t('Contact Email', 'संपर्क ईमेल')}
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                      {CONTACT_EMAIL}
                    </p>
                  </div>
                </a>

                <a
                  href={`tel:+91${CONTACT_PHONE}`}
                  className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      {t('Mobile / Call Support', 'मोबाइल / कॉल सहायता')}
                    </p>
                    <p className="text-sm sm:text-base font-semibold font-mono-num text-slate-900">
                      +91 {CONTACT_PHONE}
                    </p>
                  </div>
                </a>

                <a
                  href={WHATSAPP_BASE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <WhatsAppIcon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-emerald-800">
                        {t('Instant WhatsApp Chat', 'तुरंत व्हाट्सएप चैट')}
                      </p>
                      <p className="text-sm sm:text-base font-bold font-mono-num text-emerald-950">
                        +91 {CONTACT_PHONE}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 shrink-0">
                    {t('Chat Now', 'चैट करें')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              </div>
            </div>

            {/* Direct Website Message -> Opens WhatsApp Chat */}
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {t('Send Direct Message', 'सीधा संदेश भेजें')}
                </h3>
              </div>
              <p className="text-sm text-slate-600 mb-5">
                {t(
                  'Write your message below and click the WhatsApp button — our WhatsApp chat will open directly with your message.',
                  'नीचे अपना संदेश लिखें और व्हाट्सएप बटन दबाएं — आपका संदेश लेकर व्हाट्सएप चैट सीधे खुल जाएगी।'
                )}
              </p>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t('Your Name', 'आपका नाम')}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder={t('e.g. Ramesh Sharma', 'जैसे: रमेश शर्मा')}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-mess"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t('Mess / Bhojnalaya Name', 'मेस / भोजनालय का नाम')}
                    </label>
                    <input
                      id="contact-mess"
                      type="text"
                      value={senderMess}
                      onChange={(e) => setSenderMess(e.target.value)}
                      placeholder={t('e.g. Annapurna Mess', 'जैसे: अन्नपूर्णा मेस')}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-msg"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t('Your Message', 'आपका संदेश')}
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={t(
                      'Hello, I want to activate a package for my mess/canteen...',
                      'नमस्ते, मुझे अपने मेस/कैंटीन के लिए पैकेज सक्रिय कराना है...'
                    )}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2.5 shadow-sm"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                  <span>
                    {t(
                      `Message on WhatsApp (+91 ${CONTACT_PHONE})`,
                      `व्हाट्सएप पर संदेश भेजें (+91 ${CONTACT_PHONE})`
                    )}
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Floating Direct WhatsApp Chat Button */}
      {!chatOpen && (
        <a
          href={WHATSAPP_BASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('Chat on WhatsApp', 'व्हाट्सएप पर चैट करें')}
          title={t(`WhatsApp: +91 ${CONTACT_PHONE}`, `व्हाट्सएप: +91 ${CONTACT_PHONE}`)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg transition-transform hover:scale-105"
        >
          <WhatsAppIcon className="w-6 h-6" />
          <span className="hidden sm:inline text-xs font-bold">
            {t('WhatsApp Chat', 'व्हाट्सएप चैट')}
          </span>
        </a>
      )}

      <MessChatbot
        externalOpen={chatOpen}
        onExternalClose={() => setChatOpen(false)}
        hideFloatingTrigger
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="font-semibold text-slate-700">MessPredict AI</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleTryDemo}
              className="text-slate-500 hover:text-indigo-700 underline underline-offset-4 font-medium transition-colors py-1 cursor-pointer"
            >
              {t('Try Demo', 'डेमो देखें')}
            </button>
            <span aria-hidden="true">·</span>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-slate-900">
              {CONTACT_EMAIL}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:text-emerald-800"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>+91 {CONTACT_PHONE}</span>
            </a>
          </div>

          <Link
            to="/admin/login"
            className="text-slate-500 hover:text-slate-900 font-medium transition-colors py-1"
          >
            {t('Admin? →', 'एडमिन? →')}
          </Link>
        </div>
      </footer>
    </div>
  );
}
