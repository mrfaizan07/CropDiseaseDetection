import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.jsx';

function Footer() {
  const { language } = useTheme();

  return (
    <footer className="fg-footer">
      <div className="fg-container">
        <div className="fg-footer-grid">
          <div>
            <div className="fg-brand" style={{ marginBlockEnd: 8 }}>
              <img src="/farmguru-logo.png" alt="" className="fg-brand-logo" />
              <span>FarmGuru</span>
            </div>
            <p className="fg-subtitle">
              {language === 'hi'
                ? 'फसल रोग पहचान, मौसम छिड़काव सलाह, मंडी भाव और खेत संचालन प्रणाली।'
                : 'Crop disease diagnostics, weather spray guidance, market pricing, and plot operations.'}
            </p>
          </div>

          <nav aria-label="Platform">
            <h2 className="fg-footer-col-title">
              {language === 'hi' ? 'प्रमुख सेवाएं' : 'Platform'}
            </h2>
            <ul className="fg-footer-list">
              <li><Link to="/predict">{language === 'hi' ? 'फसल जांच' : 'Scan Leaf'}</Link></li>
              <li><Link to="/dashboard">{language === 'hi' ? 'किसान डैशबोर्ड' : 'Dashboard'}</Link></li>
              <li><Link to="/history">{language === 'hi' ? 'स्कैन इतिहास' : 'Scan History'}</Link></li>
              <li><Link to="/profile">{language === 'hi' ? 'खाता सेटिंग्स' : 'Account Settings'}</Link></li>
            </ul>
          </nav>

          <nav aria-label="Tools">
            <h2 className="fg-footer-col-title">
              {language === 'hi' ? 'कृषि उपकरण' : 'Field Tools'}
            </h2>
            <ul className="fg-footer-list">
              <li><Link to="/agro-hub?tab=shops">{language === 'hi' ? 'नज़दीकी खाद दुकानें' : 'Nearby Agro Shops'}</Link></li>
              <li><Link to="/agro-hub?tab=crops">{language === 'hi' ? 'फसल व खाद गाइड' : 'Crop & Fertilizer Guide'}</Link></li>
              <li><Link to="/agro-hub?tab=calculator">{language === 'hi' ? 'टैंक व लाभ कैलकुलेटर' : 'Dosage & ROI Calculator'}</Link></li>
              <li><Link to="/agro-hub?tab=plots">{language === 'hi' ? 'खेत व खर्च लॉग' : 'Farm Plot Ledger'}</Link></li>
            </ul>
          </nav>
        </div>

        <div className="fg-footer-bottom">
          <span>© {new Date().getFullYear()} FarmGuru</span>
          <span>
            {language === 'hi' ? 'हिंदी और English में उपलब्ध' : 'Available in English & हिंदी'}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
