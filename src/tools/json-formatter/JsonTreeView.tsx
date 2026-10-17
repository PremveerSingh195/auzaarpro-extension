import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Copy, Check } from 'lucide-react';

interface JsonTreeViewProps {
  data: any;
  searchQuery?: string;
}

interface TreeNodeProps {
  name?: string | number;
  value: any;
  path: string;
  depth: number;
  isLast: boolean;
  searchQuery?: string;
  defaultExpanded?: boolean;
}

const TreeNode: React.FC<TreeNodeProps> = ({
  name,
  value,
  path,
  depth,
  isLast,
  searchQuery,
  defaultExpanded = true,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(depth < 3 ? defaultExpanded : false);
  const [copied, setCopied] = useState<boolean>(false);

  const isObject = value !== null && typeof value === 'object' && !Array.isArray(value);
  const isArray = Array.isArray(value);
  const isExpandable = isObject || isArray;

  const handleCopyValue = (e: React.MouseEvent) => {
    e.stopPropagation();
    const str = typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
    navigator.clipboard.writeText(str).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };

  const handleCopyPath = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(path).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };

  const matchesSearch = (text: string) => {
    if (!searchQuery) return false;
    return text.toLowerCase().includes(searchQuery.toLowerCase());
  };

  const renderValueToken = (val: any) => {
    if (val === null) {
      return <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>null</span>;
    }
    if (typeof val === 'boolean') {
      return <span style={{ color: '#60a5fa', fontWeight: 600 }}>{val ? 'true' : 'false'}</span>;
    }
    if (typeof val === 'number') {
      return <span style={{ color: '#fb923c' }}>{val}</span>;
    }
    if (typeof val === 'string') {
      const isMatch = matchesSearch(val);
      return (
        <span
          style={{
            color: '#34d399',
            backgroundColor: isMatch ? 'rgba(52, 211, 153, 0.2)' : 'transparent',
            borderRadius: 2,
            padding: isMatch ? '0 2px' : 0,
          }}
        >
          "{val}"
        </span>
      );
    }
    return <span>{String(val)}</span>;
  };

  if (isExpandable) {
    const keys = Object.keys(value);
    const count = keys.length;
    const bracketOpen = isArray ? '[' : '{';
    const bracketClose = isArray ? ']' : '}';

    return (
      <div style={{ marginLeft: depth > 0 ? 14 : 0, position: 'relative' }}>
        {/* Row */}
        <div
          onClick={() => setIsExpanded(!isExpanded)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 4px',
            borderRadius: 4,
            cursor: 'pointer',
            userSelect: 'none',
            fontSize: 12.5,
            lineHeight: '20px',
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
          }}
          className="json-tree-row"
        >
          {/* Chevron */}
          <span
            style={{
              width: 14,
              height: 14,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
            }}
          >
            {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </span>

          {/* Key name if present */}
          {name !== undefined && (
            <span style={{ color: '#38bdf8', fontWeight: 500 }}>
              "{name}"<span style={{ color: '#64748b', marginRight: 4 }}>:</span>
            </span>
          )}

          {/* Collapsed or open indicator */}
          <span style={{ color: '#f8fafc' }}>{bracketOpen}</span>

          {!isExpanded && (
            <span
              style={{
                color: '#64748b',
                fontSize: 11,
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '1px 6px',
                borderRadius: 4,
                margin: '0 4px',
              }}
            >
              {isArray ? `${count} items` : `${count} keys`}
            </span>
          )}

          {!isExpanded && <span style={{ color: '#f8fafc' }}>{bracketClose}</span>}
          {!isExpanded && !isLast && <span style={{ color: '#64748b' }}>,</span>}

          {/* Quick copy path / value actions on hover */}
          <span
            className="json-row-actions"
            style={{
              marginLeft: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              opacity: 0,
              transition: 'opacity 0.15s ease',
            }}
          >
            <button
              onClick={handleCopyPath}
              title={`Copy path: ${path || '$'}`}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: 'none',
                borderRadius: 3,
                color: '#94a3b8',
                fontSize: 10,
                padding: '1px 5px',
                cursor: 'pointer',
              }}
            >
              path
            </button>
            <button
              onClick={handleCopyValue}
              title="Copy JSON"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: 'none',
                borderRadius: 3,
                color: '#94a3b8',
                padding: '2px 4px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
            </button>
          </span>
        </div>

        {/* Children if expanded */}
        {isExpanded && (
          <div
            style={{
              borderLeft: '1px solid rgba(255, 255, 255, 0.07)',
              marginLeft: 7,
              paddingLeft: 4,
            }}
          >
            {keys.map((k, idx) => {
              const childVal = value[k];
              const childPath = isArray ? `${path}[${k}]` : path ? `${path}.${k}` : k;
              return (
                <TreeNode
                  key={k}
                  name={isArray ? undefined : k}
                  value={childVal}
                  path={childPath}
                  depth={depth + 1}
                  isLast={idx === keys.length - 1}
                  searchQuery={searchQuery}
                  defaultExpanded={defaultExpanded}
                />
              );
            })}
            <div
              style={{
                paddingLeft: 14,
                fontSize: 12.5,
                lineHeight: '20px',
                color: '#f8fafc',
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
              }}
            >
              {bracketClose}
              {!isLast && <span style={{ color: '#64748b' }}>,</span>}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Primitive value
  return (
    <div
      style={{
        marginLeft: depth > 0 ? 14 : 0,
        display: 'flex',
        alignItems: 'center',
        padding: '1px 4px 1px 18px',
        borderRadius: 4,
        fontSize: 12.5,
        lineHeight: '20px',
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
      }}
      className="json-tree-row"
    >
      {name !== undefined && (
        <span style={{ color: '#38bdf8', fontWeight: 500, marginRight: 4 }}>
          "{name}"<span style={{ color: '#64748b', marginRight: 4 }}>:</span>
        </span>
      )}
      {renderValueToken(value)}
      {!isLast && <span style={{ color: '#64748b' }}>,</span>}

      <span
        className="json-row-actions"
        style={{
          marginLeft: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          opacity: 0,
          transition: 'opacity 0.15s ease',
        }}
      >
        <button
          onClick={handleCopyPath}
          title={`Copy path: ${path}`}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            borderRadius: 3,
            color: '#94a3b8',
            fontSize: 10,
            padding: '1px 5px',
            cursor: 'pointer',
          }}
        >
          path
        </button>
        <button
          onClick={handleCopyValue}
          title="Copy value"
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            borderRadius: 3,
            color: '#94a3b8',
            padding: '2px 4px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
        </button>
      </span>
    </div>
  );
};

export const JsonTreeView: React.FC<JsonTreeViewProps> = ({ data, searchQuery }) => {
  if (data === null || data === undefined) {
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
        No JSON data to display in Tree
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100%',
        overflow: 'auto',
        padding: '12px 14px',
        color: '#f8fafc',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .json-tree-row:hover {
          background: rgba(255, 255, 255, 0.04);
        }
        .json-tree-row:hover .json-row-actions {
          opacity: 1 !important;
        }
      `}</style>
      <TreeNode
        name={undefined}
        value={data}
        path=""
        depth={0}
        isLast={true}
        searchQuery={searchQuery}
        defaultExpanded={true}
      />
    </div>
  );
};
