export function SkeletonCards({ count = 3, label = 'Loading content' }) {
  return (
    <>
      <p className="visually-hidden" role="status">{label}</p>
      <div className="fg-skeleton-grid" aria-busy="true" aria-hidden="true" inert="">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="fg-card fg-skeleton-card">
            <div className="fg-skeleton-box" style={{ inlineSize: '58%', blockSize: '18px' }} />
            <div className="fg-skeleton-box" style={{ inlineSize: '92%', blockSize: '14px' }} />
            <div className="fg-skeleton-box" style={{ inlineSize: '74%', blockSize: '14px' }} />
            <div className="fg-skeleton-box" style={{ inlineSize: '42%', blockSize: '34px', marginBlockStart: '4px' }} />
          </div>
        ))}
      </div>
    </>
  );
}
