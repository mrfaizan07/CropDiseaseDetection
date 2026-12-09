import { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import Loader from '../components/Loader.jsx';
import API from '../services/api.js';
import { useTheme } from '../context/ThemeContext.jsx';
import {
  AlertTriangleIcon,
  CameraIcon,
  CheckCircleIcon,
  CloseIcon,
  FlaskIcon,
  LeafIcon,
  MessageIcon,
  MicIcon,
  PrintIcon,
  RefreshIcon,
  SendIcon,
  SpeakerIcon,
  StopIcon,
  UploadIcon
} from '../components/Icons.jsx';

function SprayDosageMini({ result, language }) {
  const [acres, setAcres] = useState(1);
  const [tankSize, setTankSize] = useState(15);
  const [calc, setCalc] = useState(null);
  const [loading, setLoading] = useState(false);

  const dose = result.dosagePerLiter || 2.5;
  const unit = result.dosageUnit || 'g/L';

  const runCalc = async (targetAcres = acres, targetTank = tankSize) => {
    setLoading(true);
    try {
      const res = await API.post('/fertilizers/calculate-dosage', {
        areaAcres: targetAcres,
        dosagePerLiter: dose,
        dosageUnit: unit,
        tankSizeLiters: targetTank
      });
      if (res.data?.success) setCalc(res.data.calculation);
    } catch {
      const totalWater = Math.round(targetAcres * 180);
      const tanks = Math.ceil(totalWater / targetTank);
      const perTank = Number((dose * targetTank).toFixed(1));
      const totalProductKgOrL = Number(((totalWater * dose) / 1000).toFixed(2));
      setCalc({
        totalWaterLiters: totalWater,
        totalTanks: tanks,
        perTankProduct: perTank,
        perTankUnit: unit.startsWith('ml') ? 'ml' : 'g',
        totalProductKgOrL,
        totalUnit: unit.startsWith('ml') ? 'Liters' : 'kg',
        estimatedCostINR: Math.round(totalProductKgOrL * 650)
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!result.isHealthy && dose > 0) runCalc(1, 15);
  }, [dose, result.isHealthy]);

  if (result.isHealthy || dose <= 0) return null;

  return (
    <div className="fg-dosage-box">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBlockEnd: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FlaskIcon size={18} style={{ color: 'var(--brand-accent)' }} />
          <div>
            <strong style={{ fontSize: 'var(--text-base)', display: 'block' }}>
              {language === 'hi' ? 'स्प्रे टैंक मात्रा कैलकुलेटर' : 'Spray Tank Dosage'}
            </strong>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {language === 'hi' ? 'अनुशंसित दर:' : 'Standard rate:'} {dose} {unit}
            </span>
          </div>
        </div>
        <button type="button" onClick={() => runCalc()} disabled={loading} className="fg-btn fg-btn-secondary fg-btn-sm fg-no-print">
          <RefreshIcon size={13} />
          <span>{loading ? '...' : (language === 'hi' ? 'फिर से जोड़ें' : 'Recalculate')}</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBlockEnd: 14 }}>
        <div>
          <label className="fg-label" htmlFor={`acres-${result.className}`} style={{ display: 'block', marginBlockEnd: 4 }}>
            {language === 'hi' ? 'खेत का क्षेत्रफल (एकड़)' : 'Field Area (Acres)'}
          </label>
          <input
            id={`acres-${result.className}`}
            type="number"
            min="0.25"
            step="0.25"
            className="fg-input"
            value={acres}
            onChange={(e) => {
              const v = Number(e.target.value) || 0.25;
              setAcres(v);
              runCalc(v, tankSize);
            }}
          />
        </div>
        <div>
          <label className="fg-label" htmlFor={`tank-${result.className}`} style={{ display: 'block', marginBlockEnd: 4 }}>
            {language === 'hi' ? 'स्प्रे पंप टैंक (लीटर)' : 'Pump Tank Size (Liters)'}
          </label>
          <select
            id={`tank-${result.className}`}
            className="fg-select"
            value={tankSize}
            onChange={(e) => {
              const v = Number(e.target.value);
              setTankSize(v);
              runCalc(acres, v);
            }}
          >
            <option value={15}>15 Liters</option>
            <option value={16}>16 Liters</option>
            <option value={20}>20 Liters</option>
          </select>
        </div>
      </div>

      {calc && (
        <div className="fg-dosage-metrics">
          <div className="fg-dosage-metric">
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {language === 'hi' ? `प्रति ${tankSize}L टैंक` : `Per ${tankSize}L Tank`}
            </div>
            <strong className="tabular" style={{ fontSize: 'var(--text-lg)', color: 'var(--brand-accent)' }}>
              {calc.perTankProduct} {calc.perTankUnit}
            </strong>
          </div>
          <div className="fg-dosage-metric">
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {language === 'hi' ? 'कुल टैंक लगेंगे' : 'Total Tanks'}
            </div>
            <strong className="tabular" style={{ fontSize: 'var(--text-lg)' }}>
              {calc.totalTanks} ({calc.totalWaterLiters}L)
            </strong>
          </div>
          <div className="fg-dosage-metric">
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {language === 'hi' ? 'कुल दवा' : 'Total Product'}
            </div>
            <strong className="tabular" style={{ fontSize: 'var(--text-lg)' }}>
              {calc.totalProductKgOrL} {calc.totalUnit}
            </strong>
          </div>
          <div className="fg-dosage-metric">
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {language === 'hi' ? 'अनुमानित खर्च' : 'Est. Cost'}
            </div>
            <strong className="tabular" style={{ fontSize: 'var(--text-lg)', color: 'var(--accent-ochre)' }}>
              ~₹{calc.estimatedCostINR}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}

function Prediction() {
  const { language } = useTheme();
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [results, setResults] = useState(null);
  const [speakingText, setSpeakingText] = useState(null);
  const [quickExplain, setQuickExplain] = useState({});
  const [loadingExplain, setLoadingExplain] = useState({});
  const [explainLang, setExplainLang] = useState(language);
  const [activeDetailsTab, setActiveDetailsTab] = useState({});

  const [cameraStream, setCameraStream] = useState(null);
  const [cameraFacing, setCameraFacing] = useState('environment');

  const [diseaseChat, setDiseaseChat] = useState({});
  const [diseaseChatInput, setDiseaseChatInput] = useState({});
  const [loadingDiseaseChat, setLoadingDiseaseChat] = useState({});

  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraDialogRef = useRef(null);

  useEffect(() => {
    setExplainLang(language);
  }, [language]);

  useEffect(() => {
    const synth = synthRef.current;
    return () => {
      if (synth) synth.cancel();
      if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
    };
  }, [cameraStream]);

  const extractCropAndDisease = (className, diseaseName) => {
    let cleanCrop = '';
    let cleanDisease = '';
    if (className?.includes('___')) {
      const parts = className.split('___');
      cleanCrop = parts[0];
      cleanDisease = parts[1];
    } else if (className?.includes('_')) {
      const parts = className.split('_');
      cleanCrop = parts[0];
      cleanDisease = parts.slice(1).join('_');
    } else {
      cleanCrop = className || 'Crop';
      cleanDisease = (diseaseName || 'Unknown').replace(/\s+/g, '_');
    }
    if (cleanDisease.toLowerCase().includes('healthy')) cleanDisease = 'healthy';
    return {
      crop: cleanCrop.replace(/_/g, ' '),
      disease: cleanDisease,
      displayCrop: cleanCrop.replace(/_/g, ' '),
      displayDisease: diseaseName || cleanDisease.replace(/_/g, ' ')
    };
  };

  const processImageFiles = (files) => {
    const incoming = Array.from(files || []);
    if (incoming.length === 0) return;
    if (images.length + incoming.length > 3) {
      toast.error(language === 'hi' ? 'एक बार में अधिकतम 3 फोटो ही चुनें।' : 'Maximum 3 leaf photos per scan.');
      return;
    }

    const validFiles = incoming.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5MB`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;
    setImages((prev) => [...prev, ...validFiles]);
    setPreviews((prev) => [...prev, ...validFiles.map((f) => URL.createObjectURL(f))]);
    setResults(null);
    setQuickExplain({});
  };

  const startCamera = async (facing = 'environment') => {
    try {
      if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing } } });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      setCameraStream(stream);
      setCameraFacing(facing);
      cameraDialogRef.current?.showModal();
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 50);
    } catch {
      toast.error('Camera permission denied or unavailable.');
    }
  };

  const closeCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
    if (cameraDialogRef.current?.open) cameraDialogRef.current.close();
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `leaf-${Date.now()}.jpg`, { type: 'image/jpeg' });
        processImageFiles([file]);
        closeCamera();
        toast.success(language === 'hi' ? 'फोटो ली गई!' : 'Photo captured!');
      },
      'image/jpeg',
      0.92
    );
  };

  const handlePredict = async () => {
    if (images.length === 0) return toast.error('Please add a leaf photo first');
    setPredicting(true);
    const formData = new FormData();
    images.forEach((img) => formData.append('images', img));
    try {
      const res = await API.post('/detection/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 65000
      });
      setResults(res.data);
      toast.success(language === 'hi' ? 'जांच पूरी हुई!' : 'Diagnosis complete!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not analyze image. Try a clearer leaf photo.');
      if (error.response?.data?.results) setResults(error.response.data);
    } finally {
      setPredicting(false);
    }
  };

  const clearImages = () => {
    previews.forEach((p) => URL.revokeObjectURL(p));
    setImages([]);
    setPreviews([]);
    setResults(null);
    setQuickExplain({});
    synthRef.current?.cancel();
    setSpeakingText(null);
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(previews[index]);
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
    setResults(null);
  };

  const speakText = (text, id, lang = 'en') => {
    if (!synthRef.current) return toast.error('Audio playback not supported on this device');
    synthRef.current.cancel();
    if (speakingText === id) {
      setSpeakingText(null);
      return;
    }
    const clean = (text || '').replace(/[^\p{L}\p{N}\s.,!?-]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = lang === 'hi' ? 0.85 : 0.92;
    u.onstart = () => setSpeakingText(id);
    u.onend = () => setSpeakingText(null);
    u.onerror = () => setSpeakingText(null);
    synthRef.current.speak(u);
  };

  const getQuickExplanation = async (result, lang) => {
    const { crop, disease } = extractCropAndDisease(result.className, result.diseaseName);
    const key = `${crop}_${disease}_${lang}`;
    setExplainLang(lang);
    if (quickExplain[key]) {
      speakText(quickExplain[key], `explain-${key}`, lang);
      return;
    }

    setLoadingExplain((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await API.post('/chatbot/quick-explain', {
        diseaseName: result.diseaseName || disease,
        cropName: result.cropName || crop,
        symptoms: result.symptoms,
        treatment: result.treatment,
        prevention: result.prevention,
        organicRemedy: result.organicRemedy,
        language: lang
      });
      if (res.data?.success) {
        setQuickExplain((prev) => ({ ...prev, [key]: res.data.reply }));
        speakText(res.data.reply, `explain-${key}`, lang);
      }
    } catch {
      toast.error('Could not load explanation');
    } finally {
      setLoadingExplain((prev) => ({ ...prev, [key]: false }));
    }
  };

  const askNaturalQuestion = async (result, question, lang) => {
    const { crop, disease } = extractCropAndDisease(result.className, result.diseaseName);
    const chatKey = `${crop}_${disease}_chat`;
    if (!question.trim()) return;

    setLoadingDiseaseChat((prev) => ({ ...prev, [chatKey]: true }));
    const existing = diseaseChat[chatKey] || [];
    setDiseaseChat((prev) => ({ ...prev, [chatKey]: [...existing, { role: 'user', msg: question }] }));

    try {
      const res = await API.post('/chatbot/disease-qa', {
        diseaseName: result.diseaseName || disease,
        cropName: result.cropName || crop,
        question,
        language: lang,
        context: existing
      });
      if (res.data?.success) {
        setDiseaseChat((prev) => ({
          ...prev,
          [chatKey]: [...(prev[chatKey] || []), { role: 'assistant', msg: res.data.reply }]
        }));
      }
    } catch {
      toast.error('Failed to get answer');
    } finally {
      setLoadingDiseaseChat((prev) => ({ ...prev, [chatKey]: false }));
    }
  };

  const startVoiceQuestion = (result, lang) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return toast.error('Voice input works in Chrome, Edge, or Safari.');
    const rec = new SpeechRecognition();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.onresult = (e) => {
      const spoken = e.results[0][0].transcript;
      askNaturalQuestion(result, spoken, lang);
    };
    rec.start();
    toast.success(lang === 'hi' ? 'अब बोलें...' : 'Listening...');
  };

  return (
    <div className="fg-page">
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <div className="fg-container fg-enter">
        <div className="fg-section-head">
          <div>
            <span className="fg-eyebrow">
              {language === 'hi' ? 'टमाटर · आलू · शिमला मिर्च' : 'Tomato · Potato · Bell Pepper'}
            </span>
            <h1>{language === 'hi' ? 'फसल पत्ती की जांच' : 'Leaf Diagnostics'}</h1>
            <p className="fg-subtitle">
              {language === 'hi'
                ? 'साफ़ रोशनी में पत्ती की फोटो खींचें या अपलोड करें और तुरंत इलाज व दवा की मात्रा देखें।'
                : 'Upload or capture up to 3 daylight leaf photos to identify disease and calculate spray dosages.'}
            </p>
          </div>
        </div>

        <div className={!results && !predicting ? 'fg-scan-layout' : ''}>
          <div
            className={`fg-dropzone fg-no-print${isDragging ? ' dragging' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              processImageFiles(e.dataTransfer.files);
            }}
            style={{ marginBlockEnd: 22 }}
          >
            <div className="fg-dropzone-icon">
              <LeafIcon size={24} />
            </div>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBlockEnd: 6 }}>
              {language === 'hi' ? 'पत्ती की फोटो चुनें या कैमरे से खींचें' : 'Add leaf photos for inspection'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginBlockEnd: 20 }}>
              {language === 'hi' ? 'एक बार में 3 फोटो तक · अधिकतम 5MB' : 'Up to 3 images per scan · Max 5MB each'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => startCamera('environment')} className="fg-btn fg-btn-primary fg-btn-lg">
                <CameraIcon size={19} />
                <span>{language === 'hi' ? 'कैमरा खोलें' : 'Take Photo'}</span>
              </button>

              <input
                ref={fileInputRef}
                id="leaf-file-upload"
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  processImageFiles(e.target.files);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="fg-btn fg-btn-secondary fg-btn-lg"
              >
                <UploadIcon size={19} />
                <span>{language === 'hi' ? 'गैलरी से चुनें' : 'Upload Photo'}</span>
              </button>
            </div>

            {previews.length > 0 && (
              <div className="fg-preview-strip">
                <div className="fg-preview-list">
                  {previews.map((src, idx) => (
                    <div key={idx} className="fg-preview-item">
                      <img src={src} alt={`Leaf sample ${idx + 1}`} className="fg-preview-thumb" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="fg-preview-remove"
                      >
                        <CloseIcon size={13} />
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" onClick={handlePredict} disabled={predicting} className="fg-btn fg-btn-primary fg-btn-lg" style={{ minInlineSize: 200 }}>
                    {predicting
                      ? <><span className="fg-spinner" /> {language === 'hi' ? 'जांच जारी...' : 'Analyzing...'}</>
                      : (language === 'hi' ? 'फसल की जांच करें' : 'Run Diagnosis')}
                  </button>
                  <button type="button" onClick={clearImages} className="fg-btn fg-btn-secondary fg-btn-lg">
                    {language === 'hi' ? 'हटाएं' : 'Clear'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {!results && !predicting && (
            <aside className="fg-card fg-guidelines-card fg-no-print">
              <div>
                <span className="fg-eyebrow">{language === 'hi' ? 'फोटो नियम' : 'Capture Guidelines'}</span>
                <h2 style={{ fontSize: 'var(--text-base)' }}>
                  {language === 'hi' ? 'सटीक परिणाम के लिए' : 'For accurate readings'}
                </h2>
              </div>
              {[
                { title: language === 'hi' ? 'दिन की रोशनी में लें' : 'Use Daylight', text: language === 'hi' ? 'छांव या तेज़ फ्लैश से बचें।' : 'Photograph leaves in even natural light without heavy glare.' },
                { title: language === 'hi' ? 'पत्ती पास से दिखाएं' : 'Center Affected Area', text: language === 'hi' ? 'दाग या धब्बा साफ़ दिखना चाहिए।' : 'Frame spots, lesions, or curling clearly within the shot.' },
                { title: language === 'hi' ? 'आवाज़ में सुनें' : 'Audio Readout', text: language === 'hi' ? 'जांच के बाद हिंदी में सुन सकते हैं।' : 'Listen to treatment guidance in Hindi or English after scanning.' }
              ].map((tip) => (
                <div key={tip.title} className="fg-guideline-item">
                  <strong style={{ fontSize: 'var(--text-sm)', display: 'block', marginBlockEnd: 2 }}>{tip.title}</strong>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>{tip.text}</span>
                </div>
              ))}
            </aside>
          )}
        </div>

        {predicting && <Loader text={language === 'hi' ? 'पत्ती की जांच हो रही है, कृपया प्रतीक्षा करें...' : 'Analyzing leaf health and preparing treatment steps...'} />}

        <dialog ref={cameraDialogRef} aria-labelledby="camera-modal-title" onClose={closeCamera}>
          <div style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: 12 }}>
              <h2 id="camera-modal-title" style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>
                {cameraFacing === 'environment'
                  ? (language === 'hi' ? 'पीछे का कैमरा' : 'Back Camera')
                  : (language === 'hi' ? 'सामने का कैमरा' : 'Front Camera')}
              </h2>
              <button type="button" onClick={closeCamera} className="fg-icon-btn" aria-label="Close camera">
                <CloseIcon size={17} />
              </button>
            </div>
            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', background: '#000', marginBlockEnd: 14 }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{
                  inlineSize: '100%',
                  maxBlockSize: '58dvh',
                  objectFit: 'cover',
                  transform: cameraFacing === 'user' ? 'scaleX(-1)' : 'none'
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="fg-btn fg-btn-secondary"
                onClick={() => startCamera(cameraFacing === 'environment' ? 'user' : 'environment')}
              >
                <RefreshIcon size={15} />
                <span>{language === 'hi' ? 'कैमरा बदलें' : 'Switch'}</span>
              </button>
              <button type="button" className="fg-btn fg-btn-primary" onClick={capturePhoto} autoFocus>
                <CameraIcon size={16} />
                <span>{language === 'hi' ? 'फोटो खींचें' : 'Capture'}</span>
              </button>
              <button type="button" className="fg-btn fg-btn-danger" onClick={closeCamera}>
                {language === 'hi' ? 'बंद करें' : 'Cancel'}
              </button>
            </div>
          </div>
        </dialog>

        {results?.results && (
          <section aria-label="Diagnosis Results" style={{ display: 'flex', flexDirection: 'column', gap: 22 }} className="fg-enter">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <h2 className="fg-title">
                {language === 'hi' ? 'जांच रिपोर्ट' : 'Diagnosis Report'}
              </h2>
              <button type="button" className="fg-btn fg-btn-secondary fg-btn-sm fg-no-print" onClick={() => window.print()}>
                <PrintIcon size={15} />
                <span>{language === 'hi' ? 'प्रिंट / PDF' : 'Print Report'}</span>
              </button>
            </div>

            {results.results.map((result, idx) => {
              const isHealthy = result.isHealthy;
              const { crop, disease, displayCrop, displayDisease } = extractCropAndDisease(result.className, result.diseaseName);
              const chatKey = `${crop}_${disease}_chat`;
              const activeExplainKey = `${crop}_${disease}_${explainLang}`;
              const currentTab = activeDetailsTab[idx] || 'treatment';

              return (
                <article key={idx} className="fg-card" style={{ overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
                  <div className={`fg-result-banner ${isHealthy ? 'is-healthy' : 'is-diseased'}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {isHealthy ? <CheckCircleIcon size={24} /> : <AlertTriangleIcon size={24} />}
                      <div>
                        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {result.cropName || displayCrop} · {isHealthy ? (language === 'hi' ? 'स्वस्थ फसल' : 'Healthy Leaf') : (language === 'hi' ? 'उपचार आवश्यक' : 'Action Needed')}
                        </div>
                        <h3 style={{ fontSize: 'var(--text-lg)', marginBlockStart: 2 }}>{displayDisease}</h3>
                      </div>
                    </div>

                    <span className="fg-badge fg-confidence-pill tabular">
                      {result.confidence}% {language === 'hi' ? 'सटीकता' : 'Confidence'}
                    </span>
                  </div>

                  <div className="fg-result-body">
                    <div className="fg-audio-bar fg-no-print">
                      <div>
                        <strong style={{ fontSize: 'var(--text-sm)', display: 'block' }}>
                          {language === 'hi' ? 'आसान भाषा में सुनें या पढ़ें' : 'Audio Treatment Summary'}
                        </strong>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                          {language === 'hi' ? 'बटन दबाएं और पूरी सलाह आवाज़ में सुनें' : 'Select a language to generate and play audio guidance'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => getQuickExplanation(result, 'hi')}
                          disabled={loadingExplain[`${crop}_${disease}_hi`]}
                          className={`fg-speak-btn${speakingText === `explain-${crop}_${disease}_hi` ? ' speaking' : ''}`}
                        >
                          <SpeakerIcon size={14} />
                          <span>{loadingExplain[`${crop}_${disease}_hi`] ? 'लोड हो रहा...' : 'हिंदी में सुनें'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => getQuickExplanation(result, 'en')}
                          disabled={loadingExplain[`${crop}_${disease}_en`]}
                          className={`fg-speak-btn${speakingText === `explain-${crop}_${disease}_en` ? ' speaking' : ''}`}
                        >
                          <SpeakerIcon size={14} />
                          <span>{loadingExplain[`${crop}_${disease}_en`] ? 'Loading...' : 'Listen in English'}</span>
                        </button>
                      </div>
                    </div>

                    {quickExplain[activeExplainKey] && (
                      <div className="fg-panel-muted" style={{ padding: 16, marginBlockEnd: 18, background: 'var(--status-info-bg)', color: 'var(--status-info-fg)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: 6 }}>
                          <strong>{explainLang === 'hi' ? 'किसान सलाह (हिंदी)' : 'Summary Advice (English)'}</strong>
                          <button
                            type="button"
                            onClick={() => speakText(quickExplain[activeExplainKey], `explain-${activeExplainKey}`, explainLang)}
                            className="fg-speak-btn fg-no-print"
                          >
                            {speakingText === `explain-${activeExplainKey}` ? <StopIcon size={13} /> : <SpeakerIcon size={13} />}
                            <span>{speakingText === `explain-${activeExplainKey}` ? 'Stop' : 'Replay'}</span>
                          </button>
                        </div>
                        <p style={{ fontSize: 'var(--text-sm)', lineHeight: 1.65 }}>{quickExplain[activeExplainKey]}</p>
                      </div>
                    )}

                    <div className={`fg-summary-callout${isHealthy ? '' : ' is-diseased'}`}>
                      {result.aiExplanation}
                    </div>

                    <div className="fg-tabs" role="tablist" aria-label="Treatment details" style={{ marginBlockEnd: 14 }}>
                      {[
                        { id: 'treatment', label: language === 'hi' ? 'दवा व उपचार' : 'Treatment' },
                        { id: 'organic', label: language === 'hi' ? 'जैविक उपाय' : 'Organic' },
                        { id: 'prevention', label: language === 'hi' ? 'लक्षण व बचाव' : 'Prevention' }
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={currentTab === tab.id}
                          onClick={() => setActiveDetailsTab((prev) => ({ ...prev, [idx]: tab.id }))}
                          className={`fg-tab${currentTab === tab.id ? ' active' : ''}`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="fg-detail-panel" role="tabpanel">
                      {currentTab === 'treatment' && (
                        <>
                          <p><strong>{language === 'hi' ? 'मुख्य उपचार:' : 'Primary Treatment:'}</strong> {result.treatment}</p>
                          <p><strong>{language === 'hi' ? 'रासायनिक विकल्प:' : 'Chemical Control:'}</strong> {result.chemicalControl}</p>
                          <p><strong>{language === 'hi' ? 'अवधि:' : 'Timeline:'}</strong> {result.duration}</p>
                        </>
                      )}
                      {currentTab === 'organic' && (
                        <>
                          <p><strong>{language === 'hi' ? 'जैविक उपचार:' : 'Organic Remedy:'}</strong> {result.organicRemedy}</p>
                          <p style={{ color: 'var(--text-secondary)' }}>
                            {language === 'hi' ? 'सुबह या शाम के समय ही छिड़काव करें।' : 'Apply during cooler morning or evening hours for optimal absorption.'}
                          </p>
                        </>
                      )}
                      {currentTab === 'prevention' && (
                        <>
                          <p><strong>{language === 'hi' ? 'कारण:' : 'Cause:'}</strong> {result.cause}</p>
                          <p><strong>{language === 'hi' ? 'लक्षण:' : 'Symptoms:'}</strong> {result.symptoms}</p>
                          <p><strong>{language === 'hi' ? 'बचाव:' : 'Prevention:'}</strong> {result.prevention}</p>
                          <p><strong>{language === 'hi' ? 'उपज पर असर:' : 'Yield Impact:'}</strong> {result.yieldLoss}</p>
                        </>
                      )}
                    </div>

                    <SprayDosageMini result={result} language={language} />

                    <div className="fg-qa-box fg-no-print">
                      <strong style={{ display: 'block', marginBlockEnd: 10, fontSize: 'var(--text-sm)' }}>
                        {language === 'hi' ? `${displayDisease} के बारे में सवाल पूछें` : `Follow-up questions about ${displayDisease}`}
                      </strong>

                      {diseaseChat[chatKey]?.length > 0 && (
                        <div className="fg-qa-thread">
                          {diseaseChat[chatKey].map((m, i) => (
                            <div key={i} className={`fg-qa-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}`}>
                              {m.msg}
                            </div>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={() => startVoiceQuestion(result, explainLang)}
                          className="fg-icon-btn"
                          style={{ minInlineSize: 40, minBlockSize: 40 }}
                          aria-label={language === 'hi' ? 'बोलकर सवाल पूछें' : 'Ask by voice'}
                        >
                          <MicIcon size={17} />
                        </button>
                        <input
                          type="text"
                          className="fg-input"
                          placeholder={explainLang === 'hi' ? 'लिखें या माइक दबाकर बोलें...' : 'Type or tap mic to ask...'}
                          value={diseaseChatInput[chatKey] || ''}
                          onChange={(e) => setDiseaseChatInput((prev) => ({ ...prev, [chatKey]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.nativeEvent.isComposing && !loadingDiseaseChat[chatKey]) {
                              const q = diseaseChatInput[chatKey]?.trim();
                              if (q) {
                                askNaturalQuestion(result, q, explainLang);
                                setDiseaseChatInput((prev) => ({ ...prev, [chatKey]: '' }));
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          disabled={loadingDiseaseChat[chatKey] || !diseaseChatInput[chatKey]?.trim()}
                          onClick={() => {
                            const q = diseaseChatInput[chatKey]?.trim();
                            if (q) {
                              askNaturalQuestion(result, q, explainLang);
                              setDiseaseChatInput((prev) => ({ ...prev, [chatKey]: '' }));
                            }
                          }}
                          className="fg-btn fg-btn-primary fg-btn-sm"
                          style={{ minBlockSize: 40, paddingInline: 14 }}
                          aria-label="Send question"
                        >
                          <SendIcon size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="fg-no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBlockStart: 18, paddingBlockStart: 16, borderBlockStart: '1px solid var(--border-subtle)' }}>
                      <button
                        type="button"
                        onClick={() => speakText(result.treatment, `treat-${idx}`, explainLang)}
                        className="fg-speak-btn"
                      >
                        {speakingText === `treat-${idx}` ? <StopIcon size={14} /> : <SpeakerIcon size={14} />}
                        <span>{language === 'hi' ? 'उपचार सुनें' : 'Listen Treatment'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const txt = `FarmGuru Diagnosis\nCrop: ${result.cropName || displayCrop}\nCondition: ${displayDisease} (${result.confidence}%)\n\nTreatment: ${result.treatment}\nOrganic: ${result.organicRemedy}`;
                          window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
                        }}
                        className="fg-btn fg-btn-soft fg-btn-sm"
                      >
                        <MessageIcon size={15} />
                        <span>{language === 'hi' ? 'WhatsApp पर भेजें' : 'Share on WhatsApp'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}

export default Prediction;
