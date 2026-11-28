import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { projectService, analysisService } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import {
  FileCode2,
  Upload,
  Play,
  Sparkles,
  AlertCircle,
  FolderGit2,
} from 'lucide-react';

const PRESET_SAMPLES = {
  mysql_heavy: {
    name: 'MySQL Legacy (Stored Proc, Backticks, ENGINE, ON DUPLICATE)',
    sql: `-- Legacy MySQL Schema & Stored Procedure
CREATE TABLE \`users\` (
  \`id\` INT AUTO_INCREMENT PRIMARY KEY,
  \`username\` VARCHAR(50) NOT NULL,
  \`email\` VARCHAR(100) NOT NULL,
  \`is_verified\` TINYINT(1) DEFAULT 0,
  \`role\` ENUM('admin', 'editor', 'viewer') DEFAULT 'viewer',
  \`created_at\` DATETIME DEFAULT NOW()
) ENGINE=InnoDB;

CREATE TABLE \`orders\` (
  \`order_id\` BIGINT AUTO_INCREMENT PRIMARY KEY,
  \`user_id\` INT NOT NULL,
  \`total_cents\` INT(11) NOT NULL
) ENGINE=MyISAM;

-- Upsert operation with MySQL proprietary syntax
INSERT INTO \`users\` (\`id\`, \`username\`, \`email\`)
VALUES (1, 'john_doe', 'john@example.com')
ON DUPLICATE KEY UPDATE \`username\` = 'john_doe';

-- Proprietary delimiter and stored procedure
DELIMITER //
CREATE PROCEDURE GetUserOrders(IN uId INT)
BEGIN
  SELECT order_id, total_cents FROM orders WHERE user_id = uId;
END //
DELIMITER ;
`,
  },
  pg_sample: {
    name: 'PostgreSQL Schema (JSONB, Arrays, RETURNING, ILIKE)',
    sql: `-- PostgreSQL Advanced Schema
CREATE TABLE customer_profiles (
  id SERIAL PRIMARY KEY,
  uuid_key UUID DEFAULT gen_random_uuid(),
  metadata JSONB NOT NULL,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- DML with RETURNING clause
INSERT INTO customer_profiles (metadata, tags)
VALUES ('{"tier": "enterprise", "credits": 500}', ARRAY['b2b', 'priority'])
RETURNING id, uuid_key;

-- Case-insensitive search using ILIKE
SELECT id, metadata FROM customer_profiles WHERE metadata->>'tier' ILIKE 'enter%';
`,
  },
  clean_ansi: {
    name: 'Clean ANSI Standard SQL (Zero Lock-In)',
    sql: `-- Standard Portable ANSI SQL
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  department_id INTEGER REFERENCES departments(id),
  full_name VARCHAR(120) NOT NULL,
  salary DECIMAL(10, 2) NOT NULL
);

SELECT d.name, AVG(e.salary) AS average_salary
FROM departments d
JOIN employees e ON d.id = e.department_id
GROUP BY d.name;
`,
  },
};

export function NewAnalysisPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(location.state?.projectId || '');
  const [sqlContent, setSqlContent] = useState(PRESET_SAMPLES.mysql_heavy.sql);
  const [fileName, setFileName] = useState('schema_migration.sql');
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchProjects() {
      try {
        setLoadingProjects(true);
        const res = await projectService.getProjects();
        if (res.data?.success) {
          const fetched = res.data.projects || [];
          setProjects(fetched);
          if (!selectedProjectId && fetched.length > 0) {
            setSelectedProjectId(fetched[0]._id);
          }
        }
      } catch (err) {
        setError('Failed to load project list. Please create a project first.');
      } finally {
        setLoadingProjects(false);
      }
    }

    fetchProjects();
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Selected file is larger than 2MB. Please select a smaller SQL file.');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setSqlContent(event.target?.result || '');
    };
    reader.readAsText(file);
  };

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) {
      setError('Please select or create a project first.');
      return;
    }

    if (!sqlContent.trim()) {
      setError('SQL content cannot be empty.');
      return;
    }

    setError('');
    setAnalyzing(true);

    try {
      const res = await analysisService.runAnalysis({
        projectId: selectedProjectId,
        sqlContent,
        fileName,
      });

      if (res.data?.success) {
        navigate(`/analysis/${res.data.analysis._id}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'SQL Analysis failed. Please check inputs.');
    } finally {
      setAnalyzing(false);
    }
  };

  const currentLines = (sqlContent.match(/\n/g) || []).length + 1;
  const currentChars = sqlContent.length;

  if (loadingProjects) {
    return <LoadingSpinner size="lg" message="Loading configuration..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SQL Lock-In Scan</h1>
          <p className="text-sm text-slate-400 mt-1">
            Detect proprietary database dialect constructs, storage engines, and syntax incompatibilities.
          </p>
        </div>

        {/* Project Selector */}
        <div className="flex items-center space-x-2 shrink-0">
          <FolderGit2 className="w-4 h-4 text-slate-400" />
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
          >
            {projects.length === 0 ? (
              <option value="">No projects found (create one)</option>
            ) : (
              projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.sourceDatabase} ➔ {p.targetDatabase})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center space-x-3 text-rose-400 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Preset Pickers */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 font-medium flex items-center mr-1">
          <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-400" /> Test Presets:
        </span>
        <button
          type="button"
          onClick={() => {
            setSqlContent(PRESET_SAMPLES.mysql_heavy.sql);
            setFileName('mysql_legacy_ecommerce.sql');
          }}
          className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 transition"
        >
          MySQL Legacy Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setSqlContent(PRESET_SAMPLES.pg_sample.sql);
            setFileName('postgres_advanced.sql');
          }}
          className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 transition"
        >
          PostgreSQL Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setSqlContent(PRESET_SAMPLES.clean_ansi.sql);
            setFileName('clean_ansi_standard.sql');
          }}
          className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 transition"
        >
          Clean ANSI SQL
        </button>
      </div>

      {/* Code Editor Container */}
      <div className="glass-panel rounded-2xl border-slate-800 overflow-hidden shadow-2xl">
        {/* Editor Toolbar */}
        <div className="px-5 py-3 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-xs font-mono font-medium text-slate-300 flex items-center">
              <FileCode2 className="w-4 h-4 mr-1.5 text-indigo-400" />
              {fileName}
            </span>
            <span className="text-xs text-slate-500">
              {currentLines} lines • {(currentChars / 1024).toFixed(1)} KB
            </span>
          </div>

          <label className="cursor-pointer flex items-center space-x-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload SQL File</span>
            <input type="file" accept=".sql,.txt" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        {/* Text Area */}
        <textarea
          rows={18}
          value={sqlContent}
          onChange={(e) => setSqlContent(e.target.value)}
          placeholder="Paste SQL schema definitions, DDL statements, or procedural routines here..."
          className="w-full p-5 bg-slate-950 font-mono text-xs sm:text-sm text-slate-200 focus:outline-none resize-y leading-relaxed"
          spellCheck={false}
        />

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-900/60 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Rules active: Comment stripping • Literal masking • Dialect syntax checks
          </div>

          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={analyzing || !selectedProjectId}
            className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/25 transition"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{analyzing ? 'Scanning Syntax...' : 'Run Lock-In Analysis'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
