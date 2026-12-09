import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useNavigate } from 'react-router-dom';
import API, { SERVER_ORIGIN } from '../services/api.js';
import Loader from '../components/Loader.jsx';
import { formatDate } from '../services/helpers.js';
import toast from 'react-hot-toast';
import { CameraIcon, LeafIcon, TrashIcon } from '../components/Icons.jsx';

function History() {
  const { isAuthenticated } = useAuth();
  const { language } = useTheme();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [filterResult, setFilterResult] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const confirmDialogRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchHistory();
  }, [isAuthenticated]);

  const fetchHistory = async () => {
    try {
      const res = await API.get('/detection/history');
      setHistory(res.data.history || []);
    } catch {
      toast.error('Failed to load scan history');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (scanId, treatmentStatus) => {
    try {
      const res = await API.patch(`/detection/${scanId}/status`, { treatmentStatus });
      if (res.data?.success) {
        setHistory((prev) => prev.map((s) => (s._id === scanId ? res.data.detection : s)));
        toast.success('Treatment status updated');
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleSaveNote = async (scanId) => {
    try {
      const res = await API.patch(`/detection/${scanId}/status`, { notes: noteDrafts[scanId] ?? '' });
      if (res.data?.success) {
        setHistory((prev) => prev.map((s) => (s._id === scanId ? res.data.detection : s)));
        toast.success('Field note saved');
      }
    } catch {
      toast.error('Could not save note');
    }
  };

  const openDeleteModal = (scan) => {
    setDeleteTarget(scan);
    confirmDialogRef.current?.showModal();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await API.delete(`/detection/${deleteTarget._id}`);
      setHistory((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      toast.success('Scan deleted');
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleteTarget(null);
      confirmDialogRef.current?.close();
    }
  };

  const filtered = history.filter((scan) => {
    if (filterResult !== 'ALL' && scan.overallResult !== filterResult) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchDisease = scan.results?.some(
        (r) => (r.diseaseName || '').toLowerCase().includes(q) || (r.cropName || '').toLowerCase().includes(q)
      );
      if (!matchDisease) return false;
    }
    return true;
  });

  if (loading) return <Loader text="Loading scan history..." />;

  return (
    <div className="fg-page">
      <div className="fg-container fg-enter">
        <div className="fg-section-head">
          <div>
            <span className="fg-eyebrow">{language === 'hi' ? 'फसल स्वास्थ्य लॉग' : 'Field Health Log'}</span>
            <h1>{language === 'hi' ? 'स्कैन और उपचार इतिहास' : 'Scan & Treatment History'}</h1>
          </div>
          <button type="button" onClick={() => navigate('/predict')} className="fg-btn fg-btn-primary">
            <CameraIcon size={16} />
            <span>{language === 'hi' ? 'नई जांच करें' : 'New Leaf Scan'}</span>
          </button>
        </div>

        <div className="fg-card" style={{ padding: 12, marginBlockEnd: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="fg-tabs" role="tablist" aria-label="Filter scan records">
            {['ALL', 'Healthy', 'Diseased'].map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filterResult === f}
                onClick={() => setFilterResult(f)}
                className={`fg-tab${filterResult === f ? ' active' : ''}`}
              >
                {f === 'ALL' ? `All (${history.length})` : f}
              </button>
            ))}
          </div>
          <search>
            <input
              type="search"
              className="fg-input"
              aria-label="Search scans"
              placeholder={language === 'hi' ? 'फसल या रोग खोजें...' : 'Search crop or disease...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ inlineSize: 'min(260px, 75dvw)' }}
            />
          </search>
        </div>

        {filtered.length === 0 ? (
          <div className="fg-card" style={{ padding: 48, textAlign: 'center' }}>
            <div className="fg-dropzone-icon">
              <LeafIcon size={24} />
            </div>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 8 }}>No matching scan records</h2>
            <p style={{ color: 'var(--text-muted)', marginBlockEnd: 20, marginInline: 'auto' }}>
              {history.length === 0 ? 'Scan your first crop leaf to begin tracking health.' : 'Try clearing your search or filter.'}
            </p>
            <button type="button" onClick={() => navigate('/predict')} className="fg-btn fg-btn-primary">
              Start Leaf Diagnosis
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((scan) => {
              const primary = scan.results?.[0] || {};
              const imgPath = scan.images?.[0]?.path;
              const isExpanded = expandedId === scan._id;

              return (
                <article key={scan._id} className="fg-card fg-card-interactive" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      {imgPath ? (
                        <img
                          src={`${SERVER_ORIGIN}${imgPath}`}
                          alt={primary.diseaseName || 'Scanned leaf'}
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          style={{ inlineSize: 60, blockSize: 60, objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}
                        />
                      ) : (
                        <div style={{ inlineSize: 60, blockSize: 60, borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', color: 'var(--brand-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <LeafIcon size={22} />
                        </div>
                      )}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBlockEnd: 4 }}>
                          <span className={`fg-badge ${scan.overallResult === 'Healthy' ? 'fg-badge-healthy' : 'fg-badge-danger'}`}>
                            {scan.overallResult}
                          </span>
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{formatDate(scan.createdAt)}</span>
                        </div>
                        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700 }}>{primary.diseaseName || 'Leaf Analysis'}</h3>
                        <span className="tabular" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                          {scan.images?.length || 1} photo(s) · {primary.confidence || 0}% match
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {scan.overallResult === 'Diseased' && (
                        <select
                          aria-label="Treatment status"
                          className="fg-select"
                          value={scan.treatmentStatus || 'pending'}
                          onChange={(e) => handleStatusChange(scan._id, e.target.value)}
                          style={{ inlineSize: 'auto', minBlockSize: 34, padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                        >
                          <option value="pending">Pending Action</option>
                          <option value="treating">Treating</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedId(isExpanded ? null : scan._id);
                          setNoteDrafts((prev) => ({ ...prev, [scan._id]: scan.notes || '' }));
                        }}
                        className="fg-btn fg-btn-secondary fg-btn-sm"
                      >
                        {isExpanded ? 'Hide Details' : 'View Report'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(scan)}
                        className="fg-btn fg-btn-danger fg-btn-sm"
                        aria-label="Delete scan"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginBlockStart: 16, paddingBlockStart: 16, borderBlockStart: '1px solid var(--border-subtle)', display: 'grid', gap: 12 }}>
                      {scan.results?.map((r, idx) => (
                        <div key={idx} className="fg-panel-muted" style={{ padding: 16 }}>
                          <h4 style={{ marginBlockEnd: 8, fontSize: 'var(--text-sm)' }}>Sample #{idx + 1}: {r.diseaseName} ({r.confidence}%)</h4>
                          <p style={{ fontSize: 'var(--text-sm)', marginBlockEnd: 6 }}><strong>Treatment:</strong> {r.treatment}</p>
                          <p style={{ fontSize: 'var(--text-sm)', marginBlockEnd: 6 }}><strong>Organic Remedy:</strong> {r.organicRemedy}</p>
                          <p style={{ fontSize: 'var(--text-sm)' }}><strong>Prevention:</strong> {r.prevention}</p>
                        </div>
                      ))}

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          type="text"
                          className="fg-input"
                          aria-label="Field notes"
                          style={{ flex: '1 1 240px' }}
                          placeholder="Add field notes (e.g. Sprayed Mancozeb on Plot 2)"
                          value={noteDrafts[scan._id] ?? scan.notes ?? ''}
                          onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [scan._id]: e.target.value }))}
                        />
                        <button type="button" onClick={() => handleSaveNote(scan._id)} className="fg-btn fg-btn-primary fg-btn-sm" style={{ minBlockSize: 40 }}>
                          Save Note
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <dialog
          ref={confirmDialogRef}
          aria-labelledby="delete-scan-title"
          onClick={(e) => {
            if (e.target === confirmDialogRef.current) confirmDialogRef.current.close();
          }}
        >
          <div style={{ padding: 24 }}>
            <h2 id="delete-scan-title" style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 8 }}>
              Delete scan record?
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBlockEnd: 22, fontSize: 'var(--text-sm)' }}>
              This permanently removes the diagnosis report and uploaded photo.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="fg-btn fg-btn-secondary" autoFocus onClick={() => confirmDialogRef.current?.close()}>
                Cancel
              </button>
              <button type="button" className="fg-btn fg-btn-danger" onClick={confirmDelete}>
                Delete Scan
              </button>
            </div>
          </div>
        </dialog>
      </div>
    </div>
  );
}

export default History;
