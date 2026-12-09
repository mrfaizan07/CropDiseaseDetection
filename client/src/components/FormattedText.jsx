function InlineRich({ text }) {
  const parts = String(text || '').split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx}>{part.slice(2, -2)}</strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export default function FormattedText({ text }) {
  const rawLines = String(text || '').split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };

  for (const raw of rawLines) {
    const line = raw.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (/^#{1,4}\s+/.test(line)) {
      flushList();
      blocks.push({ type: 'heading', text: line.replace(/^#{1,4}\s+/, '') });
      continue;
    }

    if (/^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      listItems.push(line.replace(/^([-*•]|\d+[.)])\s+/, ''));
      continue;
    }

    flushList();
    blocks.push({ type: 'paragraph', text: line });
  }
  flushList();

  return (
    <div className="fg-prose">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return <h3 key={idx}><InlineRich text={block.text} /></h3>;
        }
        if (block.type === 'list') {
          return (
            <ul key={idx}>
              {block.items.map((item, i) => (
                <li key={i}><InlineRich text={item} /></li>
              ))}
            </ul>
          );
        }
        return <p key={idx}><InlineRich text={block.text} /></p>;
      })}
    </div>
  );
}
