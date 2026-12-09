import { LeafIcon } from './Icons.jsx';

function Loader({ text = 'Loading data...' }) {
  return (
    <div className="fg-loader" role="status" aria-live="polite">
      <div className="fg-loader-emblem">
        <LeafIcon size={24} />
      </div>
      <p className="fg-loader-text">{text}</p>
    </div>
  );
}

export default Loader;
