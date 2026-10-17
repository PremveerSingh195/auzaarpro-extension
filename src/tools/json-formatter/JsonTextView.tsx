import React, { useMemo } from 'react';

interface JsonTextViewProps {
  jsonString: string;
  searchQuery?: string;
}

export const JsonTextView: React.FC<JsonTextViewProps> = ({ jsonString, searchQuery }) => {
  const lines = useMemo(() => {
    if (!jsonString) return [];
    return jsonString.split('\n');
  }, [jsonString]);

  // Syntax highlight a single line of JSON
  const highlightLine = (line: string) => {
    // Escape HTML first
    const escaped = line
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Regex to match JSON tokens:
    // 1. Keys: "key":
    // 2. Strings: "string"
    // 3. Numbers: \b\d+(\.\d+)?\b
    // 4. Booleans: true|false
    // 5. Null: null
    const highlighted = escaped.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        let cls = 'color: #fb923c;'; // number
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = 'color: #38bdf8; font-weight: 500;'; // key
          } else {
            cls = 'color: #34d399;'; // string
          }
        } else if (/true|false/.test(match)) {
          cls = 'color: #60a5fa; font-weight: 600;'; // boolean
        } else if (/null/.test(match)) {
          cls = 'color: #94a3b8; font-style: italic;'; // null
        }
        return `<span style="${cls}">${match}</span>`;
      }
    );

    return highlighted;
  };

  if (!jsonString) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#64748b',
          fontSize: 13,
        }}
      >
        No formatted text to display
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100%',
        overflow: 'auto',
        display: 'flex',
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
        fontSize: 12.5,
        lineHeight: '20px',
        color: '#f8fafc',
        boxSizing: 'border-box',
      }}
    >
      {/* Line Numbers Gutter */}
      <div
        style={{
          padding: '12px 10px',
          textAlign: 'right',
          userSelect: 'none',
          color: '#475569',
          borderRight: '1px solid rgba(255, 255, 255, 0.06)',
          minWidth: 38,
          background: 'rgba(0, 0, 0, 0.15)',
        }}
      >
        {lines.map((_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>

      {/* Code Area */}
      <div
        style={{
          padding: '12px 14px',
          flex: 1,
          overflowX: 'auto',
          whiteSpace: 'pre',
        }}
      >
        {lines.map((line, i) => (
          <div
            key={i}
            dangerouslySetInnerHTML={{ __html: highlightLine(line) }}
            style={{
              minHeight: 20,
            }}
          />
        ))}
      </div>
    </div>
  );
};
